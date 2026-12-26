// Agent states over agent adapters: the engine's agent-states hook. For a visit it picks the
// adapter (the run's binding, the state's `agent` options, the host's default), builds the prompt,
// the tool set and a FilesApi view, streams the call, keeps only the declared outputs, records the
// call and the files it changed, and shows its progress while it works. No retries: a failure is a
// failed step check. A visit that recorded its call before (a resumed run) is not called again.
import {
  type AgentBinding,
  type AgentCallRecord,
  type AgentEventSummary,
  type AgentStates,
  type AgentUsage,
  type AgentVisit,
  agentBlockOf,
  agentModelChoiceOf,
  agentTimeoutMs,
  asksIn,
  type DataSpecs,
  declaredFileOf,
  isAgentState,
  isPathPattern,
  listMatching,
  type PendingAsk,
  type ProcessState,
  type RunFiles,
  sliceWriter,
  stateChainOf,
  statePathOf,
  type TierModels,
  type TranscriptEntry,
  transcriptUsage,
  utf8Text,
} from "../core/index.ts";
import type { AgentAdapter, AgentCall, AgentEvent, AgentOptions, AgentTool } from "./port.ts";
import { buildPrompt, declaredInputs, outputSchema } from "./prompt.ts";
import { resolveAgentModel } from "./tiers.ts";
import { ENGINE_TOOLS, type EngineToolName, engineTools } from "./tools.ts";

export type AgentsOptions = {
  /** The adapters, by the name runs and charts bind them with. */
  adapters: Record<string, AgentAdapter>;
  /** The adapter of agent states nothing else binds; the only adapter when there is one. */
  default?: string;
  /** The host's tools, by name: a tool set lists them by that name. */
  tools?: Record<string, AgentTool>;
  /** Model aliases: a state's `agent.model` (and a tier's model) is resolved through them. */
  models?: Record<string, string>;
  /**
   * The host's model for each tier (`agent.tier`: edge, small, normal, big), over the adapter's
   * own (`AgentAdapter.tiers`). See tiers.ts.
   */
  tiers?: TierModels;
  /** The agent's view of the run; the instance's data folder when absent. */
  files?(visit: AgentVisit): RunFiles;
  /** How many latest lines the progress block shows (5). */
  progressLines?: number;
};

/** The key of the progress view an agent state shows while its agent works. */
export const PROGRESS_KEY = "agent-progress";

const encoder = new TextEncoder();

/** A FilesApi view of `folder` in `store`: its paths are absolute inside the view. */
export function scopedFiles(store: RunFiles, folder: string): RunFiles {
  const full = (path: string) => {
    const parts = path.split("/").filter((p) => p && p !== ".");
    if (parts.includes("..") || path.includes("\\")) {
      throw new Error(`"${path}" is not a path inside the agent's files`);
    }
    return parts.length ? `${folder}/${parts.join("/")}` : folder;
  };
  const inner = (path: string) =>
    path.startsWith(folder) ? path.slice(folder.length) || "/" : path;
  return {
    read: (path, options) => store.read(full(path), options),
    write: (path, content) => store.write(full(path), content),
    exists: (path) => store.exists(full(path)),
    remove: (path) => store.remove(full(path)),
    async *list(path, options) {
      const target = full(path);
      if (!(await store.exists(target))) return;
      for await (const entry of store.list(target, options)) {
        yield { ...entry, path: inner(entry.path) };
      }
    },
  };
}

async function readText(files: RunFiles, path: string): Promise<string> {
  return utf8Text(files.read(path));
}

const relative = (path: string) =>
  path
    .split("/")
    .filter((p) => p && p !== ".")
    .join("/");

async function textOf(files: RunFiles, path: string): Promise<string | undefined> {
  return (await files.exists(`/${path}`)) ? readText(files, `/${path}`) : undefined;
}

/**
 * The view an adapter gets: it remembers, for every path the call writes or removes, the text it
 * had before (only the call's own changes are recorded or undone, never another visit's), and
 * refuses writes once the call has ended. A later turn of a call starts with the files its earlier
 * turns touched (`earlier`, `null`: they did not exist).
 */
function trackedFiles(files: RunFiles, earlier: Record<string, string | null> = {}) {
  const touched = new Map<string, string | undefined>(
    Object.entries(earlier).map(([path, was]) => [path, was ?? undefined]),
  );
  let closed = false;
  const open = async (path: string) => {
    if (closed) throw new Error("the agent call has ended: its files are closed");
    const key = relative(path);
    if (!touched.has(key)) touched.set(key, await textOf(files, key));
  };
  const view: RunFiles = {
    read: (path, options) => files.read(path, options),
    list: (path, options) => files.list(path, options),
    exists: (path) => files.exists(path),
    async write(path, content) {
      await open(path);
      return files.write(path, content);
    },
    async remove(path) {
      await open(path);
      return files.remove(path);
    },
  };
  return {
    view,
    touched,
    /** The files this turn touched first, with their text before the call (`null`: none). */
    touchedHere(): Record<string, string | null> {
      const out: Record<string, string | null> = {};
      for (const [path, was] of touched) if (!(path in earlier)) out[path] = was ?? null;
      return out;
    },
    close() {
      closed = true;
    },
  };
}

/** Puts a file back as it was (`undefined`: it did not exist). */
async function restoreFile(files: RunFiles, path: string, was: string | undefined) {
  if (was === undefined) await files.remove(`/${path}`);
  else await files.write(`/${path}`, [encoder.encode(was)]);
}

/** The state's agent options: every `agent` along its path, nearer ones winning. */
function agentOptionsOf(chart: ProcessState, path: string[]): AgentOptions {
  return agentBlockOf(stateChainOf(chart, path)) as AgentOptions;
}

const addUsage = (sum: AgentUsage, more: AgentUsage | undefined) => {
  for (const [key, value] of Object.entries(more ?? {})) {
    if (typeof value === "number") sum[key] = (sum[key] ?? 0) + value;
  }
};

/** The events as history keeps them: consecutive text merged, tool calls by name and input. */
export function summarise(events: AgentEvent[]): AgentEventSummary[] {
  const out: AgentEventSummary[] = [];
  for (const event of events) {
    if (event.type === "text") {
      const last = out[out.length - 1];
      if (last?.type === "text") last.text += event.text;
      else out.push({ type: "text", text: event.text });
    } else if (event.type === "tool") {
      out.push({
        type: "tool",
        name: event.name,
        ...(event.input !== undefined ? { input: event.input } : {}),
        ...(event.error ? { error: event.error } : {}),
      });
    }
  }
  return out;
}

const message = (error: unknown) => (error as Error)?.message ?? String(error);

/** The progress block's state after a transcript's earlier turns: their lines, tools and usage. */
function progressOf(entries: TranscriptEntry[], lines: number) {
  const progress = { lines: [] as string[], tools: 0, usage: {} as AgentUsage };
  for (const e of entries) {
    if (e.type === "text") progress.lines.push(...e.text.split("\n").filter((l) => l.trim()));
    else if (e.type === "tool") {
      progress.tools++;
      progress.lines.push(`tool ${e.name}`);
    } else if (e.type === "turn") addUsage(progress.usage, e.usage);
  }
  progress.lines = progress.lines.slice(-lines);
  return progress;
}

/** The engine's agent-states hook over the host's adapters. */
export function createAgents(options: AgentsOptions): AgentStates {
  const names = Object.keys(options.adapters);
  const hostDefault = options.default ?? (names.length === 1 ? names[0] : undefined);
  const lines = options.progressLines ?? 5;

  /** The adapter's name for a state: the run's binding, the state's options, the defaults. */
  const adapterFor = (
    processName: string,
    key: string,
    agent: AgentOptions,
    binding: AgentBinding = {},
  ): string | undefined =>
    binding.states?.[`${processName}/${key}`] ??
    binding.states?.[key] ??
    binding.processes?.[processName] ??
    (typeof agent.adapter === "string" ? agent.adapter : undefined) ??
    binding.default ??
    hostDefault;

  return {
    check(processes, binding) {
      const problems: string[] = [];
      for (const process of processes) {
        const { chart, manifest, prompts } = process.bundle;
        for (const key of Object.keys(prompts)) {
          if (!isAgentState(process, key)) continue;
          const path = statePathOf(chart, key);
          if (!path) continue;
          const name = adapterFor(manifest.name, key, agentOptionsOf(chart, path), binding);
          if (!name) continue; // the state fails with its reason when it is visited
          const where = `${manifest.name}/${key}`;
          const adapter = options.adapters[name];
          if (!adapter)
            problems.push(`${where} needs the agent adapter "${name}", which is not registered`);
          else {
            const why = adapter.unavailable?.();
            if (why) problems.push(`${where} needs the agent adapter "${name}": ${why}`);
          }
        }
      }
      return problems.length ? problems.join("; ") : undefined;
    },
    async run(visit) {
      const { ctx, process } = visit;
      const exited = visit.signal;
      const state = ctx.state;
      const processName = process.bundle.manifest.name;
      const agent = agentOptionsOf(process.bundle.chart, state.path);
      const adapterName = adapterFor(processName, state.key, agent, visit.binding);
      if (!adapterName) return { failure: `no agent adapter is bound to ${state.key}` };
      const adapter = options.adapters[adapterName];
      if (!adapter) {
        return { failure: `no agent adapter "${adapterName}" is registered for ${state.key}` };
      }
      const {
        adapter: _adapter,
        tools: toolNames,
        timeout,
        model: _model,
        tier: _tier,
        effort: askedEffort,
        ...agentRest
      } = agent as AgentOptions & { adapter?: unknown; tools?: unknown; timeout?: unknown };
      // The model: a pinned one, or the tier's (tiers.ts); the effort, if the adapter takes it.
      const resolved = resolveAgentModel(
        agentModelChoiceOf(stateChainOf(process.bundle.chart, state.path)),
        askedEffort,
        {
          aliases: options.models,
          tiers: options.tiers,
          adapterTiers: adapter.tiers,
          adapterEffort: adapter.effort === true,
          adapterName,
        },
      );
      const { model, tier, effort } = resolved;

      // The states above this one: their descriptions, outcomes and inputs reach the prompt.
      const ancestors = stateChainOf(process.bundle.chart, state.path)
        .slice(0, -1)
        .map((c) => ({
          key: c.key,
          ...(c.description ? { description: c.description } : {}),
          ...(c.outcome ? { outcome: c.outcome } : {}),
          ...(c.inputs ? { inputs: c.inputs } : {}),
        }));
      const present: Record<string, boolean> = {};
      for (const specs of [...ancestors.map((a) => a.inputs), state.inputs]) {
        for (const f of specs?.files ?? []) present[f.path] = await ctx.files.exists(f.path);
      }
      // The reasons the prompt shows, and the call carries as fields (#417).
      const reasons = {
        ...(ctx.previousReason ? { previousReason: ctx.previousReason } : {}),
        ...(ctx.enteredReason ? { enteredReason: ctx.enteredReason } : {}),
      };
      const prompt = buildPrompt({
        state,
        instructions: process.bundle.prompts[state.key] ?? "",
        variables: ctx.variables,
        present,
        ...reasons,
        process: { name: processName, description: process.bundle.manifest.description },
        ancestors,
        ...(visit.spawnedBy ? { spawnedBy: visit.spawnedBy } : {}),
      });
      const store = options.files?.(visit) ?? scopedFiles(visit.store, visit.folder);
      const earlier = visit.transcript;
      const tracked = trackedFiles(store, earlier?.touched);
      const files = tracked.view;
      /** Undoes every change the call made: an aborted call leaves nothing behind. */
      const undoAll = async () => {
        tracked.close();
        for (const [path, was] of tracked.touched) {
          if ((await textOf(store, path)) !== was) await restoreFile(store, path, was);
        }
      };

      // An adapter that resumes from a transcript: an ask whose form is open ends the call's turn
      // (the turn's signal aborts); the turn's slice of the transcript is its job's outcome, and a
      // fresh call follows the answer (agent-transcript.ts). Other adapters' asks wait in the call.
      const resumes = adapter.resumes === true && !!visit.request;
      const turn = new AbortController();
      const writer = sliceWriter();
      const turnEnded = new Error("the turn ended on an ask");
      let pending: PendingAsk | undefined;
      const suspend = (ask: PendingAsk): never => {
        pending = ask;
        turn.abort(turnEnded);
        throw turnEnded;
      };
      /** A tool whose calls the transcript keeps (served again on a later turn). */
      const logged = (tool: AgentTool): AgentTool => ({
        ...tool,
        async run(input, o) {
          try {
            const output = await tool.run(input, o);
            writer.add({ type: "call", tool: tool.name, input, output });
            return output;
          } catch (e) {
            if (e !== turnEnded) {
              writer.add({ type: "call", tool: tool.name, input, error: message(e) });
            }
            throw e;
          }
        },
      });

      /** Only an adapter that resumes has its tool calls kept in the transcript. */
      const keptIn = (tool: AgentTool) => (resumes ? logged(tool) : tool);

      const signals = [exited, turn.signal];
      const timeoutMs = agentTimeoutMs(timeout);
      if (timeoutMs !== undefined) signals.push(AbortSignal.timeout(timeoutMs));
      const signal = AbortSignal.any(signals);

      const tools: AgentTool[] = [];
      const ownTools: string[] = [];
      const offered = engineTools(visit, files, {
        asked: asksIn(earlier),
        ...(resumes ? { suspend } : {}),
      });
      for (const name of Array.isArray(toolNames) ? (toolNames as unknown[]) : []) {
        if (typeof name !== "string") continue;
        if ((ENGINE_TOOLS as readonly string[]).includes(name)) {
          tools.push(keptIn(offered[name as EngineToolName]));
        } else if (options.tools?.[name]) tools.push(keptIn(options.tools[name]));
        else ownTools.push(name);
      }

      const number = 1;
      const call: AgentCall = {
        prompt,
        ...(process.bundle.prompts._system ? { system: process.bundle.prompts._system } : {}),
        outputs: outputSchema(state.outputs),
        files,
        tools,
        ownTools,
        inputs: declaredInputs(state, ctx.variables),
        ...reasons,
        agent: {
          ...agentRest,
          ...(model ? { model } : {}),
          ...(tier ? { tier } : {}),
          ...(effort ? { effort } : {}),
        },
        source: {
          run: visit.run,
          instance: visit.instance,
          process: processName,
          hash: process.bundle.manifest.hash,
          state: state.key,
          visit: ctx.visit,
          call: number,
        },
        ...(earlier ? { transcript: structuredClone(earlier.entries) } : {}),
      };

      // The progress block, updated as events come.
      // A later turn goes on with the earlier turns' lines, tool calls and usage.
      const progress = progressOf(earlier?.entries ?? [], lines);
      /** This turn's usage, from its events. */
      const turnUsage: AgentUsage = {};
      const show = (status: string) => {
        const usage = Object.entries(progress.usage)
          .map(([k, v]) => `${k} ${v}`)
          .join(", ");
        const text = [
          `**${status}** (${adapterName}${model ? `, ${model}` : ""})`,
          ...(progress.lines.length ? ["", ...progress.lines.map((l) => `> ${l}`)] : []),
          "",
          `Tool calls: ${progress.tools}${usage ? ` · ${usage}` : ""}`,
        ].join("\n");
        ctx.show(PROGRESS_KEY, text);
      };
      show("Working");

      const events: AgentEvent[] = [];
      let result: Extract<AgentEvent, { type: "result" }> | undefined;
      let error: string | undefined;
      try {
        result = await consume(adapter.run(call, { signal }), signal, (event) => {
          events.push(event);
          if (resumes && (event.type === "text" || event.type === "tool")) writer.add(event);
          if (event.type === "text") {
            const added = event.text.split("\n").filter((l) => l.trim());
            progress.lines = [...progress.lines, ...added].slice(-lines);
          } else if (event.type === "tool") {
            progress.tools++;
            progress.lines = [...progress.lines, `tool ${event.name}`].slice(-lines);
          } else if (event.type === "usage") {
            addUsage(progress.usage, event.usage);
            addUsage(turnUsage, event.usage);
          }
          show("Working");
        });
        if (!result) error = "the agent returned no result";
      } catch (e) {
        if (pending && turn.signal.aborted && !exited.aborted) {
          // The turn ended on an ask: its slice is kept, its files carried to the next turn.
          tracked.close();
          show("Waiting for an answer");
          return { suspended: writer.end(pending, turnUsage, tracked.touchedHere()) };
        }
        if (exited.aborted) {
          // The state exited: nothing is recorded, and the call's changes are undone.
          await undoAll();
          return undefined;
        }
        error = signal.aborted
          ? `the agent timed out after ${timeoutMs} ms`
          : `the agent failed: ${message(e)}`;
      }
      if (exited.aborted) {
        await undoAll();
        return undefined;
      }

      // Files the call changed: declared outputs are recorded, every other change is undone.
      tracked.close();
      const outputFiles = state.outputs?.files ?? [];
      let wroteOutput = false;
      for (const [path, was] of tracked.touched) {
        const now = await textOf(store, path);
        if (was === now) continue;
        if (declaredFileOf(outputFiles, path)) {
          wroteOutput = true;
          await visit.wrote(path, now ?? null);
        } else {
          await restoreFile(store, path, was);
          ctx.log(`an agent change to ${path} was not kept: it is not a declared output`);
        }
      }

      // Outputs: only the declared ones are kept.
      const kept: Record<string, unknown> = {};
      if (result && !error) {
        const declared = state.outputs?.variables ?? [];
        const outputs = result.outputs && typeof result.outputs === "object" ? result.outputs : {};
        for (const [name, value] of Object.entries(outputs)) {
          if (declared.some((v) => v.name === name)) kept[name] = value;
          else ctx.log(`an agent output ${name} was not kept: it is not declared`);
        }
        const missing = [
          ...declared.filter((v) => v.required !== false && !(v.name in kept)).map((v) => v.name),
        ];
        for (const f of state.outputs?.files ?? []) {
          if (f.required === false) continue;
          // A pattern is there when a file matches it now, whoever wrote it (#428).
          const there = isPathPattern(f.path)
            ? (await listMatching(store, "/", f.path)).length > 0
            : await store.exists(`/${relative(f.path)}`);
          if (!there) missing.push(f.path);
        }
        if (missing.length) error = `the agent left outputs missing: ${missing.join(", ")}`;
        else if (allOptional(state.outputs) && !wroteOutput && !Object.keys(kept).length) {
          // Nothing would change for the state's trigger to see: the call failed (#317).
          const names = [
            ...declared.map((v) => v.name),
            ...(state.outputs?.files ?? []).map((f) => f.path),
          ];
          error = `the agent produced none of its declared outputs (all optional): ${names.join(", ")}`;
        } else Object.assign(ctx.variables, structuredClone(kept));
      }

      // The usage of every turn: a result's `usage` is its own turn's (it replaces that turn's sum).
      const usage: AgentUsage = transcriptUsage(earlier);
      addUsage(usage, result?.usage ?? turnUsage);
      const before: AgentEvent[] = (earlier?.entries ?? []).filter(
        (e): e is Extract<AgentEvent, { type: "text" | "tool" }> =>
          e.type === "text" || e.type === "tool",
      );
      const record: AgentCallRecord = {
        call: number,
        adapter: adapterName,
        ...(model ? { model } : {}),
        ...(tier ? { tier } : {}),
        ...(effort ? { effort } : {}),
        ...(resolved.notes.length ? { notes: resolved.notes } : {}),
        prompt,
        events: summarise([...before, ...events]),
        ...(result && !error ? { outputs: kept } : {}),
        ...(result?.summary ? { summary: result.summary } : {}),
        ...(Object.keys(usage).length ? { usage } : {}),
        ...(error ? { error } : {}),
      };
      await visit.record(record);
      progress.usage = usage;
      show(error ? `Failed: ${error}` : `Done${result?.summary ? `: ${result.summary}` : ""}`);
      return error ? { failure: error } : undefined;
    },
  };
}

/** Whether a state declares outputs and every one of them is optional. */
function allOptional(outputs: DataSpecs | undefined): boolean {
  const all = [...(outputs?.files ?? []), ...(outputs?.variables ?? [])];
  return all.length > 0 && all.every((o) => o.required === false);
}

/**
 * Reads a call's stream to its result, racing every read against the signal: an adapter that
 * ignores its signal cannot hold the step. Events after the result are ignored.
 */
export async function consume(
  stream: AsyncIterable<AgentEvent>,
  signal: AbortSignal,
  onEvent: (event: AgentEvent) => void,
): Promise<Extract<AgentEvent, { type: "result" }> | undefined> {
  const iterator = stream[Symbol.asyncIterator]();
  let onAbort: () => void = () => {};
  const aborted = new Promise<never>((_, reject) => {
    onAbort = () => reject(signal.reason ?? new Error("aborted"));
    if (signal.aborted) onAbort();
    else signal.addEventListener("abort", onAbort, { once: true });
  });
  aborted.catch(() => {});
  try {
    while (true) {
      const next = iterator.next();
      next.catch(() => {});
      const step = await Promise.race([next, aborted]);
      if (step.done) return undefined;
      const event = step.value;
      if (event.type === "result") return event;
      try {
        onEvent(event);
      } catch {
        // A progress update never fails the call.
      }
    }
  } finally {
    signal.removeEventListener("abort", onAbort);
    // Lets a generator adapter clean up (kill its child); never awaited: it may wait on a read.
    void Promise.resolve()
      .then(() => iterator.return?.())
      .catch(() => {});
  }
}

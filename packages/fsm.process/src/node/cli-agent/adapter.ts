// The CLI agent adapter: an agent call runs a coding agent's command line (a `cmd:` template, or the
// Claude Code and Codex presets) in a copy of the call's files, with the prompt by file or stdin and
// the call's tool set served over MCP. Its stdout becomes the call's events (by the preset's
// parser), its outputs come through the `submit_outputs` tool (or the CLI's own structured
// output), its changes are written back through the call's files, and the call's signal kills it.
import { spawn } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import {
  type AgentAdapter,
  type AgentCall,
  type AgentEvent,
  type AgentResult,
  type AgentTool,
  eventStream,
} from "../../agents/index.ts";
import type { AgentUsage, TierModels } from "../../core/index.ts";
import { checkSchema } from "../../definitions/index.ts";
import {
  AGENT_ENV,
  encodeMcpConfig,
  encodeOutputsSchema,
  isPlaceholder,
  MCP_SERVER,
  mcpToolName,
  type Placeholder,
  placeholder,
  placeholderPattern,
  SUBMIT_TOOL,
} from "./contract.ts";
import { serveMcp } from "./mcp.ts";
import {
  type CliLineEvent,
  type CliParserFactory,
  type CommandTemplate,
  PRESETS,
  type PresetName,
  type SessionArgs,
  textParser,
} from "./presets.ts";
import { type CliSession, openSession } from "./session.ts";
import { controlDir, materialise } from "./workdir.ts";

export type { CommandTemplate };

export type CliAdapterOptions = {
  /** A preset (`claude`, `codex`) whose command, input and parser the other options override. */
  preset?: PresetName;
  /** The command template; a preset's when absent. */
  cmd?: CommandTemplate;
  /** Writes the prompt to the agent's stdin (otherwise stdin is empty). */
  stdin?: boolean;
  /** Makes a call's stdout parser; each line is text by default. */
  parser?: CliParserFactory;
  /** Extra environment variables for the agent (on top of the host's). */
  env?: Record<string, string>;
  /** How long a killed agent has between SIGTERM and SIGKILL (3000 ms). */
  killGrace?: number;
  /** Where the temporary directories go (the OS's temporary directory). */
  tmpDir?: string;
  /** How the command keeps a conversation over calls (`agent.session`); a preset's when absent. */
  session?: SessionArgs;
  /** Where conversations are kept (`fsm-agent-sessions` in the OS's temporary directory). */
  sessionsDir?: string;
  /** Whether this runtime may spawn processes (by default: Node's permission model allows it). */
  canSpawn?: () => boolean;
  /** The model of each tier, over the preset's (`agent.tier`; createAgents' `tiers` win). */
  tiers?: TierModels;
};

/** Fills a template; throws on an unknown placeholder or a required one without a value. */
export function expandTemplate(
  template: CommandTemplate,
  values: Partial<Record<Placeholder, string | undefined>>,
): string[] {
  const items = typeof template === "string" ? template.split(/\s+/).filter(Boolean) : template;
  const fill = (arg: string) =>
    arg.replace(placeholderPattern(), (_, name: string) => {
      if (!isPlaceholder(name)) {
        throw new Error(`unknown placeholder "{${name}}" in the agent command`);
      }
      const value = values[name as Placeholder];
      if (value === undefined) throw new Error(`no value for "{${name}}" in the agent command`);
      return value;
    });
  const out: string[] = [];
  for (const item of items) {
    if (typeof item === "string") {
      out.push(fill(item));
      continue;
    }
    const names = item.flatMap((arg) => [...arg.matchAll(placeholderPattern())].map((m) => m[1]));
    const unknown = names.find((n) => !isPlaceholder(n));
    if (unknown) throw new Error(`unknown placeholder "{${unknown}}" in the agent command`);
    if (names.some((n) => values[n as Placeholder] === undefined)) continue;
    out.push(...item.map(fill));
  }
  return out;
}

const usesAny = (template: CommandTemplate, names: Placeholder[]) => {
  const args = typeof template === "string" ? [template] : template.flat();
  return args.some((arg) => names.some((n) => arg.includes(placeholder(n))));
};

/** The prompt the agent gets: the call's, how its workspace works, how to give its outputs. */
function agentPrompt(call: AgentCall, withSystem: boolean): string {
  return [
    ...(withSystem && call.system ? [call.system.trim(), ""] : []),
    call.prompt.trim(),
    "",
    "## Your workspace",
    "",
    "Your working directory holds this step's files: read and change them there. Changes to",
    "files that are not declared outputs are not kept.",
    "",
    "## Your result",
    "",
    `When you are done, call the tool \`${SUBMIT_TOOL}\` (MCP server \`${MCP_SERVER}\`) once`,
    "with the outputs, an object of this JSON Schema:",
    "",
    "```json",
    encodeOutputsSchema(call.outputs, { pretty: true }),
    "```",
    "",
  ].join("\n");
}

const defaultCanSpawn = () => {
  const permission = (process as { permission?: { has(scope: string): boolean } }).permission;
  return !permission || permission.has("child");
};

const addUsage = (sum: AgentUsage, more: AgentUsage | undefined) => {
  for (const [key, value] of Object.entries(more ?? {})) {
    if (typeof value === "number") sum[key] = (sum[key] ?? 0) + value;
  }
};

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The CLI agent adapter. */
export function cliAdapter(options: CliAdapterOptions | PresetName): AgentAdapter {
  const opts: CliAdapterOptions = typeof options === "string" ? { preset: options } : options;
  const preset = opts.preset
    ? (PRESETS as Record<string, (typeof PRESETS)[PresetName]>)[opts.preset]
    : undefined;
  if (opts.preset && !preset) throw new Error(`no CLI agent preset "${opts.preset}"`);
  const template = opts.cmd ?? preset?.cmd;
  if (!template) throw new Error("the CLI agent adapter needs a command (cmd) or a preset");
  const cmd: CommandTemplate = template;
  const stdin = opts.stdin ?? preset?.stdin ?? false;
  const parser = opts.parser ?? preset?.parser ?? textParser;
  const presetEnv = (preset as { env?: Record<string, string> } | undefined)?.env;
  const sessionArgs = opts.session ?? (preset as { session?: SessionArgs } | undefined)?.session;
  const killGrace = opts.killGrace ?? 3000;
  const canSpawn = opts.canSpawn ?? defaultCanSpawn;
  const parent = opts.tmpDir ?? tmpdir();
  const presetTiers = (preset as { tiers?: TierModels } | undefined)?.tiers;
  const tiers: TierModels = { ...presetTiers, ...opts.tiers };

  return {
    ...(Object.keys(tiers).length ? { tiers } : {}),
    // A command takes an effort only through its `{effort}` placeholder.
    effort: usesAny(cmd, ["effort"]),
    unavailable: () =>
      canSpawn()
        ? undefined
        : "this runtime cannot spawn processes: the CLI agent adapter runs agents as child processes",
    run: (call, { signal }) => eventStream((emit, sig) => runCall(call, emit, sig), signal),
  };

  /** The conversation a call goes on in, when its agent block names one. */
  async function sessionOf(call: AgentCall, fresh = false): Promise<CliSession | undefined> {
    const name = call.agent.session;
    if (name === undefined) return undefined;
    if (!sessionArgs) {
      throw new Error("agent.session: this agent command cannot keep a conversation over calls");
    }
    const root = opts.sessionsDir ?? join(parent, "fsm-agent-sessions");
    return openSession(root, call.source, String(name), sessionArgs, fresh);
  }

  async function runCall(
    call: AgentCall,
    emit: (event: AgentEvent) => void,
    signal: AbortSignal,
  ): Promise<AgentResult> {
    const session = await sessionOf(call);
    const first = await runOnce(call, emit, signal, session);
    if (!("gone" in first)) return first;
    // the conversation is no longer where the CLI keeps them: a new one, from the call's prompt alone
    emit({
      type: "text",
      text: `the conversation "${call.agent.session}" is gone: a new one opens`,
    });
    const again = await runOnce(call, emit, signal, await sessionOf(call, true));
    if ("gone" in again) throw new Error(again.gone);
    return again;
  }

  async function runOnce(
    call: AgentCall,
    emit: (event: AgentEvent) => void,
    signal: AbortSignal,
    session: CliSession | undefined,
  ): Promise<AgentResult | { gone: string }> {
    // The latest submission that matches the outputs' schema, else the last one (whose problems
    // the state then reports): an invalid submission never replaces a valid one.
    let submitted: Record<string, unknown> | undefined;
    let submittedValid = false;
    const submit: AgentTool = {
      name: SUBMIT_TOOL,
      description:
        "Gives the step's outputs, an object of the declared schema. Call it once, at the end.",
      inputSchema: call.outputs,
      async run(input) {
        const problems = checkSchema(call.outputs, input);
        if (!problems.length || !submittedValid) submitted = structuredClone(input);
        if (problems.length) {
          throw new Error(
            `the outputs do not match the schema (${problems.join("; ")})${submittedValid ? "; the earlier valid outputs are kept" : ""}`,
          );
        }
        submittedValid = true;
        return "ok";
      },
    };
    const tools = [...call.tools.filter((t) => t.name !== SUBMIT_TOOL), submit];
    const control = await controlDir(parent);
    const cleanups: (() => Promise<unknown>)[] = [() => control.dispose()];
    const cleanup = async () => {
      for (const done of cleanups.reverse()) await done().catch(() => {});
    };
    try {
      const dir = await materialise(call.files, parent, session?.work);
      if (!session) cleanups.push(() => dir.dispose());
      const mcp = await serveMcp(tools, {
        onCall: (c) =>
          emit({
            type: "tool",
            name: c.name,
            input: c.input,
            ...(c.error !== undefined ? { error: c.error } : { output: c.output }),
          }),
      });
      cleanups.push(() => mcp.close());

      const withSystem = !usesAny(cmd, ["system", "systemFile"]);
      const prompt = agentPrompt(call, withSystem);
      const schema = encodeOutputsSchema(call.outputs);
      const mcpConfig = encodeMcpConfig(mcp.url, mcp.token);
      const model = typeof call.agent.model === "string" ? call.agent.model : undefined;
      const effort = typeof call.agent.effort === "string" ? call.agent.effort : undefined;
      const items = typeof cmd === "string" ? cmd.split(/\s+/).filter(Boolean) : cmd;
      const command =
        session && sessionArgs
          ? [
              ...items.filter((x) => typeof x !== "string" || !sessionArgs.without?.includes(x)),
              ...(session.resumed ? sessionArgs.resume : sessionArgs.open),
            ]
          : cmd;
      const argv = expandTemplate(command, {
        prompt,
        promptFile: await control.write("prompt", prompt),
        system: call.system,
        systemFile: call.system ? await control.write("system", call.system) : undefined,
        model,
        effort,
        dir: dir.path,
        mcpUrl: mcp.url,
        mcpConfigFile: await control.write("mcpConfig", mcpConfig),
        outputsSchema: schema,
        outputsSchemaFile: await control.write("outputsSchema", schema),
        allowedTools: [...tools.map((t) => mcpToolName(t.name)), ...call.ownTools].join(","),
        ownTools: call.ownTools.join(","),
        sessionId: session?.id,
      });
      signal.throwIfAborted();

      const final: { outputs?: Record<string, unknown>; summary?: string; usage?: AgentUsage } = {};
      const parse = parser();
      const exit = await spawnAgent(argv, {
        cwd: dir.path,
        env: {
          ...process.env,
          ...presetEnv,
          ...opts.env,
          [AGENT_ENV.mcpUrl]: mcp.url,
          [AGENT_ENV.mcpToken]: mcp.token,
          [AGENT_ENV.dir]: dir.path,
        },
        input: stdin ? prompt : undefined,
        signal,
        killGrace,
        onLine(line) {
          for (const event of parse(line) as CliLineEvent[]) {
            if (event.type === "final") {
              if (event.error) throw new Error(`the agent failed: ${event.error}`);
              if (event.outputs) final.outputs = event.outputs;
              if (event.summary) final.summary = event.summary;
              if (event.usage) {
                final.usage = {};
                addUsage(final.usage, event.usage);
              }
            } else emit(event);
          }
        },
      });
      if (signal.aborted) throw signal.reason;
      if (exit.error) throw exit.error;
      if (exit.code !== 0) {
        const tail = exit.stderr.trim();
        if (session?.resumed && sessionArgs?.gone?.(tail)) return { gone: tail };
        throw new Error(
          `the agent exited with code ${exit.code ?? exit.signal}${tail ? `: ${tail}` : ""}`,
        );
      }
      await dir.syncBack();
      const usage = session ? await session.close(final.usage) : final.usage;
      // A valid `submit_outputs` call, else the CLI's own output when valid, else what there is.
      const finalValid =
        final.outputs !== undefined && !checkSchema(call.outputs, final.outputs).length;
      // An empty submission says nothing: an agent may send one first and give its values at the end.
      const said = Object.keys(submitted ?? {}).length
        ? submittedValid || !finalValid
        : !finalValid;
      const outputs = (said ? submitted : undefined) ?? final.outputs ?? {};
      return {
        outputs: isObject(outputs) ? outputs : {},
        ...(final.summary ? { summary: final.summary } : {}),
        ...(usage ? { usage } : {}),
      };
    } finally {
      await cleanup();
    }
  }
}

type Exit = { code: number | null; signal: string | null; stderr: string; error?: Error };

/** Runs the agent in its own process group; the signal kills the group (SIGTERM, then SIGKILL). */
function spawnAgent(
  argv: string[],
  options: {
    cwd: string;
    env: NodeJS.ProcessEnv;
    input?: string;
    signal: AbortSignal;
    killGrace: number;
    onLine(line: string): void;
  },
): Promise<Exit> {
  return new Promise((resolve) => {
    const [command, ...args] = argv;
    const child = spawn(command, args, {
      cwd: options.cwd,
      env: options.env,
      stdio: ["pipe", "pipe", "pipe"],
      detached: true,
    });
    let stderr = "";
    let lineError: Error | undefined;
    let settled = false;
    const group = (sig: NodeJS.Signals) => {
      if (child.pid === undefined) return;
      try {
        process.kill(-child.pid, sig);
      } catch {
        // the group is gone
      }
    };
    let killTimer: ReturnType<typeof setTimeout> | undefined;
    const kill = () => {
      group("SIGTERM");
      killTimer = setTimeout(() => group("SIGKILL"), options.killGrace);
      killTimer.unref?.();
    };
    options.signal.addEventListener("abort", kill, { once: true });
    const finish = (exit: Exit) => {
      if (settled) return;
      settled = true;
      options.signal.removeEventListener("abort", kill);
      // The call's processes end with it: whatever the agent left running is stopped.
      if (!options.signal.aborted) group("SIGTERM");
      resolve(lineError ? { ...exit, error: lineError } : exit);
    };
    child.on("error", (error) =>
      finish({
        code: null,
        signal: null,
        stderr,
        error: new Error(`the agent could not be started (${command}): ${error.message}`),
      }),
    );
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", (chunk: string) => {
      stderr = (stderr + chunk).slice(-4000);
    });
    const lines = createInterface({ input: child.stdout, crlfDelay: Number.POSITIVE_INFINITY });
    lines.on("line", (line) => {
      if (lineError) return;
      try {
        options.onLine(line);
      } catch (error) {
        lineError = error as Error;
        group("SIGTERM");
      }
    });
    child.stdin.on("error", () => {
      // the agent did not read its input
    });
    child.stdin.end(options.input ?? "");
    // Processes the agent leaves running may hold its stdout open, which holds back "close": once
    // the agent exits, its group is stopped (SIGTERM, then SIGKILL after the grace).
    child.on("exit", () => {
      if (options.signal.aborted) return;
      group("SIGTERM");
      const late = setTimeout(() => group("SIGKILL"), options.killGrace);
      late.unref?.();
    });
    child.on("close", (code, sig) => finish({ code, signal: sig, stderr }));
  });
}

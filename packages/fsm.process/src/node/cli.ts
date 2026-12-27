// The `fsm-process` CLI: build, validate, start, answer, run and inspect processes on Node.
// Every run lives in the home folder (`--home`, `.fsm-process` by default); `start` and `answer`
// advance a run until it waits or ends, then stop; `run` is a local single-user host.
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";
import { parseArgs } from "node:util";
import { clientText, surfaceText } from "@statewalker/webrun-views";
import { serveEngineApi } from "../adapters/wire/index.ts";
import { createAgents, parseTierOverrides, scriptedAdapter } from "../agents/index.ts";
import {
  type Actor,
  type AgentStates,
  type AnswerWrite,
  type InstanceEnd,
  type ProcessLoader,
  singleUserPolicy,
} from "../core/index.ts";
import type { RunControlState } from "../debug/index.ts";
import {
  analyzeLibrary,
  type BuildIssue,
  buildLibrary,
  cellLabel,
  cellTable,
  dataFlows,
  sequenceDiagram,
  type TierModels,
  validateLibrary,
} from "../definitions/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import {
  type AnswerScript,
  AnswerScriptError,
  answerScriptPlayer,
  decodeAnswerScript,
  requestAddressOf,
} from "../hitl/index.ts";
import { cliAdapter } from "./cli-agent/adapter.ts";
import { PRESETS, type PresetName } from "./cli-agent/presets.ts";
import { serveConnection, stdioTransport, type Transport } from "./connectors.ts";
import {
  createNodeHost,
  type HostAgents,
  type HostedRun,
  type NodeHost,
  RunLockedError,
} from "./host.ts";
import { readLease } from "./lease.ts";
import { nodeBundler, readLibrary } from "./library.ts";
import { nodeRunStore } from "./run-store.ts";
import { type TerminalForm, terminalForm } from "./terminal-form.ts";

export type CliIo = {
  cwd: string;
  stdout(text: string): void;
  stderr(text: string): void;
  /** Where `run` reads typed commands (and `run --stdio` its connector's frames). */
  stdin?: Readable;
  /** Where `run --stdio` writes its connector's frames. */
  stdoutStream?: NodeJS.WritableStream;
};

export const USAGE = `usage: fsm-process <command> [options]

commands:
  validate [library] [--strict]       check a process library (default: ./processes); it fails
                                      on errors, and with --strict on warnings too
  scopes [library] [--process <p>] [--flows]
                                      print each process's cells (cell, scope, readers,
                                      writers), its imports and exports, and its composites'
                                      contracts; with --flows, its data-flow edges too
  sequence [library] [--process <p>]  print a Mermaid sequence diagram of a process (default:
                                      each process no other spawns) and the processes it spawns
  build [library]                     validate, build and publish its bundles into the home
  start <process> [--run <id>] [--param k=v]… [--params <json>]
                                      start a published process (by name or hash); it advances
                                      until it waits or ends
  answer <run> <request> [--value <json>] [--set k=v]… | --decline <reason>
                                      answer an open request (its key, <instance>/<state>/<key>
                                      or its surface id), then advance until it waits or ends
  run [process] [--library <dir>] [--run <id>] [--param k=v]… [--answers <file>] [--forms]
      [--stdio]                       a local single-user host: resumes the home's unfinished
                                      runs, shows requests and Run control, and takes typed
                                      commands: answer <request> <json>, decline <request>
                                      <reason>, pause, continue, step, quit; with --stdio,
                                      serves the stdio connector instead (output on stderr)
  inspect <run> [--at <stamp>] [--history]
                                      show a run (any host's, even one advancing it now)

options:
  --home <dir>    the host's folder: runs, bundles and leases (default: ./.fsm-process)
  --idle <ms>     start, answer, run: how long a run must stay quiet to count as waiting (500;
                  run: at most 200, once its stdin ended)
  --lease <ms>    build, start, answer, run: the ttl of the run leases this host takes, so how
                  long a run stays locked after the CLI is killed (30000)
  --agent <a>     start, answer, run: who plays agent states: claude, codex (their CLIs, by
                  preset), scripted (the processes' scripted/ stand-ins, the default) or a
                  command template ("my-agent --model {model} {promptFile}"; the prompt goes on
                  stdin unless it names {promptFile})
  --tier <t=m>    start, answer, run: the model of a tier (edge, small, normal, big) for agent
                  states that ask for one (agent.tier), over the preset's (claude: small
                  claude-haiku-5-5, normal claude-sonnet-5-6, big claude-opus-5-6; edge falls back
                  to small); repeatable: --tier small=my-model --tier edge=local-model
  --answers <f>   run: answers open requests from a scripted answer file, in its order
                  ({"answers": [{"request", "value"} | {"request", "decline"}]})
  --forms         run: asks each open request field by field in the terminal (an empty line
                  takes the default, :decline <reason> declines, :<command> runs a command)
`;

const options = {
  home: { type: "string" },
  run: { type: "string" },
  param: { type: "string", multiple: true },
  params: { type: "string" },
  idle: { type: "string" },
  lease: { type: "string" },
  value: { type: "string" },
  set: { type: "string", multiple: true },
  decline: { type: "string" },
  library: { type: "string" },
  at: { type: "string" },
  history: { type: "boolean" },
  stdio: { type: "boolean" },
  agent: { type: "string" },
  tier: { type: "string", multiple: true },
  answers: { type: "string" },
  forms: { type: "boolean" },
  strict: { type: "boolean" },
  process: { type: "string" },
  flows: { type: "boolean" },
  help: { type: "boolean", short: "h" },
} as const;

class UsageError extends Error {}

/** `k=v`: v as JSON when it parses, otherwise the string. */
function assignments(list: string[] | undefined, into: Record<string, unknown> = {}) {
  for (const item of list ?? []) {
    const eq = item.indexOf("=");
    if (eq <= 0) throw new UsageError(`"${item}" is not key=value`);
    const raw = item.slice(eq + 1);
    let value: unknown = raw;
    try {
      value = JSON.parse(raw);
    } catch {
      // a plain string
    }
    into[item.slice(0, eq)] = value;
  }
  return into;
}

function jsonObject(text: string | undefined, what: string): Record<string, unknown> {
  if (text === undefined) return {};
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new UsageError(`${what} is not JSON: ${text}`);
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new UsageError(`${what} must be a JSON object`);
  }
  return value as Record<string, unknown>;
}

/** A positive number of ms, or undefined when the option is absent. */
function positiveMs(text: string | undefined, what: string): number | undefined {
  if (text === undefined) return undefined;
  const ms = Number(text);
  if (!Number.isFinite(ms) || ms <= 0)
    throw new UsageError(`${what} must be a positive number of ms`);
  return ms;
}

/**
 * The agent states of the CLI's host: scripted stand-ins, and the agent `--agent` names; `tiers`
 * (`--tier t=m`) map model tiers over the adapter's own; `sessionsDir` keeps the conversations.
 */
export function cliAgents(
  agent: string | undefined,
  tiers: TierModels = {},
  sessionsDir?: string,
): (loader: ProcessLoader, host: HostAgents) => AgentStates {
  const name = agent ?? "scripted";
  const withTiers = Object.keys(tiers).length ? { tiers } : {};
  return (loader, { recorded }) => {
    const scripted = scriptedAdapter({ loader });
    // `recorded`: Restart from here replays the original run's agent calls.
    if (name === "scripted") {
      return createAgents({ adapters: { scripted, recorded }, default: "scripted", ...withTiers });
    }
    const adapter =
      name in PRESETS
        ? cliAdapter({ preset: name as PresetName, ...(sessionsDir ? { sessionsDir } : {}) })
        : cliAdapter({ cmd: name, stdin: !name.includes("{promptFile}") });
    const key = name in PRESETS ? name : "cli";
    return createAgents({
      adapters: { scripted, recorded, [key]: adapter },
      default: key,
      ...withTiers,
    });
  };
}

function tierOverrides(items: string[] | undefined): TierModels {
  try {
    return parseTierOverrides(items ?? []);
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
}

async function readAnswerScript(cwd: string, file: string): Promise<AnswerScript> {
  let text: string;
  try {
    text = await readFile(resolve(cwd, file), "utf8");
  } catch (error) {
    throw new UsageError(`cannot read the answer script ${file}: ${(error as Error).message}`);
  }
  try {
    return decodeAnswerScript(text);
  } catch (error) {
    if (error instanceof AnswerScriptError) throw new UsageError(`${file}: ${error.message}`);
    throw error;
  }
}

const issueLine = (i: BuildIssue) =>
  `${i.severity} ${i.rule} ${i.process ?? "-"}${i.path.length ? ` ${i.path.join("/")}` : ""}: ${i.message}`;

/** Runs the CLI; resolves with the exit code (0 ok, 1 failed, 2 usage). */
export async function runCli(argv: string[], io: CliIo): Promise<number> {
  let parsed: ReturnType<typeof parseArgs<{ options: typeof options; allowPositionals: true }>>;
  try {
    parsed = parseArgs({ args: argv, options, allowPositionals: true, strict: true });
  } catch (error) {
    io.stderr(`${(error as Error).message}\n\n${USAGE}`);
    return 2;
  }
  const { values, positionals } = parsed;
  const [command, ...args] = positionals;
  if (values.help || !command) {
    (values.help ? io.stdout : io.stderr)(USAGE);
    return values.help ? 0 : 2;
  }
  const home = resolve(io.cwd, values.home ?? ".fsm-process");
  const actor: Actor = { kind: "person", id: "user" };
  const idle = Number(values.idle ?? 500);
  const libraryDir = (dir?: string) => resolve(io.cwd, dir ?? "processes");

  try {
    const ttl = positiveMs(values.lease, "--lease");
    const tiers = tierOverrides(values.tier);
    const newHost = (resumeRuns = false) =>
      createNodeHost({
        home,
        actor,
        policy: singleUserPolicy(actor),
        resumeRuns,
        agents: cliAgents(values.agent, tiers, join(home, "sessions")),
        ...(ttl !== undefined ? { lease: { ttl } } : {}),
      });
    switch (command) {
      case "validate":
        return await validate(libraryDir(args[0] ?? values.library), io, values.strict ?? false);
      case "scopes":
      case "sequence":
        return await scopesCommand(command, libraryDir(args[0] ?? values.library), values, io);
      case "build": {
        const host = await newHost();
        try {
          return await build(host, libraryDir(args[0] ?? values.library), io);
        } finally {
          await host.close();
        }
      }
      case "start": {
        if (!args[0]) throw new UsageError("start needs a process");
        const parameters = assignments(values.param, jsonObject(values.params, "--params"));
        const host = await newHost();
        try {
          const run = await host.start(args[0], {
            parameters,
            ...(values.run ? { runId: values.run } : {}),
          });
          await report(run, await run.settle({ idle }), io);
          return 0;
        } finally {
          await host.close();
        }
      }
      case "answer": {
        const [runId, request] = args;
        if (!runId || !request) throw new UsageError("answer needs a run and a request");
        const write: AnswerWrite =
          values.decline !== undefined
            ? { action: "decline", reason: values.decline }
            : {
                action: "accept",
                value: assignments(values.set, jsonObject(values.value, "--value")),
              };
        const host = await newHost();
        try {
          const run = await host.open(runId);
          await run.settle({ idle: Math.min(idle, 200) });
          const outcome = await run.answer(request, write);
          if (!outcome.accepted) {
            io.stderr(
              `refused: ${outcome.refusal}${outcome.detail ? `: ${outcome.detail}` : ""}\n`,
            );
            return 1;
          }
          await report(run, await run.settle({ idle }), io);
          return 0;
        } finally {
          await host.close();
        }
      }
      case "inspect": {
        if (!args[0]) throw new UsageError("inspect needs a run");
        return await inspect(home, args[0], values, io);
      }
      case "run": {
        const script = values.answers ? await readAnswerScript(io.cwd, values.answers) : undefined;
        return await serve(newHost, args[0], { ...values, script, idle }, io);
      }
      default:
        throw new UsageError(`unknown command "${command}"`);
    }
  } catch (error) {
    if (error instanceof UsageError) {
      io.stderr(`${error.message}\n\n${USAGE}`);
      return 2;
    }
    if (error instanceof RunLockedError) {
      io.stderr(`${error.message}\n`);
      return 1;
    }
    io.stderr(`error: ${(error as Error).message}\n`);
    return 1;
  }
}

/** Validates the library at `dir`: fails on an error, and on a warning when `strict`. */
async function validate(dir: string, io: CliIo, strict: boolean): Promise<number> {
  const files = await readLibrary(dir);
  const result = validateLibrary(files);
  for (const issue of result.issues) io.stderr(`${issueLine(issue)}\n`);
  if (!result.valid) return 1;
  if (strict && result.issues.some((i) => i.severity === "warning")) return 1;
  const names = Object.keys(files)
    .filter((p) => /^[^/]+\/process\.json$/.test(p))
    .map((p) => p.split("/")[0]);
  io.stdout(`valid: ${names.join(", ")}\n`);
  return 0;
}

/** `scopes` and `sequence`: the data-scope analysis of a library (docs/data-scopes.md). */
async function scopesCommand(
  command: "scopes" | "sequence",
  dir: string,
  values: { process?: string; flows?: boolean },
  io: CliIo,
): Promise<number> {
  const result = validateLibrary(await readLibrary(dir));
  const all = analyzeLibrary(result.processes);
  if (values.process !== undefined && !all.has(values.process)) {
    io.stderr(`no process "${values.process}" in ${dir}\n`);
    return 1;
  }
  const spawned = new Set([...result.processes.values()].flatMap((p) => p.spawns));
  const names = values.process
    ? [values.process]
    : [...all.keys()].sort().filter((n) => command === "scopes" || !spawned.has(n));
  const out: string[] = [];
  for (const name of names) {
    const scopes = all.get(name);
    if (!scopes) continue;
    if (command === "sequence") {
      const charts = new Map([...result.processes].map(([n, p]) => [n, p.chart]));
      out.push(`%% ${name}\n${sequenceDiagram(all, charts, name)}`);
      continue;
    }
    let text = cellTable(scopes);
    if (values.flows) {
      for (const f of dataFlows(scopes))
        text += `flow ${f.from} -> ${f.to}: ${cellLabel(f.cell)}\n`;
    }
    out.push(text);
  }
  io.stdout(out.join("\n"));
  return 0;
}

async function build(host: NodeHost, dir: string, io: CliIo): Promise<number> {
  const result = await buildLibrary(await readLibrary(dir), { bundler: nodeBundler() });
  for (const issue of result.issues) io.stderr(`${issueLine(issue)}\n`);
  if (!result.valid) return 1;
  await host.publish(result.bundles);
  for (const bundle of result.bundles) {
    io.stdout(`${bundle.manifest.name} ${bundle.manifest.hash}\n`);
  }
  return 0;
}

const ending = async (run: HostedRun) => {
  const end = (await Promise.race([run.handle.finished, Promise.resolve(undefined)])) as
    | InstanceEnd
    | undefined;
  return end ? ` (${end.event})` : "";
};

/** Prints a run's state: ended, or waiting with its open requests. */
async function report(run: HostedRun, state: "ended" | "waiting", io: CliIo) {
  if (state === "ended") {
    io.stdout(`run ${run.id}: ended${await ending(run)}\n`);
    return;
  }
  io.stdout(`run ${run.id}: waiting\n`);
  for (const request of run.openRequests()) {
    for (let i = 0; i < 200 && !run.client.surface(request.surface); i++) {
      await new Promise((r) => setTimeout(r, 5));
    }
    io.stdout(`${surfaceText(run.client, request.surface)}\n`);
  }
}

async function inspect(
  home: string,
  runId: string,
  values: { at?: string; history?: boolean },
  io: CliIo,
): Promise<number> {
  // Reads only: no lease, no engine advancing anything.
  const host = await createNodeHost({
    home,
    policy: singleUserPolicy(),
  });
  try {
    const state = await host.history.restore(runId, values.at);
    const { run } = state;
    io.stdout(`run ${run.run}\n`);
    io.stdout(`process: ${run.process} ${run.hash}\n`);
    io.stdout(`status: ${run.status}\n`);
    io.stdout(`owner: ${run.owner.kind}:${run.owner.id}\n`);
    io.stdout(`at: ${state.stamp}\n`);
    const lease = await readLease(nodeRunStore(home), runId);
    io.stdout(
      lease && lease.expiresAt > Date.now()
        ? `lease: held by ${lease.host} pid ${lease.pid} until ${new Date(lease.expiresAt).toISOString()}\n`
        : "lease: free\n",
    );
    for (const instance of state.instances) {
      io.stdout(
        `${instance.instance}: ${instance.machine.path.join("/") || "-"} (${instance.status}, ${instance.process})\n`,
      );
      for (const record of instance.stateData ?? []) {
        if (record.type === "request" && record.request.status === "open") {
          io.stdout(
            `  open: ${requestAddressOf(instance.instance, record)}  ${record.request.message}\n`,
          );
        }
      }
    }
    if (values.history) {
      io.stdout("history:\n");
      for (const instance of state.instances) {
        for await (const entry of host.history.entries(runId, instance.instance)) {
          if (values.at && entry.stamp > values.at) break;
          io.stdout(`  ${historyLine(instance.instance, entry)}\n`);
        }
      }
    }
    return 0;
  } finally {
    await host.close();
  }
}

function historyLine(instance: string, entry: HistoryEntry): string {
  const { stamp, type, ...rest } = entry as HistoryEntry & Record<string, unknown>;
  const detail = JSON.stringify(rest);
  return `${stamp} ${instance} ${type} ${detail.length > 160 ? `${detail.slice(0, 157)}...` : detail}`;
}

/** Run control in one line: its status, why it stopped and who stopped it, what it holds. */
function controlLine(control: RunControlState): string {
  const stop = control.stopped;
  const why = stop ? ` (${stop.reason}${stop.actor ? ` by ${stop.actor.id}` : ""})` : "";
  return `${control.status}${why}, held: ${control.held.length}`;
}

/** The typed commands of `run`. */
const COMMANDS = ["answer", "decline", "pause", "continue", "step", "quit"];

const endedRuns = new WeakSet<HostedRun>();
const hasEnded = (run: HostedRun) => endedRuns.has(run);
const watchEnd = (run: HostedRun) => {
  const mark = () => endedRuns.add(run);
  run.handle.finished.then(mark, mark);
};

/** `run`: a long-lived local host for one person. */
async function serve(
  newHost: (resumeRuns?: boolean) => Promise<NodeHost>,
  process: string | undefined,
  values: {
    library?: string;
    run?: string;
    param?: string[];
    params?: string;
    stdio?: boolean;
    forms?: boolean;
    script?: AnswerScript;
    /** `--idle`, in ms. */
    idle: number;
  },
  io: CliIo,
): Promise<number> {
  const host = await newHost(true);
  // With --stdio, stdout carries the connector's frames: the terminal output goes to stderr.
  const say = values.stdio ? io.stderr : io.stdout;
  const closers: Array<() => unknown> = [];
  try {
    if (values.library) {
      const code = await build(host, resolve(io.cwd, values.library), {
        ...io,
        stdout: () => {},
      });
      if (code) return code;
    }
    let transportClosed: Promise<void> = new Promise<void>(() => {});
    let target: HostedRun | undefined;
    if (process) {
      target = await host.start(process, {
        parameters: assignments(values.param, jsonObject(values.params, "--params")),
        ...(values.run ? { runId: values.run } : {}),
      });
    } else if (values.run) {
      target = await host.open(values.run);
    }
    for (const run of host.runs()) {
      watchEnd(run);
      say(`run ${run.id}: hosted\n`);
    }

    if (values.stdio) {
      if (!io.stdin || !io.stdoutStream) throw new Error("--stdio needs the process's stdio");
      const transport: Transport = stdioTransport(io.stdin, io.stdoutStream as never);
      closers.push(
        serveConnection(transport, {
          views: host.views,
          actor: host.actor,
          api: (port) => serveEngineApi(port, host.api, host.actor),
        }),
      );
      // The peer went away: nobody is served any more, so stop (and release the leases).
      transportClosed = new Promise((resolveClosed) =>
        transport.closeSignal.addEventListener("abort", () => resolveClosed()),
      );
    }

    // The terminal view: each run's surfaces as text, and its Run control (as every debugger on
    // the engine API sees it), when they change.
    const shown = new Map<string, string>();
    const renderOnce = async () => {
      for (const run of host.runs()) {
        const control = await host.api.control(host.actor, run.id).catch(() => undefined);
        const text = [
          `── run ${run.id} ──`,
          `Run control: ${control ? controlLine(control) : "not live"}  [pause | continue | step]`,
          clientText(run.client),
        ].join("\n");
        if (shown.get(run.id) !== text) {
          shown.set(run.id, text);
          say(`${text}\n`);
        }
      }
    };
    // One render at a time; a render asked for meanwhile runs once more after it.
    let rendering: Promise<void> | undefined;
    let again = false;
    const render = (): Promise<void> => {
      if (rendering) {
        again = true;
        return rendering;
      }
      rendering = (async () => {
        do {
          again = false;
          await renderOnce();
        } while (again);
      })().finally(() => {
        rendering = undefined;
      });
      return rendering;
    };

    // The answers no person types: the script's, then (with --forms) one form at a time.
    const player = values.script ? answerScriptPlayer(values.script) : undefined;
    let form: { run: HostedRun; surface: string; form: TerminalForm } | undefined;
    /** Lines typed while no form was open, kept for the next form (typed ahead). */
    const ahead: string[] = [];
    /** Requests no form can answer (files), told once. */
    const told = new Set<string>();
    const ask = () => {
      const prompt = form?.form.prompt();
      if (prompt) say(prompt);
    };
    const submit = async (write: AnswerWrite) => {
      const current = form;
      form = undefined;
      if (!current) return;
      say("\n");
      const outcome = await current.run.answer(current.surface, write);
      if (!outcome.accepted) {
        say(`refused: ${outcome.refusal}${outcome.detail ? `: ${outcome.detail}` : ""}\n`);
      }
    };
    /** Gives the line to the open form; resolves whether it took it. */
    const toForm = async (line: string): Promise<boolean> => {
      if (!form) return false;
      const step = form.form.input(line);
      if ("error" in step) {
        say(`${step.error}\n`);
        ask();
      } else if ("done" in step) await submit(step.done);
      else ask();
      return true;
    };
    let driving: Promise<void> | undefined;
    const driveOnce = async () => {
      for (const run of host.runs()) {
        for (
          let next = player?.next(run.openRequests());
          next;
          next = player?.next(run.openRequests())
        ) {
          const r = next.request;
          say(`answers[${next.step}] answers ${requestAddressOf(r.instance, r)}\n`);
          const outcome = await run.answer(r.surface, next.write);
          if (!outcome.accepted) {
            say(`refused: ${outcome.refusal}${outcome.detail ? `: ${outcome.detail}` : ""}\n`);
          }
        }
      }
      if (!values.forms) return;
      // A form whose request closed elsewhere (answered, withdrawn) is dropped.
      if (form && !form.run.openRequests().some((r) => r.surface === form?.surface))
        form = undefined;
      if (form) return;
      for (const run of host.runs()) {
        for (const r of run.openRequests()) {
          if (told.has(r.surface)) continue;
          const made = terminalForm(r.request);
          if ("unsupported" in made) {
            told.add(r.surface);
            say(`${requestAddressOf(r.instance, r)}: ${made.unsupported}\n`);
            continue;
          }
          form = { run, surface: r.surface, form: made };
          say(`${made.intro}\n`);
          ask();
          while (form && ahead.length) await toForm(ahead.shift() as string);
          return;
        }
      }
    };
    const drive = () => {
      driving ??= driveOnce().finally(() => {
        driving = undefined;
      });
      return driving;
    };
    const timer = setInterval(() => {
      void render().then(drive);
    }, 50);
    closers.push(() => clearInterval(timer));

    const pick = () => target ?? host.runs()[0];
    const quit = new Promise<void>((resolveQuit) => {
      if (!io.stdin || values.stdio) return;
      const lines = createInterface({ input: io.stdin });
      closers.push(() => lines.close());
      // Commands run one after the other; the end of the input waits for them.
      let pending: Promise<unknown> = Promise.resolve();
      const handle = async (typed: string) => {
        // With --forms, a line is the open form's (or the next form's), unless it is a command:
        // `:<command>` always, a bare command word while no form is open.
        let line = typed;
        if (values.forms) {
          const command = line.trim().startsWith(":") && !line.trim().startsWith(":decline");
          if (command) line = line.trim().slice(1);
          else if (await toForm(line)) return;
          else if (!COMMANDS.includes(line.trim().split(/\s+/)[0])) {
            ahead.push(line);
            return;
          }
        }
        const [word, request, ...rest] = line.trim().split(/\s+/);
        const run = pick();
        try {
          if (!word) return;
          if (word === "quit") return resolveQuit();
          if (!run) return say("no run is hosted\n");
          // Run control through the engine API: stop reasons, breakpoints, every debugger sees it.
          if (word === "pause") await host.api.pause(host.actor, run.id);
          else if (word === "continue") await host.api.continue(host.actor, run.id);
          else if (word === "step") await host.api.step(host.actor, run.id);
          else if (word === "answer" || word === "decline") {
            if (!request) return say(`${word} needs a request\n`);
            const tail = rest.join(" ");
            const write: AnswerWrite =
              word === "decline"
                ? { action: "decline", reason: tail }
                : { action: "accept", value: jsonObject(tail || "{}", "the answer") };
            const outcome = await run.answer(request, write);
            if (!outcome.accepted) {
              say(`refused: ${outcome.refusal}${outcome.detail ? `: ${outcome.detail}` : ""}\n`);
            }
          } else say(`unknown command "${word}" (answer, decline, pause, continue, step, quit)\n`);
          await render();
        } catch (error) {
          say(`error: ${(error as Error).message}\n`);
        }
      };
      lines.on("line", (line) => {
        pending = pending.then(() => handle(line));
      });
      // How quiet a run must be, once stdin ended, to count as waiting (`--idle`, at most 200 ms).
      const closeIdle = Math.min(values.idle, 200);
      lines.on("close", () => {
        pending
          .then(async () => {
            // Lines typed ahead wait for their forms, as long as a form opens for them: once the
            // runs are quiet and no form is open (they wait for a request no form takes, a
            // timer, or nothing), the lines left are told, not waited for.
            while (ahead.length && host.runs().some((run) => !hasEnded(run))) {
              await drive();
              if (!form) {
                await Promise.all(host.runs().map((run) => run.settle({ idle: closeIdle })));
                await drive();
                if (!form) break;
              }
              await new Promise((r) => setTimeout(r, 20));
            }
            if (ahead.length) {
              const n = ahead.length;
              say(`${n} line${n === 1 ? "" : "s"} no form took: ${ahead.splice(0).join(" | ")}\n`);
            }
          })
          .then(() => Promise.all(host.runs().map((run) => run.settle({ idle: closeIdle }))))
          .then(() => drive())
          .then(() => resolveQuit());
      });
    });
    const ended = target
      ? target.handle.finished.then(async () => {
          await render();
          say(`run ${target.id}: ended${await ending(target)}\n`);
        })
      : new Promise<void>(() => {});
    await Promise.race([quit, ended, transportClosed]);
    return 0;
  } finally {
    for (const close of closers.reverse()) await close();
    await host.close();
  }
}

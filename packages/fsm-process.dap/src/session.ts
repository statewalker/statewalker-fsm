// The adapter: one DAP session over one run, through the engine API (statewalker-root#646, ADR
// engine-api-and-ui-projection). Instances are threads, an instance's active states its stack
// frames (innermost first), its variables and its states' data the frames' scopes. Function and
// data breakpoints are the engine's breakpoints, merged with other debuggers' in the run's shared
// Run control. Step back moves a Debug session's cursor through the recorded history: time travel
// only reads. What DAP lacks is custom requests (`fsm/…`), which only our own extension sends.
import type {
  ActorApi,
  Breakpoint,
  BreakpointState,
  DebugSessionView,
  HistoryEntry,
  InstanceSnapshot,
  ProcessState,
  RunControlState,
  RunInfo,
  StepKind,
} from "@statewalker/fsm-process.core";
import { cursorBack, cursorForward } from "@statewalker/fsm-process.core";
import { conditionProblem, isUnreadable, parseFunctionBreakpoint } from "./breakpoints.ts";

/** The run a session debugs, as a connector gives it. */
export type DapTarget = {
  /** The engine API as the debugger's actor. */
  api: ActorApi;
  run: string;
  /** Ends what the connector opened for the session (a host, a connection). */
  close(): Promise<void>;
};

/** Opens the run of a `launch` or an `attach` request, from its arguments. */
export type DapConnector = {
  /** Starts a run, paused before its first step commits. */
  launch(args: Record<string, unknown>): Promise<DapTarget>;
  /** Opens a run that exists already. */
  attach(args: Record<string, unknown>): Promise<DapTarget>;
};

export type DapRequest = {
  seq: number;
  type: "request";
  command: string;
  arguments?: Record<string, unknown>;
};

/** What a session sends: responses and events, numbered by the caller. */
export type DapOutgoing =
  | {
      type: "response";
      request_seq: number;
      command: string;
      success: boolean;
      message?: string;
      body?: unknown;
    }
  | { type: "event"; event: string; body?: unknown };

/** A failed request, answered with its message. */
class DapError extends Error {}

/** The exception filter for failed step checks. */
const CHECK_FILTER = "check";

export const CAPABILITIES = {
  supportsConfigurationDoneRequest: true,
  supportsFunctionBreakpoints: true,
  supportsConditionalBreakpoints: true,
  supportsHitConditionalBreakpoints: true,
  supportsDataBreakpoints: true,
  supportsStepBack: true,
  supportsSingleThreadExecutionRequests: true,
  supportsTerminateRequest: true,
  supportTerminateDebuggee: true,
  supportSuspendDebuggee: true,
  supportsEvaluateForHovers: false,
  supportsExceptionFilterOptions: true,
  exceptionBreakpointFilters: [
    {
      filter: CHECK_FILTER,
      label: "Failed step checks",
      description: "Stop after a step check fails (inputs, outputs, events, …).",
      default: false,
      supportsCondition: true,
    },
  ],
};

type Frame = { instance: string; depth: number };
type BreakpointSlot = { dap: number; engine: Breakpoint & { id: string }; reason: string };

const json = (value: unknown) => JSON.stringify(value) ?? "undefined";

/** A value as one line of the Variables view. */
function display(value: unknown): string {
  if (Array.isArray(value)) return `Array(${value.length})`;
  if (value !== null && typeof value === "object") {
    const text = json(value);
    return text.length > 80 ? `${text.slice(0, 77)}...` : text;
  }
  return json(value);
}

/** The line (1-based) of each state of `path` in the chart's text, as `chartText` writes it. */
function stateLines(text: string, path: string[]): number[] {
  const lines = text.split("\n");
  const found: number[] = [];
  let from = 0;
  for (let depth = 0; depth < path.length; depth++) {
    // `JSON.stringify(chart, null, 2)`: the root's key at 2 spaces, each level of states 4 more.
    const wanted = `${" ".repeat(2 + 4 * depth)}"key": ${JSON.stringify(path[depth])}`;
    let at = -1;
    for (let i = from; i < lines.length; i++) {
      if (lines[i]?.startsWith(wanted)) {
        at = i;
        break;
      }
    }
    if (at < 0) break;
    found.push(at + 1);
    from = at + 1;
  }
  return found;
}

const chartText = (chart: ProcessState) => `${JSON.stringify(chart, null, 2)}\n`;

/** One DAP session. `send` gets every response and event, in order. */
export class DapSession {
  private readonly connector: DapConnector;
  private readonly send: (message: DapOutgoing) => void;
  private target: DapTarget | undefined;
  private mode: "launch" | "attach" | undefined;
  private launchArgs: Record<string, unknown> = {};
  private configured = false;
  private started = false;
  private ended = false;
  private readonly watchAbort = new AbortController();
  /** A tag unique to this session, in its breakpoints' ids. */
  private readonly tag = Math.random().toString(36).slice(2, 8);

  private readonly threads = new Map<string, number>();
  private readonly instancesOf = new Map<number, string>();
  private frames = new Map<number, Frame>();
  private refs = new Map<number, unknown>();
  /** A variables reference's instance, for its scope's data breakpoints. */
  private refInstances = new Map<number, string>();
  private nextId = 1;
  private readonly sources = new Map<number, { hash: string; text: string }>();
  private readonly sourceOfHash = new Map<string, number>();
  private readonly processOfHash = new Map<string, string>();

  private functionBreakpoints: BreakpointSlot[] = [];
  private dataBreakpoints: BreakpointSlot[] = [];
  private checkBreakpoints: BreakpointSlot[] = [];
  private nextBreakpoint = 1;

  /** The Debug session behind step back; attached on first need. */
  private debugSession: string | undefined;
  private cursor: string | undefined;
  private cursorView: DebugSessionView | undefined;

  private lastStatus: RunControlState["status"] | undefined;
  private lastStop: string | undefined;
  private resumed = false;

  constructor(connector: DapConnector, send: (message: DapOutgoing) => void) {
    this.connector = connector;
    this.send = send;
  }

  /** Answers one request. Never throws: a failure is a failed response. */
  async handle(request: DapRequest): Promise<void> {
    const args = request.arguments ?? {};
    try {
      const body = await this.dispatch(request.command, args);
      this.send({
        type: "response",
        request_seq: request.seq,
        command: request.command,
        success: true,
        ...(body !== undefined ? { body } : {}),
      });
      await this.afterResponse(request.command, args);
    } catch (error) {
      this.send({
        type: "response",
        request_seq: request.seq,
        command: request.command,
        success: false,
        message: (error as Error).message,
      });
    }
  }

  /** Ends the session's connection without a disconnect request (the client went away). */
  async dispose(): Promise<void> {
    if (this.ended) return;
    await this.disconnect({}).catch(() => undefined);
  }

  private event(event: string, body?: unknown) {
    this.send({ type: "event", event, ...(body !== undefined ? { body } : {}) });
  }

  private get api(): ActorApi {
    if (!this.target) throw new DapError("no run: launch or attach first");
    return this.target.api;
  }

  private get run(): string {
    if (!this.target) throw new DapError("no run: launch or attach first");
    return this.target.run;
  }

  private async dispatch(command: string, args: Record<string, unknown>): Promise<unknown> {
    switch (command) {
      case "initialize":
        return CAPABILITIES;
      case "launch":
        return this.open("launch", args);
      case "attach":
        return this.open("attach", args);
      case "configurationDone":
        this.configured = true;
        return undefined;
      case "setBreakpoints":
        // Source breakpoints: the chart shown as a frame's source is read-only, and has none.
        return {
          breakpoints: ((args.breakpoints as unknown[]) ?? []).map(() => ({
            verified: false,
            message: "use a function breakpoint: state:<name>, event:<name>, …",
          })),
        };
      case "setFunctionBreakpoints":
        return this.setFunctionBreakpoints(args);
      case "setExceptionBreakpoints":
        return this.setExceptionBreakpoints(args);
      case "dataBreakpointInfo":
        return this.dataBreakpointInfo(args);
      case "setDataBreakpoints":
        return this.setDataBreakpoints(args);
      case "threads":
        return this.threadList();
      case "stackTrace":
        return this.stackTrace(args);
      case "scopes":
        return this.scopes(args);
      case "variables":
        return this.variables(args);
      case "source":
        return this.source(args);
      case "evaluate":
        return this.evaluate(args);
      case "continue":
        return this.continue();
      case "next":
        return this.step("over", args);
      case "stepIn":
        return this.step("into", args);
      case "stepOut":
        return this.step("out", args);
      case "stepBack":
        return this.stepBack(args);
      case "reverseContinue":
        return this.reverseContinue();
      case "pause":
        this.onControl(await this.api.pause(this.run));
        return undefined;
      case "terminate":
        await this.api.cancel(this.run);
        return undefined;
      case "disconnect":
        return this.disconnect(args);
      case "fsm/runControl":
        return this.api.control(this.run);
      case "fsm/history":
        return this.api.history(this.run, {
          ...(typeof args.since === "string" ? { since: args.since } : {}),
          ...(typeof args.limit === "number" ? { limit: args.limit } : {}),
          ...(typeof args.instance === "string" ? { instance: args.instance } : {}),
        });
      case "fsm/cursor":
        return this.setCursor((args.stamp as string | null | undefined) ?? undefined, "goto");
      case "fsm/force":
        return {
          committed: await this.api.force(this.run, {
            event: String(args.event),
            instance: this.instanceArg(args),
            ...(args.facts ? { facts: args.facts as Record<string, unknown> } : {}),
          }),
        };
      default:
        throw new DapError(`unknown request ${command}`);
    }
  }

  /** What runs once a request's response went out. */
  private async afterResponse(command: string, _args: Record<string, unknown>) {
    if (command === "launch" || command === "attach") this.event("initialized");
    if (
      (command === "configurationDone" || command === "launch" || command === "attach") &&
      this.target
    )
      await this.begin();
  }

  private async open(mode: "launch" | "attach", args: Record<string, unknown>) {
    if (this.target) throw new DapError("this session already debugs a run");
    this.target =
      mode === "launch" ? await this.connector.launch(args) : await this.connector.attach(args);
    this.mode = mode;
    this.launchArgs = args;
    return undefined;
  }

  /** Once launched and configured: stop on entry or let the run go, and follow it. */
  private async begin() {
    if (this.started || !this.configured || !this.target) return;
    this.started = true;
    const control = await this.api.control(this.run).catch(() => undefined);
    if (control) {
      await this.threadList();
      const stopOnEntry = this.mode === "attach" || this.launchArgs.stopOnEntry !== false;
      if (stopOnEntry || control.status !== "paused") this.onControl(control, true);
      else {
        this.resumed = true;
        this.onControl(await this.api.continue(this.run));
      }
    }
    void this.follow();
  }

  /** Reads the run's events until it ends: stops, threads, the end. */
  private async follow() {
    try {
      for await (const event of this.api.watch(this.run, { signal: this.watchAbort.signal })) {
        if (event.type === "control") this.onControl(event.state);
        else if (event.type === "instance.started") {
          this.event("thread", { reason: "started", threadId: this.threadOf(event.instance) });
        } else if (event.type === "instance.ended") {
          this.event("thread", { reason: "exited", threadId: this.threadOf(event.instance) });
        }
      }
    } catch {
      // The connection went away: the run's end is read below, if it can be.
    }
    if (this.watchAbort.signal.aborted || this.ended) return;
    const info: RunInfo | undefined = await this.api.run(this.run).catch(() => undefined);
    if (info?.live) return;
    this.event("exited", { exitCode: info?.status === "completed" ? 0 : 1 });
    this.event("terminated");
  }

  /** Run control changed: tells the IDE the run stopped or runs again. */
  private onControl(state: RunControlState, initial = false) {
    if (this.cursor !== undefined) return;
    const stop = state.stopped ? json(state.stopped) : undefined;
    if (state.status === "paused" && state.stopped) {
      // A stop is new when Run control stopped again (its reason, place or time changed), or
      // when it stopped after running. A change of the held proposals alone is no new stop: a
      // proposal made while paused, reported after a step of ours was asked for, is not where
      // the step stopped. Two stops of one instance for one reason are told apart by their time.
      const same = stop === this.lastStop && (this.lastStatus === "paused" || this.resumed);
      if (same && !initial) return;
      this.lastStatus = state.status;
      this.lastStop = stop;
      this.resumed = false;
      this.forget();
      const instance = state.stopped.instance ?? state.held[0]?.instance ?? "root";
      const slot = state.stopped.breakpoint
        ? this.slots().find((s) => s.engine.id === state.stopped?.breakpoint)
        : undefined;
      const reason =
        state.stopped.reason === "breakpoint"
          ? (slot?.reason ?? "breakpoint")
          : state.stopped.reason;
      this.event("stopped", {
        reason,
        threadId: this.threadOf(instance),
        allThreadsStopped: true,
        ...(state.stopped.description ? { description: state.stopped.description } : {}),
        ...(slot ? { hitBreakpointIds: [slot.dap] } : {}),
      });
      return;
    }
    if (state.status !== "paused" && this.lastStatus === "paused" && !this.resumed) {
      this.event("continued", { threadId: this.threadOf("root"), allThreadsContinued: true });
    }
    this.lastStatus = state.status;
  }

  /** Drops what DAP says lives only while stopped at one place: frames and variables. */
  private forget() {
    this.frames = new Map();
    this.refs = new Map();
    this.refInstances = new Map();
  }

  private threadOf(instance: string): number {
    let id = this.threads.get(instance);
    if (id === undefined) {
      id = this.threads.size + 1;
      this.threads.set(instance, id);
      this.instancesOf.set(id, instance);
    }
    return id;
  }

  private instanceOfThread(threadId: unknown): string {
    const instance = this.instancesOf.get(Number(threadId));
    if (instance === undefined) throw new DapError(`no thread ${threadId}`);
    return instance;
  }

  private instanceArg(args: Record<string, unknown>): string | undefined {
    if (typeof args.instance === "string") return args.instance;
    if (args.threadId !== undefined) return this.instanceOfThread(args.threadId);
    return undefined;
  }

  /** The instances as the IDE sees them: at the cursor, or now. */
  private async instances(): Promise<InstanceSnapshot[]> {
    if (this.cursor !== undefined && this.cursorView) return this.cursorView.instances;
    return this.api.instances(this.run);
  }

  private async instance(name: string): Promise<InstanceSnapshot> {
    const found = (await this.instances()).find((i) => i.instance === name);
    if (!found) throw new DapError(`no instance ${name} here`);
    return found;
  }

  private async threadList() {
    const all = await this.instances();
    const running = all.filter((i) => i.status === "running");
    const shown = running.length ? running : all;
    return {
      threads: shown.map((i) => ({
        id: this.threadOf(i.instance),
        name: `${i.instance} (${i.process})`,
      })),
    };
  }

  private async sourceOf(snapshot: InstanceSnapshot) {
    let ref = this.sourceOfHash.get(snapshot.hash);
    if (ref === undefined) {
      const definition = await this.api.definition(snapshot.hash, { run: this.run });
      ref = this.nextId++;
      this.sources.set(ref, { hash: snapshot.hash, text: chartText(definition.chart) });
      this.sourceOfHash.set(snapshot.hash, ref);
      this.processOfHash.set(snapshot.hash, definition.name);
    }
    const source = this.sources.get(ref);
    return { ref, text: source?.text ?? "", name: `${snapshot.process}.fsm.json` };
  }

  private async stackTrace(args: Record<string, unknown>) {
    const instance = this.instanceOfThread(args.threadId);
    const snapshot = await this.instance(instance);
    const path = snapshot.machine.path;
    const source = await this.sourceOf(snapshot).catch(() => undefined);
    const lines = source ? stateLines(source.text, path) : [];
    const frames = path
      .map((state, depth) => {
        const id = this.nextId++;
        this.frames.set(id, { instance, depth });
        const visit = snapshot.visits[state];
        return {
          id,
          name: visit ? `${state} #${visit}` : state,
          line: lines[depth] ?? 0,
          column: 0,
          ...(source
            ? {
                source: {
                  name: source.name,
                  sourceReference: source.ref,
                  presentationHint: "deemphasize",
                },
              }
            : {}),
        };
      })
      .reverse();
    const start = Number(args.startFrame ?? 0);
    const levels = Number(args.levels ?? 0);
    return {
      stackFrames: levels > 0 ? frames.slice(start, start + levels) : frames.slice(start),
      totalFrames: frames.length,
    };
  }

  private frame(frameId: unknown): Frame {
    const frame = this.frames.get(Number(frameId));
    if (!frame) throw new DapError(`no frame ${frameId}`);
    return frame;
  }

  private reference(value: unknown, instance?: string): number {
    if (value === null || typeof value !== "object") return 0;
    const id = this.nextId++;
    this.refs.set(id, value);
    if (instance !== undefined) this.refInstances.set(id, instance);
    return id;
  }

  private async scopes(args: Record<string, unknown>) {
    const frame = this.frame(args.frameId);
    const snapshot = await this.instance(frame.instance);
    const state = snapshot.machine.path[frame.depth];
    const data = (snapshot.stateData ?? []).filter((r) => r.state === state);
    const scopes = [
      {
        name: "Variables",
        presentationHint: "locals",
        variablesReference: this.reference(snapshot.variables, frame.instance),
        namedVariables: Object.keys(snapshot.variables).length,
        expensive: false,
      },
    ];
    if (data.length)
      scopes.push({
        name: "State data",
        presentationHint: "data",
        variablesReference: this.reference(Object.fromEntries(data.map((r) => [r.key, r]))),
        namedVariables: data.length,
        expensive: false,
      });
    return { scopes };
  }

  private variables(args: Record<string, unknown>) {
    const ref = Number(args.variablesReference);
    const value = this.refs.get(ref);
    if (value === undefined) return { variables: [] };
    const entries: Array<[string, unknown]> = Array.isArray(value)
      ? value.map((v, i) => [String(i), v])
      : Object.entries(value as Record<string, unknown>);
    const start = Number(args.start ?? 0);
    const count = Number(args.count ?? 0);
    const page = count > 0 ? entries.slice(start, start + count) : entries.slice(start);
    return {
      variables: page.map(([name, v]) => ({
        name,
        value: display(v),
        variablesReference: this.reference(v),
        ...(this.refInstances.has(ref) ? { evaluateName: `variables.${name}` } : {}),
      })),
    };
  }

  private source(args: Record<string, unknown>) {
    const ref = Number(
      args.sourceReference ?? (args.source as { sourceReference?: number })?.sourceReference,
    );
    const source = this.sources.get(ref);
    if (!source) throw new DapError(`no source ${ref}`);
    return { content: source.text, mimeType: "application/json" };
  }

  /** A CEL-subset expression, evaluated by the engine in the frame's instance as a watch. */
  private async evaluate(args: Record<string, unknown>) {
    const expression = String(args.expression ?? "");
    const instance =
      args.frameId !== undefined ? this.frame(args.frameId).instance : ROOT_INSTANCE_NAME;
    const id = await this.debugSessionId();
    const view = await this.api.updateSession(id, { watches: [expression] });
    const value = view.watches[0]?.values.find((v) => v.instance === instance);
    if (!value) throw new DapError(`${instance} is not in the session's view`);
    if (value.error !== undefined) throw new DapError(value.error);
    return { result: display(value.value), variablesReference: this.reference(value.value) };
  }

  private slots(): BreakpointSlot[] {
    return [...this.functionBreakpoints, ...this.dataBreakpoints, ...this.checkBreakpoints];
  }

  /**
   * The slot of a breakpoint: the one of `previous` that is the same breakpoint (taken from it), so
   * it keeps its id and the engine keeps its hits (DAP resends the whole list on each edit), else
   * a new one.
   */
  private newSlot(engine: Breakpoint, reason: string, previous: BreakpointSlot[]): BreakpointSlot {
    const same = json(engine);
    const at = previous.findIndex(({ engine: { id: _, ...rest } }) => json(rest) === same);
    if (at >= 0) return previous.splice(at, 1)[0] as BreakpointSlot;
    const dap = this.nextBreakpoint++;
    return { dap, engine: { ...engine, id: `dap-${this.tag}-${dap}` }, reason };
  }

  /** Sets this session's breakpoints in Run control, keeping the other debuggers'. */
  private async applyBreakpoints(): Promise<void> {
    const ours = (b: BreakpointState) => b.id.startsWith(`dap-${this.tag}-`);
    const current = (await this.api.control(this.run)).breakpoints;
    const others = current.filter((b) => !ours(b)).map(({ hits: _, error: __, ...b }) => b);
    await this.api.setBreakpoints(this.run, [...others, ...this.slots().map((s) => s.engine)]);
  }

  private readSpec(spec: Record<string, unknown>): {
    condition?: string;
    hitCondition?: string;
    problem?: string;
  } {
    const condition =
      typeof spec.condition === "string" && spec.condition.trim() ? spec.condition : undefined;
    const hitCondition =
      typeof spec.hitCondition === "string" && spec.hitCondition.trim()
        ? spec.hitCondition
        : undefined;
    const problem = conditionProblem(condition, hitCondition);
    return { condition, hitCondition, ...(problem ? { problem } : {}) };
  }

  private async setFunctionBreakpoints(args: Record<string, unknown>) {
    const specs = (args.breakpoints as Array<Record<string, unknown>>) ?? [];
    const answers: Array<Record<string, unknown>> = [];
    const slots: BreakpointSlot[] = [];
    const previous = [...this.functionBreakpoints];
    for (const spec of specs) {
      const parsed = parseFunctionBreakpoint(String(spec.name ?? ""));
      const { condition, hitCondition, problem } = this.readSpec(spec);
      if (isUnreadable(parsed) || problem) {
        answers.push({
          verified: false,
          message: isUnreadable(parsed) ? parsed.message : problem,
        });
        continue;
      }
      const slot = this.newSlot(
        {
          ...parsed,
          ...(condition ? { condition } : {}),
          ...(hitCondition ? { hitCondition } : {}),
        },
        parsed.kind === "check" ? "exception" : "function breakpoint",
        previous,
      );
      slots.push(slot);
      answers.push({ id: slot.dap, verified: true });
    }
    this.functionBreakpoints = slots;
    await this.applyBreakpoints();
    return { breakpoints: answers };
  }

  private async setExceptionBreakpoints(args: Record<string, unknown>) {
    const filters = (args.filters as string[]) ?? [];
    const options = (args.filterOptions as Array<Record<string, unknown>>) ?? [];
    const wanted: Array<Record<string, unknown>> = [
      ...filters.map((filterId) => ({ filterId })),
      ...options,
    ].filter((o) => o.filterId === CHECK_FILTER);
    const answers: Array<Record<string, unknown>> = [];
    const slots: BreakpointSlot[] = [];
    const previous = [...this.checkBreakpoints];
    for (const option of wanted) {
      const { condition, problem } = this.readSpec(option);
      if (problem) {
        answers.push({ verified: false, message: problem });
        continue;
      }
      const slot = this.newSlot(
        { kind: "check", ...(condition ? { condition } : {}) },
        "exception",
        previous,
      );
      slots.push(slot);
      answers.push({ id: slot.dap, verified: true });
    }
    this.checkBreakpoints = slots;
    if (this.target) await this.applyBreakpoints();
    return { breakpoints: answers };
  }

  /** A variable of an instance's Variables, or a name in a frame: a `data` key of its process. */
  private async dataBreakpointInfo(args: Record<string, unknown>) {
    const name = String(args.name ?? "");
    let instance: string | undefined;
    if (args.variablesReference !== undefined) {
      instance = this.refInstances.get(Number(args.variablesReference));
      if (instance === undefined)
        return { dataId: null, description: "only an instance's own variables can be watched" };
    } else if (args.frameId !== undefined) instance = this.frame(args.frameId).instance;
    else instance = ROOT_INSTANCE_NAME;
    const key = name.replace(/^variables\./, "");
    if (!key) return { dataId: null, description: "no variable named" };
    const snapshot = await this.instance(instance);
    const process = this.processOfHash.get(snapshot.hash) ?? snapshot.process;
    return {
      dataId: json({ process, key }),
      description: `${key} changes (in ${process})`,
      accessTypes: ["write"],
      canPersist: true,
    };
  }

  private async setDataBreakpoints(args: Record<string, unknown>) {
    const specs = (args.breakpoints as Array<Record<string, unknown>>) ?? [];
    const answers: Array<Record<string, unknown>> = [];
    const slots: BreakpointSlot[] = [];
    const previous = [...this.dataBreakpoints];
    for (const spec of specs) {
      let id: { process?: string; key?: string } = {};
      try {
        id = JSON.parse(String(spec.dataId));
      } catch {
        // Not one of ours: unverified below.
      }
      const { condition, hitCondition, problem } = this.readSpec(spec);
      if (typeof id.key !== "string" || problem) {
        answers.push({ verified: false, message: problem ?? `unknown data id ${spec.dataId}` });
        continue;
      }
      const slot = this.newSlot(
        {
          kind: "data",
          key: id.key,
          ...(id.process ? { process: id.process } : {}),
          ...(condition ? { condition } : {}),
          ...(hitCondition ? { hitCondition } : {}),
        },
        "data breakpoint",
        previous,
      );
      slots.push(slot);
      answers.push({ id: slot.dap, verified: true });
    }
    this.dataBreakpoints = slots;
    await this.applyBreakpoints();
    return { breakpoints: answers };
  }

  private async continue() {
    if (this.cursor !== undefined) {
      // Behind the live edge, continue goes back to it, firing nothing.
      await this.setCursor(undefined, "step");
      return { allThreadsContinued: false };
    }
    this.resumed = true;
    this.onControl(await this.api.continue(this.run));
    return { allThreadsContinued: true };
  }

  private async step(kind: StepKind, args: Record<string, unknown>) {
    const instance = this.instanceOfThread(args.threadId);
    if (this.cursor !== undefined) {
      const snapshot = await this.instance(instance);
      const to = await cursorForward(this.reader(), this.cursor, {
        kind,
        instance,
        path: snapshot.machine.path,
      });
      await this.setCursor(to, "step");
      return undefined;
    }
    const control = await this.api.control(this.run);
    const held = control.held.some((p) => p.instance === instance);
    this.resumed = true;
    this.onControl(
      await this.api.step(this.run, {
        kind,
        ...(held ? { instance } : {}),
        ...(args.singleThread === true ? { focus: true } : {}),
      }),
    );
    return undefined;
  }

  private reader() {
    return (query: { since?: string; limit: number }) => this.api.history(this.run, query);
  }

  private async debugSessionId(): Promise<string> {
    if (this.debugSession === undefined) this.debugSession = (await this.api.attach(this.run)).id;
    return this.debugSession;
  }

  /**
   * Moves the cursor (undefined: back to the live edge) and tells the IDE where it stopped.
   * Resolves the stamp it moved to.
   */
  private async setCursor(stamp: string | undefined, reason: string, hit?: number) {
    const id = await this.debugSessionId();
    const view = await this.api.updateSession(id, { cursor: stamp ?? null });
    this.cursor = stamp;
    this.cursorView = stamp === undefined ? undefined : view;
    this.forget();
    let instance = ROOT_INSTANCE_NAME;
    if (stamp !== undefined) {
      const entry = await this.entryAt(stamp);
      if (entry && "instance" in entry && typeof entry.instance === "string")
        instance = entry.instance;
    } else {
      const control = await this.api.control(this.run).catch(() => undefined);
      instance = control?.stopped?.instance ?? control?.held[0]?.instance ?? ROOT_INSTANCE_NAME;
      if (control) {
        this.lastStatus = control.status;
        this.lastStop = control.stopped ? json(control.stopped) : undefined;
      }
    }
    this.event("stopped", {
      reason,
      threadId: this.threadOf(instance),
      allThreadsStopped: true,
      description: stamp === undefined ? "at the live edge" : `at ${stamp}`,
      ...(hit !== undefined ? { hitBreakpointIds: [hit] } : {}),
    });
    return { stamp: stamp ?? null };
  }

  private async entryAt(stamp: string): Promise<HistoryEntry | undefined> {
    const steps = await this.stepsBefore(undefined);
    return steps.find((e) => e.stamp === stamp);
  }

  /** Every step entry of the run before `cursor` (all of them when absent). */
  private async stepsBefore(cursor: string | undefined) {
    const read = this.reader();
    const steps: Array<HistoryEntry & { type: "step" }> = [];
    let since: string | undefined;
    for (;;) {
      const page = await read({ ...(since !== undefined ? { since } : {}), limit: 500 });
      for (const entry of page.entries) {
        if (cursor !== undefined && entry.stamp >= cursor) return steps;
        if (entry.type === "step") steps.push(entry as HistoryEntry & { type: "step" });
      }
      if (!page.next) return steps;
      since = page.next;
    }
  }

  private async stepBack(args: Record<string, unknown>) {
    const instance = this.instanceOfThread(args.threadId);
    const snapshot = await this.instance(instance);
    const to = await cursorBack(this.reader(), this.cursor, {
      kind: "into",
      instance,
      path: snapshot.machine.path,
    });
    if (to === undefined) throw new DapError("at the run's first step");
    await this.setCursor(to, "step");
    return undefined;
  }

  /** Back to the last step before the cursor that a state or event breakpoint matches. */
  private async reverseContinue() {
    const steps = await this.stepsBefore(this.cursor);
    // At the live edge the run stands after its last step: going back starts before it.
    if (this.cursor === undefined) steps.pop();
    for (let i = steps.length - 1; i >= 0; i--) {
      const step = steps[i];
      if (!step) continue;
      const entered = Object.keys(step.visits ?? {});
      const slot = this.functionBreakpoints.find((s) => {
        const b = s.engine;
        if (b.enabled === false) return false;
        if (b.kind === "state") return b.state !== undefined && entered.includes(b.state);
        if (b.kind === "event") return b.event === step.event;
        return false;
      });
      if (slot) {
        await this.setCursor(step.stamp, "function breakpoint", slot.dap);
        return undefined;
      }
    }
    const first = steps[0];
    if (!first) throw new DapError("at the run's first step");
    await this.setCursor(first.stamp, "step");
    return undefined;
  }

  private async disconnect(args: Record<string, unknown>) {
    if (this.ended) return undefined;
    this.ended = true;
    this.watchAbort.abort();
    const target = this.target;
    if (!target) return undefined;
    const { api, run } = target;
    try {
      if (this.debugSession !== undefined) await api.detach(this.debugSession).catch(() => {});
      const live = (await api.run(run).catch(() => undefined))?.live === true;
      if (live) {
        const terminate = (args.terminateDebuggee as boolean | undefined) ?? this.mode === "launch";
        if (terminate) await api.terminate(run);
        else {
          this.functionBreakpoints = [];
          this.dataBreakpoints = [];
          this.checkBreakpoints = [];
          await this.applyBreakpoints().catch(() => {});
          const control = await api.control(run).catch(() => undefined);
          if (control?.status === "paused" && args.suspendDebuggee !== true)
            await api.continue(run).catch(() => {});
        }
      }
    } finally {
      await target.close();
    }
    return undefined;
  }
}

const ROOT_INSTANCE_NAME = "root";

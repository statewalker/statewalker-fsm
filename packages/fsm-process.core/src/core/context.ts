// The contract between the engine and process code: what a state handler or a trigger is given.
// Process code imports these types with `import type`, so it carries no engine code.
import type { ChartEvent, DataSpecs } from "../definitions/index.ts";

/** The state a handler runs in, as the chart declares it. */
export type StateInfo = {
  key: string;
  /** Keys from the process's root state down to this one. */
  path: string[];
  description?: string;
  outcome?: string;
  inputs?: DataSpecs;
  outputs?: DataSpecs;
  /** The events this state declares (its ancestors may declare more). */
  events: Record<string, ChartEvent>;
  isLeaf: boolean;
};

/** An event proposed by a trigger: its name, and the facts that support it. */
export type Proposal = { event: string; facts?: Record<string, unknown> };

/** A file of the instance's own data; paths are relative to the instance's data folder. */
export type StateFiles = {
  read(path: string): Promise<string | undefined>;
  write(path: string, content: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  remove(path: string): Promise<boolean>;
};

/** How a child instance ended. */
export type ChildEnd = {
  instance: string;
  process: string;
  status: "completed" | "failed";
  /** The event that ended it. */
  event: string;
};

/** A child instance, as the state that spawned it sees it. */
export type Child = {
  /** Its instance path: the parent's, a dot, and its number among the parent's children. */
  readonly instance: string;
  readonly process: string;
  /** Resolves when it ends (a failed child resolves too, and reaches the parent as `childFailed`). */
  readonly finished: Promise<ChildEnd>;
};

/** A file of the run's shared data and its version: the stamp of the write that made it. */
export type SharedFile = { content: string; version: string };

/**
 * The run's shared data: files every instance of the run reads and writes, changed only by
 * versioned writes. Paths are relative to the run's shared folder.
 */
export type SharedData = {
  read(path: string): Promise<SharedFile | undefined>;
  /**
   * Writes `content` if the file is still at `options.version` (absent: if it does not exist yet)
   * and returns its new version. The first write against a version wins; a later one rejects with
   * a `SharedWriteError` of code `stale`.
   */
  write(path: string, content: string, options?: { version?: string }): Promise<string>;
};

/**
 * What a state handler and a trigger are given for one visit of one state. It never exposes the
 * run or the engine.
 */
export type StateContext = {
  readonly state: StateInfo;
  /** The visit of this state: 1 on the first entry, counted per instance. */
  readonly visit: number;
  /** The instance's own files. */
  readonly files: StateFiles;
  /** The instance's variables; handlers change them in place. */
  readonly variables: Record<string, unknown>;
  /** The item this child instance works on; undefined in a root instance. */
  readonly item: unknown;
  /** The run's shared data. */
  readonly shared: SharedData;
  /** Aborted when the state exits. */
  readonly signal: AbortSignal;
  /** Proposes an event to the gate. Proposals of a visit that has ended are dropped. */
  propose(proposal: string | Proposal): void;
  /**
   * Spawns a child instance of a process this one declares (`spawns`), by name. `parameters` are
   * checked against the child's manifest; they and `item` become its initial variables. A spawn
   * past a limit, of an undeclared process or with bad parameters is a failed step check: the
   * visit fails and the call rejects. A visit that runs again (a resumed run) gets back the
   * children its earlier calls spawned, call by call, instead of new ones.
   */
  spawn(process: string, parameters?: Record<string, unknown>, item?: unknown): Promise<Child>;
  log(message: string, data?: Record<string, unknown>): void;
  /** The time, from the engine's clock. */
  now(): number;
};

/** The context a trigger gets: the state context. */
export type TriggerContext = StateContext;

/** A cleanup a state handler returns: it runs when the state exits. */
export type Cleanup = () => void | Promise<void>;

/**
 * A state handler: starts when its state is entered, stops when it exits (its signal aborts and
 * its returned cleanup runs).
 */
export type StateHandler = (
  ctx: StateContext,
  // biome-ignore lint/suspicious/noConfusingVoidType: a handler may return nothing or a cleanup
) => void | Cleanup | Promise<void | Cleanup>;

/**
 * A trigger: decides which event leaves its leaf. Either a generator yielding proposals, or a
 * function calling `ctx.propose` (or returning a proposal).
 */
export type Trigger = (ctx: TriggerContext) =>
  | AsyncIterable<string | Proposal>
  | Iterable<string | Proposal>
  | void
  | string
  | Proposal
  // biome-ignore lint/suspicious/noConfusingVoidType: a trigger may return nothing
  | Promise<void | string | Proposal>;

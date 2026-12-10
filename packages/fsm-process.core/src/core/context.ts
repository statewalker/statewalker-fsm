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
  /** Aborted when the state exits. */
  readonly signal: AbortSignal;
  /** Proposes an event to the gate. Proposals of a visit that has ended are dropped. */
  propose(proposal: string | Proposal): void;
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

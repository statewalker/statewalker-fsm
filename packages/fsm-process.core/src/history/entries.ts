// History entries: one ordered list per run, each entry stamped. Stored one JSON object per line.
import type { Actor, AnswerWrite, DisplayBlock, InputRequest } from "../core/index.ts";

type Base = {
  /** Unique and ordered across the run: see stamps.ts. */
  stamp: string;
  /** The instance path: `root` for the run's root instance. */
  instance: string;
};

/** An instance started. */
export type StartEntry = Base & {
  type: "start";
  process: string;
  hash: string;
  variables: Record<string, unknown>;
  actor: Actor;
  /** A child instance's parent: the instance and the visit of the state that spawned it. */
  parent?: { instance: string; state: string; visit: number };
  /** A child instance's item. */
  item?: unknown;
};

/** A committed event: the active path before and after it. */
export type StepEntry = Base & {
  type: "step";
  /** Numbered from the start of the run. */
  step: number;
  event: string;
  /** The states the step entered, with the number of each one's new visit. */
  visits: Record<string, number>;
  facts?: Record<string, unknown>;
  /**
   * `start`: step 0, entering the first states; `trigger`: proposed by a trigger; `check`: a
   * failed step check; `forced`: by an actor.
   */
  source: "start" | "trigger" | "check" | "forced";
  from: string[];
  to: string[];
  actor?: Actor;
  /** The instance's variables changed since its previous entry. */
  variables?: VariableChanges;
};

/**
 * A file of the instance's own data, or of the run's shared data (`shared`), written (its text) or
 * removed (`null`). A shared file's version is the stamp of the entry that wrote it.
 */
export type WriteEntry = Base & {
  type: "write";
  /** Relative to the instance's data folder, or to the run's shared folder. */
  path: string;
  shared?: true;
  content: string | null;
  /** The instance's variables changed since its previous entry. */
  variables?: VariableChanges;
};

/** Variables set (their new values) and removed since an instance's previous entry. */
export type VariableChanges = { set?: Record<string, unknown>; unset?: string[] };

/** An instance ended. */
export type EndEntry = Base & {
  type: "end";
  status: "completed" | "failed";
  /** The event that ended it. */
  event: string;
};

/** A view of a visit's state data shown, or changed (its blocks, the actions it offers). */
export type ShowEntry = Base & {
  type: "show";
  state: string;
  visit: number;
  key: string;
  blocks: DisplayBlock[];
  actions?: Record<string, { label: string }>;
};

/** An input request opened: its envelope as it opened. */
export type RequestEntry = Base & {
  type: "request";
  state: string;
  visit: number;
  request: InputRequest;
};

/** An input request answered or declined: the accepted answer write, by its actor. */
export type AnswerEntry = Base & {
  type: "answer";
  state: string;
  visit: number;
  /** The request's id. */
  id: string;
  answer: AnswerWrite;
  actor: Actor;
  /** Milliseconds since the epoch, from the engine's clock. */
  at: number;
};

/** An action offered on a view ran, by its actor. */
export type ActionEntry = Base & {
  type: "action";
  state: string;
  visit: number;
  /** The view's key. */
  key: string;
  name: string;
  input: Record<string, unknown>;
  actor: Actor;
  at: number;
};

export type HistoryEntry =
  | StartEntry
  | StepEntry
  | WriteEntry
  | EndEntry
  | ShowEntry
  | RequestEntry
  | AnswerEntry
  | ActionEntry;

/** An entry before it is stamped. */
export type UnstampedEntry = HistoryEntry extends infer E
  ? E extends HistoryEntry
    ? Omit<E, "stamp">
    : never
  : never;

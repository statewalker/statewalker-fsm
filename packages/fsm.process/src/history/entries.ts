// History entries: one ordered list per run, each entry stamped. Stored one JSON object per line.
import type {
  Actor,
  AgentCallRecord,
  AgentScript,
  AnswerWrite,
  CleanupRecord,
  DisplayBlock,
  FormDraft,
  InputRequest,
  InstanceSnapshot,
  OutputsBaseline,
  SpawnInputs,
  TransitionRecord,
  TriggerRecord,
} from "../core/index.ts";

type Base = {
  /** Unique and ordered across the run: see core/stamps.ts. */
  stamp: string;
  /** The instance path: `root` for the run's root instance. */
  instance: string;
  /**
   * The instance's trigger records (core/trigger-records.ts), all of them, when they changed
   * since its previous entry (an empty list once none is left). Never on `start` and `end`
   * entries. Timers are not stored: they are recomputed from these.
   */
  triggers?: TriggerRecord[];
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
  /** A child's: its spawning state's declared inputs at spawn time (its agents' context). */
  spawnInputs?: SpawnInputs;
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
   * failed step check; `forced`: by an actor; `timer`: a timer fired (facts: `timer`, `fireAt`,
   * `firedAt`).
   */
  source: "start" | "trigger" | "check" | "forced" | "timer" | "moved";
  from: string[];
  to: string[];
  actor?: Actor;
  /** The instance's variables changed since its previous entry. */
  variables?: VariableChanges;
};

/**
 * A file of the instance's own data, or of the run's shared data (`shared`), written (its text) or
 * removed (`null`). A shared file's version is the stamp of the entry that wrote it. From run
 * layout 3, a large file's text is referred to: `ref` (its SHA-256) and `size` in place of
 * `content`, the bytes in the run's object (write-refs.ts reads and writes both forms).
 */
export type WriteEntry = Base & {
  type: "write";
  /** Relative to the instance's data folder, or to the run's shared folder. */
  path: string;
  shared?: true;
  /** The instance's variables changed since its previous entry. */
  variables?: VariableChanges;
} & (
    | { content: string | null }
    // `content` absent (typed, so a reader testing `content === null` for a removal still reads).
    | { ref: string; size: number; content?: undefined }
  );

/** Variables set (their new values) and removed since an instance's previous entry. */
export type VariableChanges = { set?: Record<string, unknown>; unset?: string[] };

/** An instance ended. */
export type EndEntry = Base & {
  type: "end";
  status: "completed" | "failed" | "cancelled" | "terminated";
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
  /** Who answered: an actor, or `deadline` for the default its deadline gave. */
  actor: Actor | "deadline";
  /** Who answered as `actor`: a debugger with `run.change` (answering as someone else). */
  by?: Actor;
  /** Milliseconds since the epoch, from the engine's clock. */
  at: number;
  /** A files answer: who uploaded each file, by its run URI. */
  uploadedBy?: Record<string, Actor>;
};

/**
 * An open request's draft kept (statewalker-root#694): what `actor` filled in so far, as the
 * form records hold it (core/forms.ts). It replaces the request's draft until it is answered.
 */
export type DraftEntry = Base & {
  type: "draft";
  state: string;
  visit: number;
  /** The request's id. */
  id: string;
  draft: FormDraft;
  actor: Actor;
  /** Milliseconds since the epoch, from the engine's clock. */
  at: number;
};

/** An input request closed unanswered: expired at its deadline, or withdrawn (a cancel). */
export type CloseEntry = Base & {
  type: "close";
  state: string;
  visit: number;
  /** The request's id. */
  id: string;
  status: "expired" | "withdrawn";
};

/**
 * The instance received a cancel: from `actor`, or from the engine (no actor: its spawning state
 * exited). `handled`: its chart took the `cancel` event; otherwise it stops and ends `cancelled`.
 */
export type CancelEntry = Base & {
  type: "cancel";
  actor?: Actor;
  at: number;
  handled: boolean;
  /** The end of the run's grace period (on the root instance). */
  graceUntil?: number;
};

/** The run was terminated (on the root instance): every instance ends at once, without exits. */
export type TerminateEntry = Base & {
  type: "terminate";
  actor?: Actor;
  reason: "requested" | "grace";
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

/**
 * An agent call of an agent state's visit: its prompt, summarised events, the outputs kept, usage,
 * the adapter and model that ran, or why it failed. Replay never calls the agent again.
 */
export type AgentEntry = Base &
  AgentCallRecord & {
    type: "agent";
    state: string;
    visit: number;
    /** The instance's variables changed since its previous entry (the outputs kept). */
    variables?: VariableChanges;
  };

/**
 * A leaf visit's outputs baseline (core's outputs.ts), logged before its handlers run: a resumed
 * visit checks its outputs against it. Built and folded by outputs.ts.
 */
export type OutputsEntry = Base & OutputsBaseline & { type: "outputs" };

/**
 * A visit recorded a cleanup (`ctx.onExit`), changed it, or ran it (`done`): the record, whole
 * (core's exit-records.ts). Folded into the snapshot's `cleanups` by its state, visit and key.
 */
export type CleanupEntry = Base & { type: "cleanup"; record: CleanupRecord };

/**
 * A transition with exits began, or one of its exits is done (core's exit-records.ts): the record,
 * whole. The snapshot holds it as `transition` and its active path is the path between the exits,
 * until the step (or the end) that finishes it. A cancel the chart does not handle and a terminate
 * are unwindings of the same shape (`end`).
 */
export type TransitionEntry = Base & {
  type: "transition";
  transition: TransitionRecord;
  /** The instance's variables changed since its previous entry (an exit handler's). */
  variables?: VariableChanges;
};

/**
 * A debugger edited the instance's data (`run.change`): the variables it changed, and the files
 * it wrote or removed (each one also a `write` entry, just before this one).
 */
export type EditEntry = Base & {
  type: "edit";
  actor: Actor;
  at: number;
  /** The instance's variables changed since its previous entry. */
  variables?: VariableChanges;
  files?: string[];
};

/**
 * The instance moved to another definition of its process (statewalker-root#663): one entry per
 * migrated instance, the entries of one migration stamped one after another (`act`); a restore at
 * a stamp inside an act (its `close` and `write` entries included) reads the run at its end, so a
 * run is never half migrated. It holds the
 * instance after the migration, whole: the fold replaces the snapshot, and replay never runs a
 * migration again. Its data file changes are `write` entries, and its withdrawn requests `close`
 * entries, just before the act; a run commit follows it. Its trigger records are in `snapshot`.
 */
export type MigrateEntry = Base & {
  type: "migrate";
  /**
   * The migration it belongs to: the stamps of its first entry (a `close` or `write` it made, or
   * its first `migrate` entry) and of its last `migrate` entry.
   */
  act: { first: string; last: string };
  from: { process: string; hash: string; version: number };
  to: { process: string; hash: string; version: number };
  /** The ids of the migration steps that ran for this instance (`<from>-<to>`), in order. */
  scripts: string[];
  /** State renames, old key to new; an automatic remap gives the new path below the root. */
  remap: Record<string, string>;
  /** The agent-written script applied, approved by `actor` (a person). */
  script?: AgentScript;
  /** Who migrated the run. */
  actor: Actor;
  /** Milliseconds since the epoch, from the engine's clock. */
  at: number;
  /** The instance after the migration (as its `snapshot.json` would hold it, without `stamp`). */
  snapshot: InstanceSnapshot;
};

export type HistoryEntry =
  | StartEntry
  | StepEntry
  | WriteEntry
  | EndEntry
  | ShowEntry
  | RequestEntry
  | AnswerEntry
  | ActionEntry
  | CloseEntry
  | DraftEntry
  | CancelEntry
  | TerminateEntry
  | AgentEntry
  | OutputsEntry
  | CleanupEntry
  | TransitionEntry
  | EditEntry
  | MigrateEntry;

/** An entry before it is stamped. */
export type UnstampedEntry = HistoryEntry extends infer E
  ? E extends HistoryEntry
    ? Omit<E, "stamp">
    : never
  : never;

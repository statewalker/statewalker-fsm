// The contract between the engine and process code: what a state handler or a trigger is given.
// Process code imports these types with `import type`, so it carries no engine code.
import type {
  Addressee,
  AnswerSchema,
  ChartEvent,
  ChoiceOption,
  DataSpecs,
  FileLimits,
  OnExpiry,
  RequestKind,
} from "../definitions/index.ts";
import type { Actor } from "./ports.ts";
import type { FileReference } from "./run-uri.ts";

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
  status: "completed" | "failed" | "cancelled" | "terminated";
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
  /**
   * Why this state's previous visit was left, when it was left with a reason (a proposal's
   * `facts.reason`, or a failed check's message): what a retry should fix.
   */
  readonly previousReason?: string;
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
  /**
   * Shows content under `key` while the visit lasts (shown again under the same key, it replaces
   * the content). Subscribers see it as a surface; it is removed when the state exits.
   */
  show(key: string, content: ShowContent): void;
  /**
   * Asks the input request the state declares as `asks[id]` in the chart, and resolves with its
   * answer: the first accepted answer write, accepted or declined. A visit that runs again (a
   * resumed run) gets back the request it asked, answered or still open. Asking an id the state
   * does not declare fails the visit.
   */
  ask(id: string, overrides?: AskOverrides): Promise<Answer>;
  /**
   * Offers an action on the view `options.on` (default `actions`, created empty when absent) and
   * resolves with its first run; later runs are refused.
   */
  action(name: string, options?: { label?: string; on?: string }): Promise<ActionRunRecord>;
  log(message: string, data?: Record<string, unknown>): void;
  /** The time, from the engine's clock. */
  now(): number;
};

/**
 * A block of content a state shows: Markdown; progress (a value from 0 to 1, absent when not
 * known); a file of the run, named by a path in the instance's own files or a run URI, whose
 * reference (`file`) the engine fills in when it publishes the block; a citation, linking to an
 * http(s) URL or a run URI.
 */
export type DisplayBlock =
  | { kind: "markdown"; text: string }
  | { kind: "progress"; value?: number; label?: string }
  | { kind: "file"; path?: string; uri?: string; label?: string; file?: FileReference }
  | { kind: "citation"; title: string; quote?: string; url?: string };

/** What `ctx.show` takes: Markdown text, a block, or blocks. */
export type ShowContent = string | DisplayBlock | DisplayBlock[];

/** An answer write: accept with a value, or decline with a reason. The first accepted one wins. */
export type AnswerWrite =
  | { action: "accept"; value: Record<string, unknown> }
  | { action: "decline"; reason: string };

export type RequestStatus = "open" | "answered" | "declined" | "expired" | "withdrawn";

/** The input request envelope: what a state asks, and once answered, the answer. */
export type InputRequest = {
  id: string;
  kind: RequestKind;
  message: string;
  schema: AnswerSchema;
  default?: Record<string, unknown>;
  /** A choice's options. */
  options?: ChoiceOption[];
  /** A choice that also takes free text. */
  other?: boolean;
  display?: DisplayBlock[];
  addressee?: Addressee;
  /** When it stops waiting (milliseconds since the epoch), and what happens then. */
  deadline?: number;
  onExpiry?: OnExpiry;
  /** A files request's limits: the declared ones under the host's ceilings. */
  files?: FileLimits;
  /** An edit-document's document: a file of the instance's own data. */
  document?: { path: string };
  status: RequestStatus;
  /** The accepted answer write: its value, or a decline's reason. */
  answer?: AnswerWrite;
  /** The actor who answered, or `deadline` for a default its deadline gave. */
  answeredBy?: Actor | "deadline";
  /** Milliseconds since the epoch, from the engine's clock. */
  answeredAt?: number;
  /** A files answer's uploaders: who uploaded each file, by its run URI. */
  uploadedBy?: Record<string, Actor>;
};

/** An answer, as the state that asked gets it. */
export type Answer = AnswerWrite & {
  answeredBy: Actor | "deadline";
  answeredAt: number;
  /** A files answer: who uploaded each file, by its run URI. */
  uploadedBy?: Record<string, Actor>;
};

/** A run of a state's action. */
export type ActionRunRecord = { input: Record<string, unknown>; actor: Actor; at: number };

/** A visit's state data: one record per key (a view's key, a request's id). */
export type StateDataRecord =
  | {
      type: "view";
      state: string;
      visit: number;
      key: string;
      blocks: DisplayBlock[];
      /** The actions offered on this view, by name; `run` once one ran. */
      actions?: Record<string, { label: string; run?: ActionRunRecord }>;
    }
  | { type: "request"; state: string; visit: number; key: string; request: InputRequest };

/** What `ctx.ask` may change of a declared request when it asks. */
export type AskOverrides = {
  message?: string;
  default?: Record<string, unknown>;
  display?: ShowContent;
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

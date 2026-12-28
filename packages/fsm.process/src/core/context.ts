// The contract between the engine and process code: what a state handler or a trigger is given.
// Process code imports these types with `import type`, so it carries no engine code.
import type {
  AnswerSchema,
  ChartEvent,
  ChoiceOption,
  DataSpecs,
  FileLimits,
  OnExpiry,
  RequestAddressee,
  RequestKind,
} from "../definitions/index.ts";
import type { WorkflowStep } from "../workflows/index.ts";
import type { FormDraft } from "./forms.ts";
import type { JobRequest } from "./job-records.ts";
import type { JobView } from "./jobs.ts";
import type { Actor } from "./ports.ts";
import type { FileReference } from "./run-uri.ts";
import type { SpawnRequest } from "./spawn-jobs.ts";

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

/** An event proposed by a trigger: its name, its facts, and the variables it assigns. */
export type { Proposal } from "../definitions/index.ts";

/** A file of the instance's own data; paths are relative to the instance's data folder. */
export type StateFiles = {
  read(path: string): Promise<string | undefined>;
  write(path: string, content: string): Promise<void>;
  exists(path: string): Promise<boolean>;
  remove(path: string): Promise<boolean>;
  /** Removes a folder and everything in it, file by file; nothing when there is no such folder. */
  removeFolder(path: string): Promise<void>;
};

/** How a child instance ended: the outcome of the job that spawned it. */
export type ChildEnd = {
  instance: string;
  process: string;
  status: "completed" | "failed" | "cancelled" | "terminated";
  /** The event that ended it. */
  event: string;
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
 * What a state handler is given for one visit of one state. It never exposes the run or the
 * engine. (Triggers are given only a view of the data they declare: definitions/trigger-api.ts.)
 */
export type StateContext = {
  readonly state: StateInfo;
  /** The visit of this state: 1 on the first entry, counted per instance. */
  readonly visit: number;
  /**
   * How this state's previous visit ended, when it was left with a reason (a proposal's
   * `facts.reason`, or a failed check's message). It may be about the visit's own work or about
   * its inputs (a later state sent a person's answer back): not always something to fix.
   */
  readonly previousReason?: string;
  /**
   * On a state's first visit, the reason the step that entered it gave (its `facts.reason`, or a
   * failed check's message): why the process came here (#342). A later visit gets
   * `previousReason` instead.
   */
  readonly enteredReason?: string;
  /** The instance's own files. */
  readonly files: StateFiles;
  /** The instance's variables; handlers change them in place. */
  readonly variables: Record<string, unknown>;
  /** The item this child instance works on; undefined in a root instance. */
  readonly item: unknown;
  /** The run's shared data. */
  readonly shared: SharedData;
  /**
   * Spawns a child instance of a process this one declares (`spawns`), as a recorded job under
   * `key` (statewalker-root#696): the child is created once per key and request, however often
   * the handler runs; its parameters are checked against the child's manifest, and they and its
   * `item` become its initial variables. Returns the job at once: pending until the child ends,
   * then done with its end ({@link ChildEnd}); a trigger observes it as `job:<key>` or the child
   * as `child:<instance>`. A spawn past a limit, of an undeclared process or with bad parameters
   * is a failed step check: the visit fails and the call throws.
   */
  spawn(key: string, request: SpawnRequest): JobView;
  /**
   * Shows content under `key` while the visit lasts (shown again under the same key, it replaces
   * the content). Subscribers see it as a surface; it is removed when the state exits.
   */
  show(key: string, content: ShowContent): void;
  /**
   * Opens the form the state declares as `asks[id]` in the chart, or returns the one this visit
   * opened before, as it is now (open, answered, declined, expired or withdrawn). It never waits
   * for a person: a trigger observes the answer (`form:<id>`) and binds it (`Proposal.assign`).
   * Overrides apply when it opens. Opening an id the state does not declare fails the visit.
   */
  form(id: string, overrides?: AskOverrides): InputRequest;
  /**
   * Offers an action on the view `options.on` (default `actions`, created empty when absent) and
   * returns it as it is now: with its `run` once a person ran it (only the first run is taken).
   * A trigger observes the run (`form:<view>`).
   */
  action(name: string, options?: { label?: string; on?: string }): ActionState;
  /**
   * Requests a recorded job (statewalker-root#696): an effect the host's executor for its `kind`
   * runs once per key and input, whatever how often the handler runs. Returns at once what is
   * recorded: pending, or its outcome. A trigger observes it as `job:<key>`. A new input under
   * the same key supersedes the job; the exit of the visit cancels it while it is pending.
   */
  job(key: string, request: JobRequest): JobView;
  /**
   * Cloudflare Workflows' step API (statewalker/statewalker-root#884): `do`, `sleep`, `sleepUntil`
   * and `waitForEvent`, as a `WorkflowEntrypoint`'s `run(event, step)` gets them, so workflow code
   * runs unchanged in a state. Its records are this visit's (the instance's step journal): when
   * the handler runs again (a resumed run), a completed step returns its result and a wait keeps
   * its deadline; a new visit starts afresh. Waits run on the engine's clock; events come from
   * the run's `sendEvent`. Once the visit exits or times out, its steps throw
   * `WorkflowAbortedError`. Step results are stored as JSON.
   */
  readonly step: WorkflowStep;
  /**
   * Records a cleanup that runs when this visit's state exits, even after the run was unloaded and
   * reloaded (statewalker-root#695): `kind` is a built-in (`removeFolder` and `removeFile`, with
   * `params.path` in the instance's files) or one of the process's `cleanups/` exports, given
   * `params`. Cleanups run newest first, after the state's exit handler (`exits/`); each runs
   * once. Recording the same `key` again replaces the cleanup, so a handler that runs again (a
   * resumed run) records it once. Record a cleanup before making what it removes.
   */
  onExit(key: string, kind: string, params?: Record<string, unknown>): void;
  log(message: string, data?: Record<string, unknown>): void;
  /** The time, from the engine's clock. */
  now(): number;
};

/**
 * What a state's exit handler (`exits/`) and a process's cleanup kind (`cleanups/`) are given:
 * the visit that exits and its data, to unwind. It may write the instance's files, the variables
 * and the shared data; it asks, offers and spawns nothing.
 */
export type ExitContext = Pick<
  StateContext,
  "state" | "visit" | "files" | "variables" | "item" | "shared" | "log" | "now"
>;

/**
 * A state's exit handler: an export of `exits/` named after its state. It runs when the state
 * exits, before the cleanups its visit recorded, and again when a run reloaded during that exit
 * resumes it: it makes the data so, idempotently.
 */
export type ExitHandler = (ctx: ExitContext) => void | Promise<void>;

/**
 * A cleanup kind of a process: an export of `cleanups/` named after its kind. It runs each
 * cleanup recorded with that kind, given its `params`; a run reloaded during it runs it again.
 */
export type CleanupHandler = (
  params: Record<string, unknown>,
  ctx: ExitContext,
) => void | Promise<void>;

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
  /** False for an offer that takes no decline: it stays open until it is used or its state ends. */
  declinable?: false;
  /** A choice's options. */
  options?: ChoiceOption[];
  /** A choice that also takes free text. */
  other?: boolean;
  display?: DisplayBlock[];
  /** The ask's addressee, with the actors `ctx.form`'s `to` named (`actors`). */
  addressee?: RequestAddressee;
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

/** An action offered on a view, as process code sees it: `run` once a person ran it. */
export type ActionState = Readonly<{ label: string; run?: ActionRunRecord }>;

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
  | {
      type: "request";
      state: string;
      visit: number;
      key: string;
      request: InputRequest;
      /** What the person filled in so far, while the form is open (forms.ts). */
      draft?: FormDraft;
    };

/** What `ctx.form` may change of a declared request when it asks. */
export type AskOverrides = {
  message?: string;
  default?: Record<string, unknown>;
  display?: ShowContent;
  /**
   * The one actor who may answer (an earlier form's `answeredBy`, bound by a trigger): stored in
   * the envelope's addressee as `actors` (kind and id). It narrows the ask's addressee, never
   * widens it: the actor must still pass the ask's kinds and roles when it answers. Anything but
   * an actor (`"deadline"`, `undefined` given explicitly) or a kind the ask does not take fails
   * the visit.
   */
  to?: Actor;
};

/**
 * A state handler: runs when its state is entered, and again when a resumed run restarts its
 * visit. It returns nothing: what must be undone on exit is recorded with `ctx.onExit`.
 */
export type StateHandler = (ctx: StateContext) => void | Promise<void>;

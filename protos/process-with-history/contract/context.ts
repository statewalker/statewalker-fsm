// The contract between the engine and a process. TYPES ONLY: a process imports it with
// `import type`, which is erased at runtime, so a process's triggers and handlers carry no
// dependency on the engine. The engine builds a ProcessContext for every state it enters.

/** A file a state reads or writes; `path` may hold `*` in its last segment. */
export type FileSpec = { path: string; required?: boolean; description?: string };
/** A process variable a state reads or writes. */
export type VariableSpec = { name: string; required?: boolean; description?: string };
export type IoSpec = { files?: FileSpec[]; variables?: VariableSpec[] };

/** The state being run, as the process chart declares it. */
export type StateInfo = {
  key: string;
  /** Keys from the root down to this state. */
  path: string[];
  description?: string;
  outcome?: string;
  inputs?: IoSpec;
  outputs?: IoSpec;
  /** Declared events: name → when it happens. A trigger yields only these. */
  events: Record<string, string>;
  /** The state's whole config entry, for process-specific fields. */
  config: Record<string, unknown>;
};

export type FileChange = { path: string; change: "added" | "modified" | "removed" };
export type VariableChange = { name: string; before: unknown; after: unknown };
/** What changed in the state's declared outputs while its handlers ran. */
export type Changes = { files: FileChange[]; variables: VariableChange[] };

/** The workspace's files; every path is relative to the workspace root. */
export interface Files {
  readonly root: string;
  exists(path: string): boolean;
  readText(path: string): string | undefined;
  /** Parsed JSON; `undefined` when missing; `{ __error }` when it does not parse. */
  readJson<T = unknown>(path: string): T | undefined;
  writeText(path: string, content: string): void;
  writeJson(path: string, value: unknown): void;
  /** Files matching a pattern whose last segment may hold `*`, sorted. */
  glob(pattern: string): string[];
}

/** What a handler (an agent call, a tool) reports; triggers may read it. */
export type StageResult = {
  ok: boolean;
  /** Structured data: an agent's JSON reply, an input answer, a tool's report. */
  data?: Record<string, unknown>;
  output?: string;
  error?: string;
  costUnits?: number;
};

/** Data a person would normally give: answered by a person, another agent or a script. */
export type InputRequest = {
  /** Generic kinds every provider knows: "questions" | "approval" | "files". */
  kind: string;
  /** What is asked, in a sentence. */
  prompt: string;
  /** questions: {questions: [{id, question, options?}]}; approval: {summary, …}; files: {targetDir, pattern}. */
  payload: Record<string, unknown>;
  /** Files (relative paths) whoever answers should read first. */
  files?: string[];
  /** Who an agent answering in a person's place stands in for, and how to judge. */
  role?: string;
};
/** questions: {answers: {id: answer}}; approval: {decision: "approve"|"revise", feedback?}; files: {files: {name: content}} | {copyFrom}. */
export type InputResponse = Record<string, unknown> & { respondent?: string };

/** The context of one state: handlers act on it, then the trigger reads it. */
export interface ProcessContext {
  readonly state: StateInfo;
  /** The event that entered this state. */
  readonly event: string;
  /** 1 on entry from another state; +1 on each re-entry through a self-loop (a retry). */
  readonly attempt: number;
  /** Entries of this state during the run. */
  readonly visits: number;
  visitsOf(key: string): number;
  /** Why the trigger left this state last time, on a retry. */
  readonly previousReason?: string;
  /** Process variables (run state). Handlers may set the state's declared output variables. */
  readonly vars: Record<string, unknown>;
  readonly files: Files;
  /** Filled after the handlers ran, before the trigger runs. */
  changes: Changes;
  /** Set by the handler that did the state's work (agent, tool, input). */
  result?: StageResult;
  /** This state's record directory: write observable side files there. */
  record(name: string, content: string): void;
  /** Ask for input; the engine routes the request to whoever answers this kind. */
  ask(request: InputRequest): Promise<InputResponse | undefined>;
  log(message: string): void;
  /** Aborted when the state exits. */
  readonly signal: AbortSignal;
}

/**
 * A handler runs on state entry. It may return a function the engine calls on state exit.
 * Handlers are grouped in layers; a layer exports one function per state key ("*" for all).
 */
export type StateHandler = (
  ctx: ProcessContext,
) => void | (() => void | Promise<void>) | Promise<void | (() => void | Promise<void>)>;

/** A trigger's output: an event name, optionally with why. */
export type TriggerEvent = string | { event: string; reason?: string };

/**
 * A trigger reads the context once the handlers ran and yields the events that move the
 * process. It may wait (poll files, timers) before yielding; it is stopped when the state exits.
 */
export type Trigger = (ctx: ProcessContext) => AsyncGenerator<TriggerEvent, void, unknown>;

// ---- dumps and migrations ----

/**
 * Where a restored run picks up. `after`: the leaf at `stack` already ran and yielded `event`; the
 * engine re-enters it without running anything and re-yields the event, so the chart decides what
 * comes next. `enter`: the leaf at `stack` runs again, as if entered by `enteredBy`.
 */
export type ResumePoint =
  | { mode: "after"; stack: string[]; event: string; reason?: string }
  | { mode: "enter"; stack: string[]; enteredBy: string };

/** Which process definition a dump was made with. */
export type DefinitionRef = {
  name: string;
  /** The chart's `version` field (1 when absent): bumped by the author when a change needs a migration. */
  version: number;
  /** Content hash of the process folder (chart, triggers, handlers, prompts, scripted, lib, migrations). */
  hash: string;
  /** Where the definition lives in git, when it does. */
  git?: { repo: string; commit: string; tree?: string; path: string; dirty: boolean };
  /** True when the workspace commit carries a copy of the definition in .process/definition/. */
  embedded?: boolean;
};

/** The process's own state at the end of a step, committed with the step as .process/state.json. */
export type ProcessDump = {
  format: 1;
  definition: DefinitionRef;
  status: "running" | "completed" | "failed";
  /** Number of leaf steps run so far (stage records are numbered by it). */
  step: number;
  /** Absent before the first step: a resume then starts the process from its initial state. */
  at?: ResumePoint;
  /** The event that entered each state of the stack, by state key. */
  entered: Record<string, string>;
  counters: {
    attempts: Record<string, number>;
    visits: Record<string, number>;
    lastLeaf?: string;
    reasons: Record<string, string>;
  };
  vars: Record<string, unknown>;
};

/**
 * A migration (processes/<name>/migrations/*.ts) moves a dump made with an older definition to a
 * newer one, like a database migration. It exports:
 *   from         the version it migrates from, or a prefix of the definition hash
 *   to           the version it produces
 *   description  what changed
 *   states?      state renames or moves: "Old/Path/Leaf" → "New/Path/Leaf" (full paths, "/"-joined)
 *   events?      event renames: "<Leaf>:<old>" → "<new>" (Leaf is the new key)
 *   migrate?     anything else: rewrite the dump, move workspace files; return the dump (or mutate it)
 */
export type MigrationContext = { files: Files; log(message: string): void };
export type MigrateFn = (
  dump: ProcessDump,
  ctx: MigrationContext,
) => ProcessDump | undefined | Promise<ProcessDump | undefined>;

import type { BundledMigrationStep } from "./migrations.ts";
import type { AskSpec, StateSurfaces } from "./requests.ts";

/** The files of a process library, keyed by their path relative to the library folder (`<Name>/process.json`). */
export type LibraryFiles = Record<string, string>;

/** A chart event as authored: an object, or a bare sentence as shorthand for its description. */
export type ChartEventInput = string | ChartEvent;

/** A chart event: why it is proposed, and optionally a short label, its source and its condition. */
export type ChartEvent = {
  description: string;
  label?: string;
  source?: string;
  condition?: string;
};

export type FileSpec = {
  path: string;
  required?: boolean;
  description?: string;
  /**
   * `on-write`: the next step of the instance is a run commit whenever the file changed, so each
   * version of it gets its own commit (statewalker-fsm#381). Declared by any state of the chart,
   * it holds for the file wherever it is written.
   */
  commit?: "on-write";
  /**
   * On an output: this state is the one that first produces the file (docs/data-scopes.md). At
   * most one state of a process creates a cell.
   */
  creates?: boolean;
};
export type VariableSpec = {
  name: string;
  required?: boolean;
  description?: string;
  /**
   * The variable's JSON Schema, when the chart types it: an agent's output schema carries it, and
   * an events table's expressions see the variable typed by it (`integer` as CEL `int`).
   */
  schema?: JsonSchema;
  /** On an output: this state is the one that first produces the variable (docs/data-scopes.md). */
  creates?: boolean;
};
export type DataSpecs = { files?: FileSpec[]; variables?: VariableSpec[] };

/**
 * A rule of a leaf's events table (the chart's `events` given as a list): the event fires when
 * `when`, a CEL expression, holds; the first rule that holds wins (event-tables.ts).
 */
export type EventRule = {
  event: string;
  /** A CEL expression of type bool over the state's environment. */
  when: string;
  /** What the agent is told when no rule holds and it is sent back (`rounds`). */
  message?: string;
  /** A CEL string expression: the step's reason when the rule fires (the next visit's prompt). */
  reason?: string;
  /** Variables the step assigns, each a CEL expression. */
  set?: Record<string, string>;
  /** The event's description in the chart; by default its condition. */
  description?: string;
};

/** An agent state's bounded send-back: how often the table sends the agent back before giving up. */
export type RoundsSpec = {
  /** The agent calls the state gets in a row: after the last one fails, `onExhausted` fires. */
  max: number;
  /** The event fired once the rounds are spent. */
  onExhausted: string;
  /** The event that sends the agent back: a transition from the state to itself (`revise`). */
  event?: string;
  /** The variable that counts the rounds sent back (`<State>_rounds` by default). */
  counter?: string;
};

/**
 * A table leaf's declarative fan-out (event-tables.ts): on entry the engine spawns one child of
 * `process` per item of `forEach`, under the key `key` gives, with the `parameters` given, but for
 * the items `skipIf` holds for. Every value is a CEL expression; `item` and `index` name the
 * current item. `into` names a variable that gets the keys of the visit's spawns.
 */
export type TableSpawn = {
  forEach: string;
  key: string;
  process: string;
  parameters?: Record<string, string>;
  skipIf?: string;
  into?: string;
};

/**
 * A file a table leaf writes on entry (event-tables.ts): `path` and `content` are CEL string
 * expressions, `when` a bool one. A declared output file of the instance's own data, or with
 * `shared`, a file of the run's shared data.
 */
export type TableWrite = { path: string; content: string; when?: string; shared?: boolean };

/** A sub-process a state may spawn, with the parameters it passes when they are fixed in the chart. */
export type SpawnSpec = { process: string; parameters?: Record<string, unknown> };

/** A state of a process chart (`process.fsm.json`), with its events normalized to objects. */
export type ProcessState = {
  key: string;
  description?: string;
  outcome?: string;
  transitions?: [string, string, string][];
  states?: ProcessState[];
  events?: Record<string, ChartEvent>;
  inputs?: DataSpecs;
  outputs?: DataSpecs;
  /**
   * A composite's (or the root's) cells: the variables and files its substates share, declared
   * where they are scoped (docs/data-scopes.md). Its `inputs` and `outputs` declare cells there too.
   */
  cells?: DataSpecs;
  spawns?: SpawnSpec[];
  /** The input requests the state may ask, by id. */
  asks?: Record<string, AskSpec>;
  /** `on-exit`: the step that leaves the state is a run commit (statewalker-fsm#381). */
  commit?: "on-exit";
  /** A leaf's events table, in order: the chart's `events` given as a list (event-tables.ts). */
  table?: EventRule[];
  /** An agent state's bounded send-back, beside its table. */
  rounds?: RoundsSpec;
  /** A leaf's fan-out, done by the engine on entry (no handler; a table or a trigger leaf). */
  spawn?: TableSpawn;
  /** The files a leaf writes on entry (no handler; a table or a trigger leaf). */
  write?: TableWrite[];
  /** The root's constants, which a table's expressions read as `constants`. */
  constants?: Record<string, unknown>;
} & Record<string, unknown>;

/** A path of the run's shared data a process reads or writes: a literal path or a pattern (`sections/*.md`). */
export type SharedPathSpec = {
  path: string;
  description?: string;
  /**
   * On an export: writers of this path may write it concurrently without conflict (each merges,
   * or the last one wins on purpose), so two children exporting it are no conflict (X1).
   */
  merge?: boolean;
};

/**
 * What a process takes from outside besides its parameters (which are always imports): files of
 * its own instance carried in (a continued run's) and paths of the run's shared data others write.
 */
export type ProcessImports = { files?: FileSpec[]; shared?: SharedPathSpec[] };

/** What a process publishes for others: the paths of the run's shared data it writes. */
export type ProcessExports = { shared?: SharedPathSpec[] };

export type ProcessLimits = {
  spawnsPerState?: number;
  instancesPerRun?: number;
  concurrency?: number;
  /** Milliseconds each exit handler and cleanup attempt has before it counts as failed. */
  exitTimeout?: number;
};

/** A process's `process.json`. */
export type ProcessManifest = {
  name: string;
  version: number;
  description: string;
  /** JSON Schema of the parameters a parent passes when it spawns this process. */
  parameters?: JsonSchema;
  /** What it reads from outside besides its parameters (docs/data-scopes.md). */
  imports?: ProcessImports;
  /** What it writes for others: shared-data paths (docs/data-scopes.md). */
  exports?: ProcessExports;
  bundleFormat?: number;
  limits?: ProcessLimits;
  /**
   * The width of its children's id segments (statewalker-fsm#243): each child's number,
   * zero-padded (`4`: `root.0001`, `root.0002`, …), so its children's ids and folders sort in
   * creation order. 1 (the default) writes the bare number. See core/layout.ts, `childSegment`.
   */
  childIdWidth?: number;
};

/** The subset of JSON Schema the engine checks. */
export type JsonSchema = {
  type?: "object" | "array" | "string" | "number" | "integer" | "boolean" | "null";
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: JsonSchema;
  enum?: unknown[];
  const?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  description?: string;
  title?: string;
  default?: unknown;
};

export type Severity = "error" | "warning";

/**
 * One finding of a library validation. `rule` is one of {@link buildRules}' ids, or
 * `fsm/<id>` for a rule of `@statewalker/fsm-validator`.
 */
export type BuildIssue = {
  rule: string;
  severity: Severity;
  /** The process the issue is in, when it is in one. */
  process?: string;
  /** Where in the process: a file path, or the state path in the chart. */
  path: string[];
  message: string;
};

/** A process of a library after parsing: what the build bundles. */
export type ParsedProcess = {
  name: string;
  manifest: ProcessManifest;
  chart: ProcessState;
  /** Prompt name (`Draft`, `_system`) to Markdown. */
  prompts: Record<string, string>;
  /** Code files (`triggers/`, `handlers/<layer>/`, `scripted/`, `lib/`), path relative to the process folder. */
  sources: Record<string, string>;
  /** Hand-written surfaces (`surfaces/<State>.json`), by state. */
  surfaces: Record<string, StateSurfaces>;
  /** Every file of the definition, path relative to the process folder: what the hash covers. */
  definitionFiles: Record<string, string>;
  /** Names of the processes this one may spawn (chart and code), sorted. */
  spawns: string[];
  /** Its migration steps (`migrations/`), checked, in order; empty when it has none. */
  migrations: BundledMigrationStep[];
};

export type LibraryValidation = {
  valid: boolean;
  issues: BuildIssue[];
  processes: Map<string, ParsedProcess>;
};

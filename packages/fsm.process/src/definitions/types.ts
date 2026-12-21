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
};
export type VariableSpec = { name: string; required?: boolean; description?: string };
export type DataSpecs = { files?: FileSpec[]; variables?: VariableSpec[] };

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
  spawns?: SpawnSpec[];
  /** The input requests the state may ask, by id. */
  asks?: Record<string, AskSpec>;
  /** `on-exit`: the step that leaves the state is a run commit (statewalker-fsm#381). */
  commit?: "on-exit";
} & Record<string, unknown>;

export type ProcessLimits = {
  spawnsPerState?: number;
  instancesPerRun?: number;
  concurrency?: number;
  /**
   * The time limits: a whole number of milliseconds or a duration (`30s`), read as milliseconds
   * by `manifestLimits` (definitions/manifest.ts), never directly.
   * The time each exit handler and cleanup attempt has before it counts as failed.
   */
  exitTimeout?: number | string;
  /**
   * The step budget of the process's calls (statewalker-fsm#190): the wall time and the CPU time
   * one call of its code may take. They lower the host's (its isolating loader's `budget`), never
   * raise it; a resource the host's loader does not enforce stays unenforced.
   */
  stepWall?: number | string;
  stepCpu?: number | string;
};

/** A process's `process.json`. */
export type ProcessManifest = {
  name: string;
  version: number;
  description: string;
  /** JSON Schema of the parameters a parent passes when it spawns this process. */
  parameters?: JsonSchema;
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

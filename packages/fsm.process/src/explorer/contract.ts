// The explorer's surface contract (decided on statewalker-root#667): the surfaces' ids, their
// custom components, their actions and inputs, and the shapes of their data models. The engine's
// projection (explorer.ts) and every renderer (fsm.process.view-shadcn) import it from here; a
// change to the contract is made in this file only.
import type { RunInfo } from "../debug/index.ts";
import type { ProcessState } from "../definitions/index.ts";

/** The surfaces' ids. */
export const EXPLORER_SURFACES = {
  library: "library",
  start: "start",
  runs: "runs",
  run: "run",
} as const;

/** The custom catalog components the surfaces use (the Start form uses basic components only). */
export const EXPLORER_COMPONENTS = {
  library: "ProcessLibrary",
  runs: "RunList",
  run: "RunView",
} as const;

/**
 * The actions, by surface. `choose`, `open`, `cancel` and `terminate` act on projections the engine refreshes
 * whenever the engine moves: they carry no `base` (any refresh after it would refuse them
 * `stale`). Only `start`, a submit on drafts the person filled, carries the version it was
 * filled on.
 */
export const EXPLORER_ACTIONS = {
  /** On `library`, input {@link ChooseInput}: opens the process's Start form. */
  choose: "choose",
  /** On `start`, a submit: starts a run from the form's drafts and opens it. */
  start: "start",
  /** On `runs`, input {@link OpenInput}: shows one run. */
  open: "open",
  /** On `runs`, input {@link MoreInput}: adds the next page of older runs below those shown. */
  more: "more",
  /** On `run`, input {@link CancelInput}: cancels the run shown, which it names. */
  cancel: "cancel",
  /** On `run`, input {@link TerminateInput}: terminates the run shown, which it names. */
  terminate: "terminate",
} as const;

export type ChooseInput = { process: string };
export type OpenInput = { run: string };
/** `more` names the cursor the `runs` surface gave (`page.next`): the page after it is added. */
export type MoreInput = { cursor: string };

/** How many runs the `runs` surface lists at first, and how many each `more` adds (default). */
export const RUNS_PAGE = 100;
/** A cancel names the run shown: without a base, a run opened meanwhile is never cancelled. */
export type CancelInput = { run: string };
/** A terminate names the run shown, as a cancel does. */
export type TerminateInput = { run: string };

/** Where the Start form holds a parameter's draft. */
export const draftPath = (parameter: string) =>
  `/draft/${parameter.replace(/~/g, "~0").replace(/\//g, "~1")}`;

/** `library` `/processes`: a process the actor may start. */
export type LibraryProcess = {
  name: string;
  /** Its newest definition hash. */
  hash: string;
  hashes: string[];
  version: number;
  description: string;
};

/** `start` `/process`: the process of the form. */
export type StartProcess = Pick<LibraryProcess, "name" | "hash" | "version" | "description">;

/** An open request of a run. */
export type OpenRequest = {
  instance: string;
  state: string;
  visit: number;
  key: string;
  kind: string;
  message: string;
  /** The id of its surface on the run's state views. */
  surface: string;
};

/** `runs` `/runs`: a run the actor may read, with its open requests; newest first. */
export type RunListEntry = RunInfo & { requests: OpenRequest[] };

/**
 * `runs` `/page`: where the rows shown stand in every run the actor may read. `next`, an opaque
 * cursor, is there while older runs are not shown: `more { cursor: next }` adds a page of them.
 */
export type RunsPage = { total: number; next?: string };

/** `run` `/instances`: an instance of the run shown. */
export type RunInstance = {
  instance: string;
  process: string;
  hash: string;
  status: string;
  /** Its active path, from its chart's own key down. */
  path: string[];
  parent?: { instance: string; state: string; visit: number };
  /** The cleanups that failed for good, with their last errors (absent when none). */
  failedCleanups?: { state: string; visit: number; key: string; kind: string; error: string }[];
};

/** The data models of the surfaces, by surface. */
export type ExplorerModels = {
  library: { processes: LibraryProcess[] };
  start: { process: StartProcess; draft: Record<string, unknown> };
  runs: { runs: RunListEntry[]; page: RunsPage };
  run: {
    run: RunInfo;
    instances: RunInstance[];
    requests: OpenRequest[];
    /** Each process's chart (`process.fsm.json`), by definition hash. */
    charts: Record<string, ProcessState>;
  };
};

/** The surfaces whose data the engine projects (the Start form holds drafts instead). */
export type ProjectedSurface = "library" | "runs" | "run";

/**
 * The projected fields of each surface, each with the JSON type of its value: a field is written
 * by the engine at the data-model path {@link fieldPath} and is the prop of the same name of the
 * surface's component. Checked against {@link ExplorerModels}: every field, and no other.
 */
export const EXPLORER_FIELDS = {
  library: { processes: "array" },
  // `page` before `runs`: a renderer redraws on the array written after it.
  runs: { page: "object", runs: "array" },
  run: { run: "object", instances: "array", requests: "array", charts: "object" },
} as const satisfies {
  [S in ProjectedSurface]: { [K in keyof ExplorerModels[S]]: "array" | "object" };
};

/** Where a projected field sits in its surface's data model. */
export const fieldPath = (field: string) => `/${field}`;

// The debugger's surface contract (statewalker-root#668, after the decisions of #618): one surface
// per panel, each projecting one engine object, its custom catalog component, its actions and
// their inputs, and the shapes of its data model. The engine's projection (debugger-views.ts) and
// every renderer (fsm.process.view-shadcn) import it from here; a change to the contract is made
// in this file only.
//
// Every panel works alone: each surface carries the debugger's `context` (what it is attached to,
// whether the run is live, the cursor and the picked state), so a panel placed on its own, in a
// tab or a dock of its own, follows the Debug session's picked state without its neighbours.
import type { InstanceSnapshot, JsonSchema } from "../core/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import type { Breakpoint, BreakpointState } from "./breakpoints.ts";
import type { RunControlState, StepKind } from "./run-control.ts";
import type { GroupedTimeline, RunTreeNode } from "./run-tree.ts";
import type { PickedState, SessionWindow, WatchView } from "./sessions.ts";

/** The engine objects the panels project (spec statewalker-root#650, "Debug objects"). */
export type DebuggerObject = "control" | "session" | "history" | "timeline" | "run";

/** The panels: each one surface (its id is the panel's name) and one custom component. */
export const DEBUGGER_PANELS = {
  /** Continue, pause, the steps, back, Restart from here; Start for a definition. */
  toolbar: { component: "RunToolbar", object: "control" },
  timeline: { component: "FlameChart", object: "timeline" },
  history: { component: "HistoryList", object: "history" },
  tree: { component: "RunTree", object: "run" },
  chart: { component: "StateChart", object: "run" },
  /** The picked instance's data at the cursor. */
  data: { component: "DataPanel", object: "session" },
  watches: { component: "WatchesPanel", object: "session" },
  breakpoints: { component: "BreakpointsPanel", object: "control" },
  held: { component: "HeldEventsPanel", object: "control" },
  /** Expressions over the run at the cursor (Datalog queries come with statewalker-root#647). */
  console: { component: "QueryConsole", object: "session" },
} as const satisfies Record<string, { component: string; object: DebuggerObject }>;

export type DebuggerPanel = keyof typeof DEBUGGER_PANELS;

export const DEBUGGER_PANEL_NAMES = Object.keys(DEBUGGER_PANELS) as DebuggerPanel[];

/** What a debugger connection is attached to: a run (joining a Debug session, or a new one), or a
 * process definition without a run. */
export type DebuggerTarget = { run: string; session?: string } | { process: string };

/**
 * How commands act: `live` at the live edge drives Run control; `recorded` (a live run behind its
 * live edge, or a finished run) moves the cursor; `definition` has no run yet (Start only).
 */
export type DebuggerMode = "live" | "recorded" | "definition";

/** The `context` field of every panel. */
export type DebuggerContext = {
  mode: DebuggerMode;
  /** The process shown: the run's root process, or the definition's. */
  process: string;
  run?: string;
  /** The Debug session (to join it from another connection). */
  session?: string;
  /** Whether the run is live (advancing); a finished run is read-only. */
  live: boolean;
  /** The cursor as set (absent: the session follows the run as it is now). */
  cursor?: string;
  /** The last history entry folded in at the cursor. */
  stamp?: string;
  focus?: string;
  picked?: PickedState;
  /** Why the debugger's last action was refused, or absent. */
  problem?: string;
};

/** An instance of the run at the cursor, as the chart and the tree show it. */
export type DebuggerInstance = Pick<
  InstanceSnapshot,
  "instance" | "process" | "hash" | "status" | "parent"
> & {
  /** Its active path, from its chart's own key down. */
  path: string[];
};

/** A group's page of members, as the tree asks for it. */
export type TreeExpansion = { group: string; after?: string };

/** The data models of the panels, by panel; each also has `context`. */
export type DebuggerModels = {
  toolbar: {
    /** Run control's state (null when not live). */
    control: RunControlState | null;
    /** The run a Start (definition mode) or a Restart from here created, to open it. */
    started: string | null;
    /** Definition mode: the JSON Schema of the process's parameters, which Start is given. */
    parameters?: JsonSchema | null;
  };
  timeline: { timeline: GroupedTimeline };
  history: { entries: HistoryEntry[]; window: SessionWindow; next: string | null };
  tree: {
    /** The run tree at the cursor (null for a definition). */
    tree: RunTreeNode | null;
    /** The groups expanded, by key. */
    expanded: string[];
  };
  chart: {
    /**
     * The instances the chart draws (#279): the root, the picked one and every instance with an
     * active path (its token); not every instance of a run.
     */
    instances: DebuggerInstance[];
    /** Each process's chart (`process.fsm.json`), by definition hash. */
    charts: Record<string, unknown>;
  };
  data: {
    /** The picked instance (the root without a pick) at the cursor. */
    instance: (DebuggerInstance & { variables: Record<string, unknown> }) | null;
  };
  watches: {
    watches: WatchView[];
    /**
     * The instances the watches are evaluated over (#279): how many the session's view shows (a
     * page of those in focus) out of how many are in focus.
     */
    page: { shown: number; total: number } | null;
  };
  breakpoints: { breakpoints: BreakpointState[] };
  held: { held: RunControlState["held"] };
  console: { results: ConsoleResult[] };
};

/** One evaluation of the console. */
export type ConsoleResult = { expression: string; values?: WatchView["values"]; error?: string };

/**
 * The projected fields of each panel with the JSON type of each value: written by the engine at
 * `/<field>` and the prop of the same name of the panel's component. Checked against
 * {@link DebuggerModels}: every field, and no other.
 */
export const DEBUGGER_FIELDS = {
  toolbar: { control: "object", started: "string", parameters: "object" },
  timeline: { timeline: "object" },
  history: { entries: "array", window: "object", next: "string" },
  tree: { tree: "object", expanded: "array" },
  chart: { instances: "array", charts: "object" },
  data: { instance: "object" },
  watches: { watches: "array", page: "object" },
  breakpoints: { breakpoints: "array" },
  held: { held: "array" },
  console: { results: "array" },
} as const satisfies {
  [P in DebuggerPanel]: { [K in keyof DebuggerModels[P]]: "array" | "object" | "string" };
};

/** The field every panel has beside its own. */
export const CONTEXT_FIELD = "context";

/** Where a projected field sits in its panel's data model. */
export const debuggerFieldPath = (field: string) => `/${field}`;

/**
 * The actions, by panel, with their inputs (an action's `context.value`). None carries a base:
 * each acts on projections the engine refreshes whenever the run moves.
 */
export const DEBUGGER_ACTIONS = {
  toolbar: {
    /** Live: Run control continues. Behind the live edge: the cursor goes to it. */
    continue: "continue",
    /** Live only: Run control pauses. */
    pause: "pause",
    /** Input {@link StepInput}. Live: one held proposal commits. Behind: the cursor moves. */
    step: "step",
    /** Input {@link StepInput}: the cursor moves back (never fires anything). */
    back: "back",
    /** Restart from here at the cursor: an alternative run. Input {@link RestartInput}. */
    restart: "restart",
    /** Definition only: starts a run, paused or not. Input {@link StartInput}. */
    start: "start",
    /** Live only: cancels the run (its cancel handlers run, then it ends `cancelled`). */
    cancel: "cancel",
    /** Live only: terminates the run at once (it ends `terminated`). */
    terminate: "terminate",
  },
  timeline: { seek: "seek", pick: "pick" },
  history: { seek: "seek", window: "window" },
  tree: { pick: "pick", expand: "expand", collapse: "collapse" },
  chart: { pick: "pick" },
  data: {},
  watches: { set: "set" },
  breakpoints: { set: "set" },
  held: { release: "release", force: "force" },
  console: { query: "query", clear: "clear" },
} as const satisfies { [P in DebuggerPanel]: Record<string, string> };

export type StepInput = { kind?: StepKind };
export type RestartInput = { runId?: string };
export type StartInput = { paused?: boolean; parameters?: Record<string, unknown> };
/** `seek`: a stamp of the run's history; null goes to the live edge. */
export type SeekInput = { stamp: string | null };
/** `pick`: an instance, and a state of it (its innermost active state when absent). */
export type PickInput = { instance: string; state?: string };
export type WindowInput = SessionWindow;
/** `expand` (a page of a group's members, after a member) and `collapse`. */
export type ExpandInput = TreeExpansion;
export type WatchesInput = { watches: string[] };
export type BreakpointsInput = { breakpoints: Breakpoint[] };
/** `release`: lets a held proposal of the instance through (one step of it). */
export type ReleaseInput = { instance: string };
export type ForceInput = { event: string; instance?: string };
export type QueryInput = { expression: string };

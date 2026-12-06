// PROTOTYPE process model types: the HFSM configs a process package declares, and the package
// contract the engine and the explorer load. No runtime code here.
import type { UiNode } from "../../a2ui/protocol";

/** What a handler receives for its state, and a signal posted to a state: the runtime's shapes. */
export type { Scope, Signal } from "./runtime";

/** `[from, event, to]`; "" is the initial (from) or final (to) pseudo-state, "*" any state/event. */
export type Transition = [string, string, string];

/** Why an event fires: shown by the debugger next to every held or possible event. */
export interface EventInfo {
  source?: string;
  trigger?: string;
  condition?: string;
  label?: string;
}

export interface StateConfig {
  key: string;
  label?: string;
  summary?: string;
  goal?: string;
  outcome?: string;
  /** Who acts in this state: "user" marks a user stop. */
  actor?: string;
  /** Sub-process this state runs once per item, in parallel; several when one batch sends
   *  different kinds of worker (each spawned with `scope.spawn(key, items, …)`). */
  process?: string | string[];
  events?: Record<string, EventInfo>;
  transitions?: Transition[];
  states?: StateConfig[];
}

/** One model of the process: the root config and the sub-process configs it spawns. */
export interface Level {
  id: string;
  name: string;
  note: string;
  root: StateConfig;
  processes: Record<string, StateConfig>;
}

// biome-ignore lint/suspicious/noExplicitAny: a package's world is its own business
export type World = any;

/** What a widget renders from: the world, plus the worker's item when it is a sub-process widget. */
export interface WidgetContext {
  world: World;
  item: unknown;
  stateKey: string;
  /** The config of that state in the widget's run (keys may repeat across sub-processes). */
  config?: StateConfig;
  /** Whether a state is active in the widget's run (a stage widget asking which step is on). */
  active(key: string): boolean;
  /** A data-model binding local to this widget (an input's draft value, read by a button). */
  bind(name: string): { path: string };
}

/** A process-specific UI element: a title and an A2UI component tree built from the world. */
export interface WidgetDef {
  title: string;
  /** A user stop: the process waits for this widget's decision. */
  stop?: boolean;
  /** The layout region the widget goes to ("main" by default); a state's layout places the regions. */
  panel?: string;
  render(ctx: WidgetContext): UiNode;
}

export type IntentResult =
  | { facts?: Record<string, unknown>; error?: string; reply?: string }
  | undefined;
// biome-ignore lint/suspicious/noConfusingVoidType: an edit intent returns nothing; a decision returns { facts }
export type Intent = (world: World, ...args: never[]) => IntentResult | void;

/**
 * How the workspace arranges the widget cards: their regions (by `panel`, a user stop first in
 * its region) → one A2UI tree. A state's layout applies while it is active; the deepest wins.
 */
export type Layout = (regions: Record<string, UiNode[]>, ctx: { world: World }) => UiNode;

/**
 * A process package: everything process-specific. The engine and the debugger know only this
 * contract; the package knows nothing of React or of the debugger.
 */
export interface ProcessPackage {
  title: string;
  question: string;
  levels: Level[];
  newWorld(): World;
  // biome-ignore lint/suspicious/noExplicitAny: the services port is the package's own
  createServices(options: { delay?: (units: number) => Promise<void> }): any;
  handlers: {
    // biome-ignore lint/suspicious/noExplicitAny: action maps take the package's services
    actions(services: any): Record<string, (scope: any) => Promise<unknown>>;
    // biome-ignore lint/suspicious/noExplicitAny: a trigger reads a signal and the scope
    triggers: Record<
      string,
      (signal: any, scope: any) => { event: string; facts?: Record<string, unknown> } | undefined
    >;
    intents: Record<string, Intent>;
    // biome-ignore lint/suspicious/noExplicitAny: autopilot scripts act through intents
    autopilot: Record<
      string,
      (ctx: {
        world: World;
        visit: number;
        act: (name: string, ...args: any[]) => IntentResult;
      }) => void
    >;
    /** State key → widgets shown while that state is active. */
    ui: Record<string, WidgetDef[]>;
    /** State key → the layout of the workspace while that state is active (the root's also once
     *  the run has ended). Without one, the cards stack in a column. */
    layouts?: Record<string, Layout>;
  };
  /** Widgets shown once the run has ended (nothing is active, so nothing is mounted). */
  endedWidgets?(world: World): WidgetDef[];
  /** A compact view of the world for when the UI layer is off. */
  describeWorld?(world: World): unknown;
}

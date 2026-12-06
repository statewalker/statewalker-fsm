// PROTOTYPE the component catalog: what a surface may contain, as typed builders. The backend
// (debugger, process packages) authors with these; the view renders each name with shadcn parts
// (src/a2ui/react/catalog.tsx). Every prop is plain JSON.
//
// Generic: Column Row Card Section Text Code Badge Button TextField Checkbox Select ToggleGroup
//          Tabs Table Alert KeyValue Document Download
// Debugger: Tree StateChart — still process-neutral: they draw any HFSM and any run tree.

import type { ActionDef, Bindable, UiNode } from "./protocol";

export type Transition = [string, string, string];

export type Tone = "neutral" | "good" | "warn" | "bad" | "accent" | "user" | "busy" | "outline";
export type Gap = "none" | "xs" | "sm" | "md" | "lg";
type Kids = Array<UiNode | false | null | undefined | "" | 0>;

export const action = (name: string, context?: Record<string, unknown>): ActionDef => ({
  name,
  context,
});

export interface BadgeSpec {
  text: string;
  tone?: Tone;
  /** A catalog icon before the text (`spawn`, `user`, …); with an empty text, the badge is the icon. */
  icon?: string;
  tooltip?: string;
}

export interface BreakpointSpec {
  on: boolean;
  hit?: boolean;
  action: ActionDef;
}

export interface TreeNodeSpec {
  id: string;
  label: string;
  /** Right-aligned secondary text (the current state of a run, a count). */
  detail?: string;
  badges?: BadgeSpec[];
  /** A dot before the label: a run's status. */
  status?: "running" | "paused" | "done" | "stopped";
  tone?: "active" | "visited" | "user" | "selected" | "inspected" | "muted";
  /** Expandable when present; the backend owns the open state. */
  open?: boolean;
  toggle?: ActionDef;
  breakpoint?: BreakpointSpec;
  action?: ActionDef;
  tooltip?: string;
  /** A small trailing button (resume this run, remove…). */
  extra?: { icon: string; tooltip: string; action: ActionDef };
  children?: TreeNodeSpec[];
}

export interface ChartStateSpec {
  key: string;
  label: string;
  summary?: string;
  actor?: string;
  composite?: boolean;
  /** A composite with no handler of its own: it only groups its `group` children. */
  group?: number;
  /** Sub-process: worker counts. */
  workers?: { process: string; total: number; running: number };
  chips?: string[];
  isNew?: boolean;
}

export interface ChartEdgeSpec {
  candidate?: boolean;
  /** Held proposal id: clicking the label releases it. */
  pending?: string;
  last?: boolean;
  taken?: number;
  condition?: string;
}

export interface StateChartSpec {
  /** The composite state drawn ("Root/Stage"), passed back in actions. */
  path: string;
  transitions: Transition[];
  states: ChartStateSpec[];
  eventLabels: Record<string, string>;
  active?: string;
  visited?: string[];
  /** Keyed `${from}|${event}|${to}` with "" for initial/final. */
  edges?: Record<string, ChartEdgeSpec>;
  /** Present → every node shows a breakpoint toggle. */
  breakpoints?: Record<string, { on: boolean; hit?: boolean }>;
  inspected?: string;
  /** The state of this chart on the inspected state's path (the inspected one or its ancestor):
   *  the chart centres it in its horizontal scroll. */
  focus?: string;
  /** The renderer adds `{ key }` (state, breakpoint, workers) or `{ event, proposal }` (edge). */
  actions?: { state?: ActionDef; edge?: ActionDef; breakpoint?: ActionDef; workers?: ActionDef };
}

const node = (component: string, props: Record<string, unknown>, children?: Kids): UiNode => ({
  component,
  ...props,
  ...(children ? { children } : {}),
});

export const ui = {
  column: (children: Kids, p: { gap?: Gap; id?: string } = {}) => node("Column", p, children),
  /** Two columns, main and side; stacked when the space is narrow. */
  split: (main: Kids, side: Kids, p: { id?: string } = {}) =>
    node("Split", p, [node("Column", { gap: "md" }, main), node("Column", { gap: "md" }, side)]),
  row: (
    children: Kids,
    p: {
      gap?: Gap;
      align?: "start" | "center" | "end" | "between";
      wrap?: boolean;
      id?: string;
    } = {},
  ) => node("Row", p, children),
  card: (
    title: string,
    children: Kids,
    p: {
      subtitle?: string;
      tone?: "default" | "stop" | "final";
      id?: string;
      badges?: BadgeSpec[];
    } = {},
  ) => node("Card", { title, ...p }, children),
  section: (
    title: string,
    children: Kids,
    p: {
      id?: string;
      badges?: BadgeSpec[];
      open?: boolean;
      toggle?: ActionDef;
      tone?: "default" | "active" | "visited" | "user" | "inspected";
      breakpoint?: BreakpointSpec;
      inspect?: ActionDef;
      tooltip?: string;
      flat?: boolean;
    } = {},
  ) => node("Section", { title, ...p }, children),
  text: (
    text: string,
    variant:
      | "body"
      | "muted"
      | "heading"
      | "title"
      | "label"
      | "mono"
      | "small"
      | "strong" = "body",
    p: { highlight?: string; action?: ActionDef; tooltip?: string; id?: string } = {},
  ) => node("Text", { text, variant, ...p }),
  code: (text: string, p: { maxHeight?: number } = {}) => node("Code", { text, ...p }),
  badge: (
    text: string,
    tone: Tone = "neutral",
    p: { tooltip?: string; icon?: string; action?: ActionDef } = {},
  ) => node("Badge", { text, tone, ...p }),
  button: (
    label: string,
    act: ActionDef,
    p: {
      variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
      size?: "default" | "sm" | "xs" | "icon";
      icon?: string;
      disabled?: boolean;
      tooltip?: string;
      id?: string;
    } = {},
  ) => node("Button", { label, action: act, ...p }),
  textField: (p: {
    value?: Bindable<string>;
    placeholder?: string;
    label?: string;
    action?: ActionDef;
    multiline?: boolean;
    rows?: number;
    mono?: boolean;
    submit?: ActionDef;
    id?: string;
  }) => node("TextField", p),
  checkbox: (label: string, checked: boolean, act: ActionDef) =>
    node("Checkbox", { label, checked, action: act }),
  select: (
    value: string,
    options: Array<{ value: string; label: string }>,
    act: ActionDef,
    p: { placeholder?: string } = {},
  ) => node("Select", { value, options, action: act, ...p }),
  toggleGroup: (
    type: "single" | "multiple",
    value: string | string[],
    options: Array<{ value: string; label: string; tooltip?: string }>,
    act: ActionDef,
  ) => node("ToggleGroup", { type, value, options, action: act }),
  tabs: (
    tabs: Array<{ value: string; label: string; child: UiNode }>,
    p: { value?: string; action?: ActionDef } = {},
  ) => node("Tabs", { tabs, ...p }),
  /** Cells are nodes; a string cell becomes a Text. */
  table: (
    columns: string[],
    rows: Array<{ tone?: "warn" | "focus"; cells: Array<UiNode | string> }>,
  ) =>
    node("Table", {
      columns,
      rows: rows.map((r) => ({
        ...r,
        cells: r.cells.map((c) => (typeof c === "string" ? ui.text(c, "small") : c)),
      })),
    }),
  alert: (text: string, tone: "info" | "warn" | "bad" = "info", p: { title?: string } = {}) =>
    node("Alert", { text, tone, ...p }),
  keyValue: (items: Array<{ key: string; value: string }>) => node("KeyValue", { items }),
  /** A Portable Text document; a citation sends `action` with `value: [doc, page, quote]`. */
  /** Portable Text. `action` gets a clicked citation; `edit` makes it editable and gets `[blocks]`
   *  after each pause in typing; a new `revision` replaces the editor's text with `blocks`. */
  document: (
    blocks: unknown[],
    p: { action?: ActionDef; edit?: ActionDef; revision?: string | number } = {},
  ) => node("Document", { blocks, ...p }),
  download: (label: string, filename: string, content: string, mime = "text/plain") =>
    node("Download", { label, filename, content, mime }),
  tree: (nodes: TreeNodeSpec[], p: { id?: string; empty?: string } = {}) =>
    node("Tree", { nodes, ...p }),
  stateChart: (spec: StateChartSpec, p: { id?: string } = {}) =>
    node("StateChart", { ...spec, ...p }),
};

// The debugger's catalog: the four catalog components (FlameChart, RunTree, StateChart,
// HistoryList) and the standard panels, by the contract's component names, registered with
// the view renderer; and DebuggerPanel, one panel placed anywhere (alone in a tab or a dock, or
// beside the others in the app's layout).

import {
  CONTEXT_FIELD,
  DEBUGGER_FIELDS,
  DEBUGGER_PANELS,
  type DebuggerPanel as Panel,
} from "@statewalker/fsm-process.core";
import type { ClientStub } from "@statewalker/fsm-process.core/views";
import { useState } from "react";
import {
  bindable,
  type ComponentRegistry,
  type ComponentSchema,
  createRegistry,
  PanelSurfaces,
  type SurfaceMirror,
  useSurfaceMirror,
  ViewsSurface,
} from "../view-renderer/index.ts";
import { PANEL_TITLES } from "./common.tsx";
import { FlameChart } from "./flame-chart.tsx";
import { HistoryList } from "./history-list.tsx";
import {
  BreakpointsPanel,
  DataPanel,
  HeldEventsPanel,
  QueryConsole,
  WatchesPanel,
} from "./panels.tsx";
import { RunTree } from "./run-tree.tsx";
import { StateChartPanel } from "./state-chart-panel.tsx";
import { RunToolbar } from "./toolbar.tsx";

export {
  type DebuggerHost,
  DebuggerHostContext,
  PANEL_TITLES,
} from "./common.tsx";
export {
  BreakpointsPanel,
  DataPanel,
  FlameChart,
  HeldEventsPanel,
  HistoryList,
  QueryConsole,
  RunToolbar,
  RunTree,
  StateChartPanel,
  WatchesPanel,
};

const RENDERERS = {
  toolbar: RunToolbar,
  timeline: FlameChart,
  history: HistoryList,
  tree: RunTree,
  chart: StateChartPanel,
  data: DataPanel,
  watches: WatchesPanel,
  breakpoints: BreakpointsPanel,
  held: HeldEventsPanel,
  console: QueryConsole,
} satisfies Record<Panel, unknown>;

/** A panel's catalog schema: its component name and a bindable prop per projected field. */
function panelSchema(panel: Panel): ComponentSchema {
  const fields: Record<string, string> = {
    [CONTEXT_FIELD]: "object",
    ...DEBUGGER_FIELDS[panel],
  };
  return {
    type: "object",
    properties: {
      component: { const: DEBUGGER_PANELS[panel].component },
      ...Object.fromEntries(
        Object.entries(fields).map(([f, type]) => [f, bindable({ type: [type, "null"] })]),
      ),
    },
    required: ["component", ...Object.keys(fields)],
  } as ComponentSchema;
}

/** The debugger's components as catalog entries, by the contract's component names. */
export const debuggerComponents = Object.fromEntries(
  (Object.keys(RENDERERS) as Panel[]).map((panel) => [
    DEBUGGER_PANELS[panel].component,
    { render: RENDERERS[panel], schema: panelSchema(panel) },
  ]),
);

/** A registry with the basic components and the debugger's (over `base`). */
export function debuggerRegistry(base: ComponentRegistry = createRegistry()): ComponentRegistry {
  return base.extend(debuggerComponents);
}

/** A mirror of a debugger connection's surfaces, rendered with the debugger's registry. */
export function useDebuggerMirror(client: ClientStub, registry?: ComponentRegistry) {
  const [own] = useState(() => registry ?? debuggerRegistry());
  return useSurfaceMirror(client, { registry: own });
}

export type DebuggerPanelProps = { panel: Panel } & (
  | { mirror: SurfaceMirror; client?: undefined }
  | { client: ClientStub; mirror?: undefined }
);

/**
 * One panel of a debugger connection, as a region named after it: over the mirror given (panels
 * of one connection side by side), or over a mirror of its own (a panel alone).
 */
export function DebuggerPanel(props: DebuggerPanelProps) {
  return props.mirror ? (
    <PanelRegion mirror={props.mirror} panel={props.panel} />
  ) : (
    <OwnMirror client={props.client} panel={props.panel} />
  );
}

function OwnMirror({ client, panel }: { client: ClientStub; panel: Panel }) {
  const mirror = useDebuggerMirror(client);
  return mirror ? <PanelRegion mirror={mirror} panel={panel} /> : null;
}

function PanelRegion({ mirror, panel }: { mirror: SurfaceMirror; panel: Panel }) {
  return (
    <section
      className="flex min-w-0 flex-col gap-2"
      aria-label={PANEL_TITLES[panel]}
      data-panel={panel}
    >
      {panel === "toolbar" ? null : (
        <h3 className="text-xs font-medium text-muted-foreground">{PANEL_TITLES[panel]}</h3>
      )}
      <PanelSurfaces>
        <ViewsSurface mirror={mirror} surfaceId={panel} />
      </PanelSurfaces>
    </section>
  );
}

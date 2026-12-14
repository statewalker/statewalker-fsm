// @statewalker/fsm-process.view.react: React views of the FSM process engine.

export {
  BreakpointsPanel,
  DataPanel,
  type DebuggerHost,
  DebuggerHostContext,
  DebuggerPanel,
  type DebuggerPanelProps,
  debuggerComponents,
  debuggerRegistry,
  FlameChart,
  HeldEventsPanel,
  HistoryList,
  PANEL_TITLES,
  QueryConsole,
  RunToolbar,
  RunTree,
  StateChartPanel,
  useDebuggerMirror,
  WatchesPanel,
} from "./debugger/index.tsx";
export { Explorer, type ExplorerProps, explorerRegistry } from "./explorer.tsx";
export {
  type ExplorerHost,
  ExplorerHostContext,
  type RunConnection,
  transferFiles,
} from "./host.ts";
export {
  explorerComponents,
  ProcessLibrary,
  RunList,
  RunRequests,
  RunView,
} from "./panels.tsx";
export { StateChart, type StateChartProps } from "./state-chart.tsx";
// The React renderer of view-object surfaces (src/view-renderer, the local copy of
// statewalker-shared's shared-views-react, statewalker/statewalker-fsm#200).
export {
  bindable,
  type ComponentProps,
  ComponentRegistry,
  type ComponentSchema,
  createRegistry,
  type FileFunctions,
  SurfaceMirror,
  useSurfaceMirror,
  ViewsSurface,
  ViewsSurfaces,
} from "./view-renderer/index.ts";

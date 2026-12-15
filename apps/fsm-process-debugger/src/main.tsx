// The debugger's page: the engine runs in the page's Worker or on the host that served the page;
// the header picks a run or a process definition (from the explorer's surfaces), and the debugger
// shows its panels in F's layout (statewalker-root#618) or each panel in a tab of its own. Every panel is a surface of the
// engine's debugger; the panels of the tabs layout each have their own connection to the one
// Debug session, as panels in separate tabs or docks would.
import {
  connectEngine,
  type DebuggerTarget,
  EXPLORER_ACTIONS,
  EXPLORER_SURFACES,
  type LibraryProcess,
  locateEngine,
  type MoreInput,
  type DebuggerPanel as Panel,
  type RunListEntry,
  type RunsPage,
} from "@statewalker/fsm-process.core";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import {
  applyTheme,
  connectionHost,
  DebuggerHostContext,
  DebuggerPanel,
  ExplorerHostContext,
  PANEL_TITLES,
  RunRequests,
  readTheme,
  ThemeSelect,
  useDebuggerMirror,
} from "@statewalker/fsm-process.view.react";
import type { SurfaceMirror } from "@statewalker/fsm-process.view.react/views";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  type Layout,
  type Place,
  readPlace,
  targetOf,
  targetValue,
  writePlace,
} from "./targets.ts";

// The engine: in the page's Worker, or on the host that served the page (`locateEngine`).
const engine = connectEngine(
  await locateEngine(location.href),
  () => new Worker(new URL("./engine.worker.js", import.meta.url), { type: "module" }),
);
/** Each run's views, to answer its requests from the debugger. */
const runs = connectionHost(engine);
const explorer = new ClientStub("targets");
explorer.connect(engine.explorer());

/** Re-renders on every change of a client stub; returns a counter. */
function useClient(client: ClientStub) {
  const [n, setN] = useState(0);
  useEffect(() => client.onChange(() => setN((x) => x + 1)), [client]);
  return n;
}

/** The option that lists the next page of runs (the explorer's `more`). */
const MORE = "__more__";

function TargetSelect({
  value,
  onChange,
}: {
  value: DebuggerTarget | undefined;
  onChange(t: DebuggerTarget | undefined): void;
}) {
  useClient(explorer);
  const model = explorer.model(EXPLORER_SURFACES.runs) as {
    runs?: RunListEntry[];
    page?: RunsPage;
  };
  const runs = model.runs ?? [];
  const next = model.page?.next;
  // A target run older than the rows listed (from the URL) stays selectable.
  const target = value && "run" in value ? value.run : undefined;
  const missing = target !== undefined && !runs.some((r) => r.run === target) ? target : undefined;
  const processes = ((explorer.model("library") as { processes?: LibraryProcess[] }).processes ??
    []) as LibraryProcess[];
  return (
    <select
      aria-label="Target"
      value={targetValue(value)}
      onChange={(e) => {
        if (e.target.value !== MORE) return onChange(targetOf(e.target.value));
        if (next) {
          const context = { cursor: next } satisfies MoreInput;
          void explorer.run(EXPLORER_SURFACES.runs, { name: EXPLORER_ACTIONS.more, context });
        }
      }}
    >
      <option value="">Pick a run or a process…</option>
      <optgroup label="Runs">
        {runs.map((r) => (
          <option key={r.run} value={targetValue({ run: r.run })}>
            {r.process} {r.run} ({r.status})
          </option>
        ))}
        {missing !== undefined ? (
          <option value={targetValue({ run: missing })}>{missing}</option>
        ) : null}
        {next ? (
          <option value={MORE}>
            More runs… ({runs.length} of {model.page?.total})
          </option>
        ) : null}
      </optgroup>
      <optgroup label="Process definitions">
        {processes.map((p) => (
          <option key={p.name} value={targetValue({ process: p.name })}>
            {p.name} (definition)
          </option>
        ))}
      </optgroup>
    </select>
  );
}

/**
 * A debugger connection to `target` while the calling component is mounted: closed on unmount or
 * on a new target, on the engine's side too (its watch ends, its session is detached).
 */
function useConnection(target: DebuggerTarget): ClientStub | undefined {
  const key = JSON.stringify(target);
  const [client, setClient] = useState<ClientStub>();
  useEffect(() => {
    const port = engine.debugger(target);
    const c = new ClientStub(`debugger-${key}`);
    c.connect(port);
    setClient(c);
    return () => {
      c.close();
      port.close();
      setClient(undefined);
    };
  }, [key]);
  return client;
}

/** F's layout: the timeline on top; the run tree with the state chart, or the history, below
 * left; the data, watches, breakpoints, held events and console below right. */
function FLayout({ mirror, requests }: { mirror: SurfaceMirror; requests: ReactNode }) {
  const [tab, setTab] = useState<"states" | "log">("states");
  const panel = (name: Panel) => <DebuggerPanel mirror={mirror} panel={name} />;
  return (
    <div className="layout-f">
      <div className="f-top">{panel("timeline")}</div>
      <div className="f-bottom">
        <div className="f-left">
          <div role="tablist" className="f-tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "states"}
              onClick={() => setTab("states")}
            >
              States
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "log"}
              onClick={() => setTab("log")}
            >
              Event log
            </button>
          </div>
          {tab === "states" ? (
            <div className="f-states">
              {panel("tree")}
              {panel("chart")}
            </div>
          ) : (
            panel("history")
          )}
        </div>
        <div className="f-right">
          {requests}
          {panel("data")}
          {panel("watches")}
          {panel("breakpoints")}
          {panel("held")}
          {panel("console")}
        </div>
      </div>
    </div>
  );
}

/** The open requests of the live run shown, answerable here as in the explorer. */
function Requests({ client }: { client: ClientStub }) {
  const context = (client.model("toolbar") as { context?: { run?: string; live?: boolean } })
    .context;
  if (!context?.run || context.live !== true) return null;
  return (
    <ExplorerHostContext.Provider value={runs}>
      <RunRequests run={context.run} live requests={[]} />
    </ExplorerHostContext.Provider>
  );
}

const TAB_PANELS: Panel[] = [
  "timeline",
  "tree",
  "chart",
  "history",
  "data",
  "watches",
  "breakpoints",
  "held",
  "console",
];

/** A panel in a tab of its own, over its own connection to the Debug session. */
function AlonePanel({ target, panel }: { target: DebuggerTarget; panel: Panel }) {
  const client = useConnection(target);
  return client ? <DebuggerPanel key={client.clientId} client={client} panel={panel} /> : null;
}

/** Each panel in a tab of its own: what a workbench's tabs or docks do. */
function TabsLayout({ target, session }: { target: DebuggerTarget; session?: string }) {
  const [tab, setTab] = useState<Panel>("tree");
  // The tabs join the Debug session of the toolbar's connection (a definition has none).
  const joined: DebuggerTarget = "run" in target && session ? { run: target.run, session } : target;
  return (
    <div className="layout-tabs">
      <div role="tablist" className="panel-tabs">
        {TAB_PANELS.map((p) => (
          <button
            key={p}
            type="button"
            role="tab"
            aria-selected={tab === p}
            onClick={() => setTab(p)}
          >
            {PANEL_TITLES[p]}
          </button>
        ))}
      </div>
      <AlonePanel key={tab} target={joined} panel={tab} />
    </div>
  );
}

function Debugger({
  target,
  layout,
  open,
}: {
  target: DebuggerTarget;
  layout: Layout;
  open(t: DebuggerTarget): void;
}) {
  const client = useConnection(target);
  return client ? (
    <DebuggerBody
      key={client.clientId}
      client={client}
      target={target}
      layout={layout}
      open={open}
    />
  ) : null;
}

function DebuggerBody({
  client,
  target,
  layout,
  open,
}: {
  client: ClientStub;
  target: DebuggerTarget;
  layout: Layout;
  open(t: DebuggerTarget): void;
}) {
  const mirror = useDebuggerMirror(client);
  useClient(client);
  const session = (client.model("toolbar") as { context?: { session?: string } }).context?.session;
  const host = useMemo(() => ({ open }), [open]);
  if (!mirror) return null;
  return (
    <DebuggerHostContext.Provider value={host}>
      <div className="debugger">
        <div className="toolbar-row">
          <DebuggerPanel mirror={mirror} panel="toolbar" />
        </div>
        {layout === "f" ? (
          <FLayout mirror={mirror} requests={<Requests client={client} />} />
        ) : "run" in target && !session ? null : (
          <TabsLayout target={target} session={session} />
        )}
      </div>
    </DebuggerHostContext.Provider>
  );
}

function App() {
  const [place, setPlace] = useState<Place>(() => readPlace(location.hash));
  useEffect(() => {
    const onHash = () => setPlace(readPlace(location.hash));
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);
  const go = (next: Place) => {
    location.hash = writePlace(next);
    setPlace(next);
  };
  const open = useMemo(
    () => (t: DebuggerTarget) => go({ ...readPlace(location.hash), target: t }),
    // biome-ignore lint/correctness/useExhaustiveDependencies: go reads the current place
    [],
  );
  return (
    <div className="app">
      <header className="app-header">
        <strong>FSM process debugger</strong>
        <TargetSelect value={place.target} onChange={(t) => go({ ...place, target: t })} />
        <label>
          Layout{" "}
          <select
            aria-label="Layout"
            value={place.layout}
            onChange={(e) => go({ ...place, layout: e.target.value as Layout })}
          >
            <option value="f">F (default)</option>
            <option value="tabs">A panel per tab</option>
          </select>
        </label>
        <span className="flex-1" />
        <ThemeSelect />
      </header>
      {place.target ? (
        <Debugger
          key={JSON.stringify(place.target)}
          target={place.target}
          layout={place.layout}
          open={open}
        />
      ) : (
        <p className="empty">Pick a run to debug, or a process definition to explore and start.</p>
      )}
    </div>
  );
}

const root = document.getElementById("root");
// The theme before the first paint (no flash of the other one).
applyTheme(readTheme());
if (root) createRoot(root).render(<App />);

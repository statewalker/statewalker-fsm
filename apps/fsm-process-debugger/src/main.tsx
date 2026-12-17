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
} from "@statewalker/fsm.process";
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
} from "@statewalker/fsm.process.view-shadcn";
import {
  Empty,
  EmptyDescription,
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@statewalker/fsm.process.view-shadcn/ui";
import { ClientStub } from "@statewalker/webrun-views";
import type { SurfaceMirror } from "@statewalker/webrun-views-react";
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
    <NativeSelect
      aria-label="Target"
      className="max-w-[min(32rem,100%)]"
      value={targetValue(value)}
      onChange={(e) => {
        if (e.target.value !== MORE) return onChange(targetOf(e.target.value));
        if (next) {
          const context = { cursor: next } satisfies MoreInput;
          void explorer.run(EXPLORER_SURFACES.runs, { name: EXPLORER_ACTIONS.more, context });
        }
      }}
    >
      <NativeSelectOption value="">Pick a run or a process…</NativeSelectOption>
      <NativeSelectOptGroup label="Runs">
        {runs.map((r) => (
          <NativeSelectOption key={r.run} value={targetValue({ run: r.run })}>
            {r.process} {r.run} ({r.status})
          </NativeSelectOption>
        ))}
        {missing !== undefined ? (
          <NativeSelectOption value={targetValue({ run: missing })}>{missing}</NativeSelectOption>
        ) : null}
        {next ? (
          <NativeSelectOption value={MORE}>
            More runs… ({runs.length} of {model.page?.total})
          </NativeSelectOption>
        ) : null}
      </NativeSelectOptGroup>
      <NativeSelectOptGroup label="Process definitions">
        {processes.map((p) => (
          <NativeSelectOption key={p.name} value={targetValue({ process: p.name })}>
            {p.name} (definition)
          </NativeSelectOption>
        ))}
      </NativeSelectOptGroup>
    </NativeSelect>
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

/** Whether the page is narrower than 768 px: one surface at a time there. */
function useNarrow(): boolean {
  const query = "(max-width: 767px)";
  const [narrow, setNarrow] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const onChange = () => setNarrow(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return narrow;
}

/** The panels below the toolbar, in the order a narrow page offers them. */
const NARROW_PANELS: Panel[] = [
  "tree",
  "chart",
  "timeline",
  "history",
  "data",
  "watches",
  "breakpoints",
  "held",
  "console",
];

/** One panel at a time, picked from a list (below 768 px): the requests first when there are. */
function NarrowLayout({ mirror, requests }: { mirror: SurfaceMirror; requests: ReactNode }) {
  const [panel, setPanel] = useState<Panel>("tree");
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b p-2 [&>[data-slot=native-select-wrapper]]:w-full">
        <NativeSelect
          aria-label="Panel"
          className="w-full"
          value={panel}
          onChange={(e) => setPanel(e.target.value as Panel)}
        >
          {NARROW_PANELS.map((p) => (
            <NativeSelectOption key={p} value={p}>
              {PANEL_TITLES[p]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-3">
        {requests}
        <DebuggerPanel mirror={mirror} panel={panel} />
      </div>
    </div>
  );
}

/** F's layout: the timeline on top; the run tree with the state chart, or the history, below
 * left; the data, watches, breakpoints, held events and console below right. Below 768 px, one
 * panel at a time. */
function FLayout({ mirror, requests }: { mirror: SurfaceMirror; requests: ReactNode }) {
  const [tab, setTab] = useState<"states" | "log">("states");
  const narrow = useNarrow();
  const panel = (name: Panel) => <DebuggerPanel mirror={mirror} panel={name} />;
  if (narrow) return <NarrowLayout mirror={mirror} requests={requests} />;
  return (
    <ResizablePanelGroup orientation="vertical" className="min-h-0 flex-1">
      <ResizablePanel defaultSize="35%" minSize="80px">
        <div className="h-full overflow-auto p-3">{panel("timeline")}</div>
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel defaultSize="65%" minSize="160px">
        <ResizablePanelGroup orientation="horizontal">
          <ResizablePanel defaultSize="70%" minSize="320px">
            <Tabs
              value={tab}
              onValueChange={(v) => setTab(v as "states" | "log")}
              className="flex h-full min-h-0 flex-col"
            >
              <div className="border-b px-3 py-2">
                <TabsList>
                  {/* a click picks the tab too: Radix picks it on mousedown */}
                  <TabsTrigger value="states" onClick={() => setTab("states")}>
                    States
                  </TabsTrigger>
                  <TabsTrigger value="log" onClick={() => setTab("log")}>
                    Event log
                  </TabsTrigger>
                </TabsList>
              </div>
              <TabsContent value="states" className="mt-0 min-h-0 flex-1">
                <ResizablePanelGroup orientation="horizontal">
                  <ResizablePanel defaultSize="40%" minSize="160px">
                    <div className="h-full overflow-auto p-3">{panel("tree")}</div>
                  </ResizablePanel>
                  <ResizableHandle />
                  <ResizablePanel defaultSize="60%" minSize="200px">
                    <div className="h-full overflow-auto p-3">{panel("chart")}</div>
                  </ResizablePanel>
                </ResizablePanelGroup>
              </TabsContent>
              <TabsContent value="log" className="mt-0 min-h-0 flex-1 overflow-auto p-3">
                {panel("history")}
              </TabsContent>
            </Tabs>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="30%" minSize="240px">
            <div className="flex h-full min-h-0 flex-col gap-4 overflow-auto p-3">
              {requests}
              {panel("data")}
              <Separator />
              {panel("watches")}
              <Separator />
              {panel("breakpoints")}
              <Separator />
              {panel("held")}
              <Separator />
              {panel("console")}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </ResizablePanel>
    </ResizablePanelGroup>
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
    <Tabs
      value={tab}
      onValueChange={(v) => setTab(v as Panel)}
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="overflow-x-auto border-b px-3 py-2">
        <TabsList>
          {TAB_PANELS.map((p) => (
            <TabsTrigger key={p} value={p} onClick={() => setTab(p)}>
              {PANEL_TITLES[p]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      <TabsContent value={tab} className="mt-0 min-h-0 flex-1 overflow-auto p-3">
        <AlonePanel key={tab} target={joined} panel={tab} />
      </TabsContent>
    </Tabs>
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
  // The History list downloads an instance's files at an entry over the runs' connections (#360).
  const host = useMemo(() => ({ open, openArchive: runs.openArchive?.bind(runs) }), [open]);
  if (!mirror) return null;
  return (
    <DebuggerHostContext.Provider value={host}>
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="border-b px-3 py-2">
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
    <div className="flex h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-3 border-b px-3 py-2">
        <strong className="font-semibold">FSM process debugger</strong>
        <TargetSelect value={place.target} onChange={(t) => go({ ...place, target: t })} />
        <NativeSelect
          aria-label="Layout"
          className="max-md:hidden"
          value={place.layout}
          onChange={(e) => go({ ...place, layout: e.target.value as Layout })}
        >
          <NativeSelectOption value="f">Layout F (default)</NativeSelectOption>
          <NativeSelectOption value="tabs">A panel per tab</NativeSelectOption>
        </NativeSelect>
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
        <Empty>
          <EmptyDescription>
            Pick a run to debug, or a process definition to explore and start.
          </EmptyDescription>
        </Empty>
      )}
    </div>
  );
}

const root = document.getElementById("root");
// The theme before the first paint (no flash of the other one).
applyTheme(readTheme());
if (root) createRoot(root).render(<App />);

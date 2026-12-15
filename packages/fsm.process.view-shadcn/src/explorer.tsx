// The explorer: the library with its Start form, the runs, and one run, each a surface of the
// engine's explorer connection rendered by the panels registered with the view renderer (@statewalker/webrun-views-react).

import { EXPLORER_SURFACES } from "@statewalker/fsm.process";
import { cn } from "@statewalker/ui.view.shadcn";
import type { ClientStub } from "@statewalker/webrun-views";
import {
  type ComponentRegistry,
  createRegistry,
  PanelSurfaces,
  useSurfaceMirror,
  ViewsSurface,
} from "@statewalker/webrun-views-react";
import { ActivityIcon, LibraryIcon, ListIcon, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { type ExplorerHost, ExplorerHostContext } from "./host.ts";
import { explorerComponents } from "./panels.tsx";
import { ToggleGroup, ToggleGroupItem } from "./ui/toggle-group.tsx";

/** A registry with the basic components and the explorer's panels (over `base`). */
export function explorerRegistry(base: ComponentRegistry = createRegistry()): ComponentRegistry {
  return base.extend(explorerComponents);
}

export type ExplorerProps = {
  /** A client stub connected to the engine's explorer (`explorer.connect`). */
  client: ClientStub;
  /** How to reach a run's state views, to answer its requests. */
  host?: ExplorerHost;
  /** The components to render with (default: {@link explorerRegistry}). */
  registry?: ComponentRegistry;
};

/** The run surface's run id (none while no run is open). */
const shownRun = (client: ClientStub): string | undefined => {
  const model = client.model(EXPLORER_SURFACES.run) as { run?: { run?: unknown } } | undefined;
  const run = model?.run?.run;
  return typeof run === "string" ? run : undefined;
};

/**
 * Shows the Run pane when the run surface opens another run (an Open, or a Start the engine accepted):
 * on a narrow screen the explorer then shows it. A refused Start opens none, so its error stays in
 * view on the Library surface.
 */
function useFollowRun(client: ClientStub, setPane: (pane: Pane) => void) {
  useEffect(() => {
    let last = shownRun(client);
    return client.onChange((id) => {
      if (id !== EXPLORER_SURFACES.run) return;
      const run = shownRun(client);
      if (run && run !== last) setPane("run");
      last = run;
    });
  }, [client, setPane]);
}

/** The explorer's three surfaces, shown side by side, or one at a time below 768 px. */
type Pane = "library" | "runs" | "run";
const PANES: { pane: Pane; title: string; Icon: LucideIcon }[] = [
  { pane: "library", title: "Library", Icon: LibraryIcon },
  { pane: "runs", title: "Runs", Icon: ListIcon },
  { pane: "run", title: "Run", Icon: ActivityIcon },
];

export function Explorer({ client, host, registry }: ExplorerProps) {
  const mirror = useSurfaceMirror(client, { registry: registry ?? explorerRegistry() });
  const [pane, setPane] = useState<Pane>("library");
  useFollowRun(client, setPane);
  if (!mirror) return null;
  const shown = (p: Pane) => cn("min-w-0", pane !== p && "max-md:hidden");
  return (
    <ExplorerHostContext.Provider value={host}>
      <PanelSurfaces>
        <div className="flex min-h-0 flex-1 flex-col">
          <nav aria-label="Explorer surfaces" className="border-b p-1.5 md:hidden">
            <ToggleGroup
              type="single"
              variant="outline"
              className="w-full"
              value={pane}
              onValueChange={(v) => v && setPane(v as Pane)}
            >
              {PANES.map(({ pane: p, title, Icon }) => (
                <ToggleGroupItem key={p} value={p} className="flex-1" onClick={() => setPane(p)}>
                  <Icon data-icon="inline-start" />
                  {title}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </nav>
          <div className="grid flex-1 grid-cols-1 md:grid-cols-[minmax(14rem,1fr)_minmax(20rem,2fr)] xl:grid-cols-[minmax(14rem,1fr)_minmax(24rem,2fr)_minmax(24rem,2fr)]">
            <aside className={cn(shown("library"), "flex flex-col gap-6 p-4")} aria-label="Library">
              <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.library} />
              <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.start} />
            </aside>
            <section
              className={cn(shown("runs"), "overflow-x-auto p-4 md:border-l")}
              aria-label="Runs"
            >
              <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.runs} />
            </section>
            <main
              className={cn(
                shown("run"),
                "p-4 md:col-span-2 md:border-t xl:col-span-1 xl:border-t-0 xl:border-l",
              )}
              aria-label="Run"
            >
              <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.run} />
            </main>
          </div>
        </div>
      </PanelSurfaces>
    </ExplorerHostContext.Provider>
  );
}

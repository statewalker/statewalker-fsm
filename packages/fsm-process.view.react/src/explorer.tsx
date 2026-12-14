// The explorer: the library with its Start form, the runs, and one run, each a surface of the
// engine's explorer connection rendered by the panels registered with the view renderer (src/view-renderer).

import { EXPLORER_SURFACES } from "@statewalker/fsm-process.core";
import type { ClientStub } from "@statewalker/fsm-process.core/views";
import { type ExplorerHost, ExplorerHostContext } from "./host.ts";
import { explorerComponents } from "./panels.tsx";
import {
  type ComponentRegistry,
  createRegistry,
  useSurfaceMirror,
  ViewsSurface,
} from "./view-renderer/index.ts";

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

export function Explorer({ client, host, registry }: ExplorerProps) {
  const mirror = useSurfaceMirror(client, { registry: registry ?? explorerRegistry() });
  if (!mirror) return null;
  return (
    <ExplorerHostContext.Provider value={host}>
      <div className="fsm-explorer">
        <aside className="fsm-explorer-library" aria-label="Library">
          <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.library} />
          <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.start} />
        </aside>
        <section className="fsm-explorer-runs" aria-label="Runs">
          <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.runs} />
        </section>
        <main className="fsm-explorer-run" aria-label="Run">
          <ViewsSurface mirror={mirror} surfaceId={EXPLORER_SURFACES.run} />
        </main>
      </div>
    </ExplorerHostContext.Provider>
  );
}

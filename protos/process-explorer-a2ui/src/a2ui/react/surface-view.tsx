// PROTOTYPE React binding of a surface: renders its components from "root" down, through the
// catalog. Each component subscribes on its own and is memoised, so an updateComponents message
// re-renders only the components it replaced.

import {
  createContext,
  memo,
  type ReactNode,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";
import type { ActionDef, ClientAction, Component } from "../protocol";
import { getPath, resolveContext, type Surface, type SurfaceStore } from "../surface-store";
import { catalog } from "./catalog";

export interface SurfaceContext {
  store: SurfaceStore;
  surface: Surface;
  sendAction(a: ClientAction): void;
}

const Ctx = createContext<SurfaceContext | null>(null);

export function useSurface() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("outside a surface");
  return ctx;
}

/** Send `def` with its context bindings resolved, plus what the control adds (`value`, `key`…). */
export function useAct(sourceComponentId?: string) {
  const { surface, sendAction } = useSurface();
  return useCallback(
    (def: ActionDef | undefined, extra?: Record<string, unknown>) => {
      if (!def) return;
      const context = { ...resolveContext(def.context, surface.data), ...extra };
      sendAction({ action: { surfaceId: surface.id, name: def.name, sourceComponentId, context } });
    },
    [surface, sendAction, sourceComponentId],
  );
}

/** A value bound to the surface's data model (`{ path }`), read and written locally. */
export function useBinding(path: string): [unknown, (v: unknown) => void] {
  const { store, surface } = useSurface();
  const value = useSyncExternalStore(
    (fn) => store.subscribeSurface(surface, fn),
    () => getPath(surface.data, path),
  );
  return [value, (v) => store.setData(surface, path, v)];
}

export interface RenderProps {
  def: Component;
  /** Render a child by id. */
  child(id: unknown): ReactNode;
}

export const Node = memo(function Node({ id }: { id: string }) {
  const { store, surface } = useSurface();
  const def = useSyncExternalStore(
    (fn) => store.subscribeSurface(surface, fn),
    () => surface.components.get(id),
  );
  if (!def) return null;
  const Render = catalog[def.component];
  if (!Render)
    return <span className="text-destructive text-xs">Unknown component {def.component}</span>;
  return <Render def={def} child={renderChild} />;
});

const renderChild = (id: unknown) => (typeof id === "string" ? <Node key={id} id={id} /> : null);

export function SurfaceView({ store, surface, sendAction }: SurfaceContext) {
  return (
    <Ctx.Provider value={{ store, surface, sendAction }}>
      <Node id="root" />
    </Ctx.Provider>
  );
}

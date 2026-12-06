// PROTOTYPE view side of the protocol: applies server messages to surfaces, holds each surface's
// data model, and notifies subscribers. Framework-free; src/a2ui/react binds it to React.

import type { Component, ServerMessage } from "./protocol";

export interface Surface {
  id: string;
  slot: string;
  title?: string;
  components: Map<string, Component>;
  data: Record<string, unknown>;
  listeners: Set<() => void>;
}

const segments = (path: string) => path.split("/").filter(Boolean);

export function getPath(data: unknown, path: string): unknown {
  let cur = data;
  for (const s of segments(path)) cur = (cur as Record<string, unknown> | undefined)?.[s];
  return cur;
}

function setPath(data: Record<string, unknown>, path: string, value: unknown) {
  const parts = segments(path);
  const last = parts.pop();
  if (!last) return;
  let cur = data;
  for (const s of parts) {
    cur[s] ??= {};
    cur = cur[s] as Record<string, unknown>;
  }
  cur[last] = value;
}

export class SurfaceStore {
  private surfaces = new Map<string, Surface>();
  private list: Surface[] = [];
  private listeners = new Set<() => void>();

  apply(msg: ServerMessage) {
    if ("createSurface" in msg) {
      const { surfaceId, slot, title } = msg.createSurface;
      this.surfaces.set(surfaceId, {
        id: surfaceId,
        slot,
        title,
        components: new Map(),
        data: {},
        listeners: new Set(),
      });
      this.listChanged();
    } else if ("deleteSurface" in msg) {
      this.surfaces.delete(msg.deleteSurface.surfaceId);
      this.listChanged();
    } else if ("updateComponents" in msg) {
      const s = this.surfaces.get(msg.updateComponents.surfaceId);
      if (!s) return;
      for (const c of msg.updateComponents.components) s.components.set(c.id, c);
      this.notify(s);
    } else if ("updateDataModel" in msg) {
      const s = this.surfaces.get(msg.updateDataModel.surfaceId);
      if (!s) return;
      this.setData(s, msg.updateDataModel.path, msg.updateDataModel.value);
    }
  }

  /** A local write (an input bound to the data model): nothing is sent to the backend. */
  setData(s: Surface, path: string, value: unknown) {
    setPath(s.data, path, value);
    s.data = { ...s.data }; // new snapshot for subscribers
    this.notify(s);
  }

  get(surfaceId: string) {
    return this.surfaces.get(surfaceId);
  }

  all() {
    return this.list;
  }

  subscribe(fn: () => void) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  subscribeSurface(s: Surface, fn: () => void) {
    s.listeners.add(fn);
    return () => s.listeners.delete(fn);
  }

  private notify(s: Surface) {
    for (const fn of s.listeners) fn();
  }

  private listChanged() {
    this.list = [...this.surfaces.values()];
    for (const fn of this.listeners) fn();
  }
}

/** Replace `{ path }` bindings in an action context with the surface's current values. */
export function resolveContext(
  context: Record<string, unknown> | undefined,
  data: unknown,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(context ?? {})) {
    const isBinding =
      typeof v === "object" &&
      v !== null &&
      typeof (v as { path?: unknown }).path === "string" &&
      Object.keys(v).length === 1;
    out[k] = isBinding ? getPath(data, (v as { path: string }).path) : v;
  }
  return out;
}

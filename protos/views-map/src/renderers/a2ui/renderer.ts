// PROTOTYPE - throwaway. A small vanilla-DOM A2UI renderer: it knows surfaces, components and data
// models only (through A2uiConnection), never the objects or their classes. Components come from
// a catalog; bound properties (`{ path }`) are read from the surface's data model, inputs report
// writes back (two-way binding), buttons send A2UI actions.

import {
  type A2uiConnection,
  type ActionDef,
  type Component,
  getPath,
  isBinding,
  type Json,
} from "../../views/index.ts";

export interface RenderContext {
  surfaceId: string;
  /** A literal, or the value a binding points at. */
  resolve(value: unknown): unknown;
  /** A two-way binding report: the user changed the value at `path`. */
  write(path: string, value: unknown): void;
  action(def: ActionDef, componentId: string): void;
  /** The element of another component of the surface. */
  child(id: string): HTMLElement;
}

export interface Rendered {
  el: HTMLElement;
  update(component: Component, ctx: RenderContext): void;
  dispose?(): void;
}

export type CatalogEntry = (component: Component, ctx: RenderContext) => Rendered;
export type Catalog = Record<string, CatalogEntry>;

interface SurfaceView {
  el: HTMLElement;
  rendered: Map<string, { type: string; r: Rendered }>;
  model: Json;
}

export class A2uiRenderer {
  private readonly views = new Map<string, SurfaceView>();

  constructor(
    private readonly container: HTMLElement,
    private readonly connection: A2uiConnection,
    private readonly catalog: Catalog,
  ) {
    connection.onChange((id, change) => {
      if (change === "deleted") this.remove(id);
      else this.render(id);
    });
    for (const id of connection.surfaces.keys()) this.render(id);
  }

  private remove(id: string) {
    const v = this.views.get(id);
    if (!v) return;
    for (const { r } of v.rendered.values()) r.dispose?.();
    v.el.remove();
    this.views.delete(id);
  }

  private render(surfaceId: string) {
    const surface = this.connection.surfaces.get(surfaceId);
    if (!surface) return;
    let view = this.views.get(surfaceId);
    if (!view) {
      const el = document.createElement("div");
      el.className = "a2ui-surface";
      el.dataset.surface = surfaceId;
      this.container.append(el);
      view = { el, rendered: new Map(), model: {} };
      this.views.set(surfaceId, view);
    }
    view.model = this.connection.model(surfaceId);
    const v = view;
    const ctx: RenderContext = {
      surfaceId,
      resolve: (value) => (isBinding(value) ? getPath(v.model, value.path) : value),
      write: (path, value) => {
        this.connection.write(surfaceId, path, value);
      },
      action: (def, componentId) => {
        const context: Json = {};
        for (const [k, x] of Object.entries(def.context ?? {})) context[k] = ctx.resolve(x);
        this.connection.action(surfaceId, def.name, context, componentId);
      },
      child: (id) => this.element(v, surface.components, id, ctx),
    };
    // drop components that are gone or changed type
    for (const [id, entry] of v.rendered) {
      const c = surface.components.get(id);
      if (!c || c.component !== entry.type) {
        entry.r.dispose?.();
        v.rendered.delete(id);
      }
    }
    if (!surface.components.has("root")) return;
    const root = this.element(v, surface.components, "root", ctx);
    if (root.parentElement !== v.el) v.el.replaceChildren(root);
    for (const [id, entry] of v.rendered) {
      const c = surface.components.get(id);
      if (c) entry.r.update(c, ctx);
    }
  }

  private element(
    v: SurfaceView,
    components: Map<string, Component>,
    id: string,
    ctx: RenderContext,
  ): HTMLElement {
    const existing = v.rendered.get(id);
    if (existing) return existing.r.el;
    const c = components.get(id);
    const make = c && this.catalog[c.component];
    if (!c || !make) {
      const el = document.createElement("div");
      el.className = "error";
      el.textContent = c ? `unknown component ${c.component}` : `missing ${id}`;
      return el;
    }
    const r = make(c, ctx);
    v.rendered.set(id, { type: c.component, r });
    return r.el;
  }
}

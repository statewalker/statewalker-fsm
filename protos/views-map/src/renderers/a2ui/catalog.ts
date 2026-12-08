// PROTOTYPE - throwaway. The A2UI catalog: standard components (Text, Row, Column, Card,
// TextField, Button) and the custom `Map` (Leaflet, through the shared map widget).

import type { LatLng, MapViewState, Marker } from "../../app/types.ts";
import type { ActionDef, Component } from "../../views/index.ts";
import { createMapWidget } from "../map-widget.ts";
import type { Catalog, RenderContext, Rendered } from "./renderer.ts";

const text = (v: unknown) =>
  v === undefined || v === null ? "" : typeof v === "string" ? v : JSON.stringify(v);

const container =
  (className: string): Catalog[string] =>
  () => {
    const el = document.createElement("div");
    el.className = className;
    return {
      el,
      update(c: Component, ctx: RenderContext) {
        const ids = (c.children as string[] | undefined) ?? (c.child ? [c.child as string] : []);
        const kids = ids.map((id) => ctx.child(id));
        if (kids.length !== el.children.length || kids.some((k, i) => el.children[i] !== k)) {
          el.replaceChildren(...kids);
        }
      },
    };
  };

export const catalog: Catalog = {
  Column: container("col"),
  Row: container("row"),
  Card: container("card"),

  Text: (c) => {
    const el = document.createElement(c.variant === "h3" ? "h3" : "div");
    if (c.variant === "error") el.className = "a2ui-error";
    if (c.variant === "caption") el.className = "caption";
    return {
      el,
      update(c, ctx) {
        const t = text(ctx.resolve(c.text));
        if (el.textContent !== t) el.textContent = t;
        if (c.variant === "error") el.className = t ? "refusal" : "";
      },
    };
  },

  TextField: (c, ctx) => {
    const el = document.createElement("label");
    el.className = "field";
    const caption = document.createElement("span");
    const input =
      c.textFieldType === "longText"
        ? document.createElement("textarea")
        : document.createElement("input");
    el.append(caption, input);
    input.addEventListener("input", () => {
      const binding = c.value as { path?: string };
      if (!binding?.path) return;
      const raw = input.value;
      const numeric = c.textFieldType === "number";
      const value =
        numeric && raw.trim() !== "" && String(Number(raw)) === raw.trim() ? Number(raw) : raw;
      ctx.write(binding.path, value);
    });
    return {
      el,
      update(c, ctx) {
        caption.textContent = text(ctx.resolve(c.label));
        const v = text(ctx.resolve(c.value));
        if (input.value !== v) input.value = v;
      },
    };
  },

  Button: (c, ctx) => {
    const el = document.createElement("button");
    el.type = "button";
    el.addEventListener("click", () => {
      if (current.action) ctx.action(current.action as ActionDef, current.id);
    });
    let current = c;
    return {
      el,
      update(c, ctx) {
        current = c;
        const child = c.child ? ctx.child(c.child as string) : undefined;
        if (child && el.firstChild !== child) el.replaceChildren(child);
        const enabled = c.enabled === undefined ? true : ctx.resolve(c.enabled) !== false;
        el.disabled = !enabled;
      },
    };
  },

  /** Custom: `view`, `picked` (two-way, bound), `markers` (bound). */
  Map: (c, ctx): Rendered => {
    const el = document.createElement("div");
    el.className = "map";
    let current = c;
    const path = (prop: string) => (current[prop] as { path?: string } | undefined)?.path;
    const widget = createMapWidget(el, {
      onView: (v) => {
        const p = path("view");
        if (p) ctx.write(p, v);
      },
      onPick: (point) => {
        const p = path("picked");
        if (p) ctx.write(p, point);
      },
    });
    return {
      el,
      update(c, ctx) {
        current = c;
        widget.setShared(ctx.resolve(c.view) as MapViewState);
        widget.setPicked(ctx.resolve(c.picked) as LatLng | null);
        widget.setMarkers(ctx.resolve(c.markers) as Marker[]);
      },
      dispose: () => widget.destroy(),
    };
  },
};

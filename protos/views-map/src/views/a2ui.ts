// PROTOTYPE - throwaway. A2UI v0.9-shaped messages (trimmed), the conventions this prototype adds,
// and the projection of an object onto a surface.
//
//   server → client  createSurface · updateComponents · updateDataModel · deleteSurface
//                    + writeResult · actionResult · snapshotEnd            (extensions)
//   client → server  action (+ actionId, version)                          (A2UI, extended)
//                    + hello · updateDataModel (two-way binding report)    (extensions)
//
// Conventions: one surface per object (surfaceId = object id); `createSurface.objectType` names
// the object's class; the surface's data model is the object's JSON, so `/fields/<f>/value` is a
// field's value, `/actions/<a>/enabled` an action's state, `/data/...` the display data, and
// `/version` the object's version. Every `updateDataModel` from the server carries the hub's
// `seq` (the client sets `/version` to it) and the writer (`by`, `writeId`).

import type { Json } from "./observable.ts";
import type { FieldSchema } from "./schema.ts";
import type { ActionResult, WriteResult } from "./view-object.ts";

export interface Binding {
  path: string;
}

export const isBinding = (v: unknown): v is Binding =>
  typeof v === "object" &&
  v !== null &&
  typeof (v as Binding).path === "string" &&
  Object.keys(v).length === 1;

export interface ActionDef {
  name: string;
  context?: Json;
}

export interface Component {
  id: string;
  component: string;
  [prop: string]: unknown;
}

export type ServerMessage =
  | { createSurface: { surfaceId: string; slot: string; title?: string; objectType?: string } }
  | { updateComponents: { surfaceId: string; components: Component[] } }
  | {
      updateDataModel: {
        surfaceId: string;
        path: string;
        value: unknown;
        seq?: number;
        by?: string;
        writeId?: number;
      };
    }
  | { deleteSurface: { surfaceId: string } }
  | { writeResult: { writeId: number } & WriteResult }
  | { actionResult: { actionId: number; surfaceId: string; name: string } & ActionResult }
  | { snapshotEnd: { seq: number } };

export type ClientMessage =
  | { hello: { clientId: string } }
  | { updateDataModel: { surfaceId: string; path: string; value: unknown; writeId: number } }
  | {
      action: {
        surfaceId: string;
        name: string;
        sourceComponentId?: string;
        context: Json;
        actionId: number;
        /** The object version the surface showed. */
        version: number;
      };
    };

/** type → the components of an object of that type (from its JSON). Root id "root". */
export type Projection = (object: Json) => Component[];

/** Components for any object: its data as label/value rows, a text field per field, a button
 * per action. Types without a projection of their own get this one. */
export function defaultProjection(object: Json): Component[] {
  const out: Component[] = [];
  const children: string[] = [];
  const add = (c: Component) => {
    out.push(c);
    return c.id;
  };
  if (object.title) {
    children.push(add({ id: "title", component: "Text", text: object.title, variant: "h3" }));
  }
  for (const key of Object.keys((object.data as Json) ?? {})) {
    add({ id: `data-${key}-label`, component: "Text", text: key, variant: "caption" });
    add({ id: `data-${key}-value`, component: "Text", text: { path: `/data/${key}` } });
    children.push(
      add({
        id: `data-${key}`,
        component: "Row",
        children: [`data-${key}-label`, `data-${key}-value`],
      }),
    );
  }
  const fields = (object.fields as Record<string, Json>) ?? {};
  for (const [name, f] of Object.entries(fields)) {
    const schema = (f.schema as FieldSchema) ?? {};
    const textFieldType =
      schema.type === "number" || schema.type === "integer"
        ? "number"
        : schema["x-widget"] === "textarea"
          ? "longText"
          : "shortText";
    children.push(
      add({
        id: `field-${name}`,
        component: "TextField",
        label: (f.label as string) || name,
        value: { path: `/fields/${name}/value` },
        textFieldType,
      }),
    );
    children.push(
      add({
        id: `field-${name}-error`,
        component: "Text",
        text: { path: `/fields/${name}/error` },
        variant: "error",
      }),
    );
  }
  const buttons: string[] = [];
  for (const [name, a] of Object.entries((object.actions as Record<string, Json>) ?? {})) {
    add({ id: `action-${name}-label`, component: "Text", text: a.label as string });
    buttons.push(
      add({
        id: `action-${name}`,
        component: "Button",
        child: `action-${name}-label`,
        enabled: { path: `/actions/${name}/enabled` },
        action: { name },
      }),
    );
  }
  if (buttons.length) children.push(add({ id: "actions", component: "Row", children: buttons }));
  for (const name of Object.keys((object.actions as Json) ?? {})) {
    children.push(
      add({
        id: `action-${name}-error`,
        component: "Text",
        text: { path: `/actions/${name}/error` },
        variant: "error",
      }),
    );
  }
  return [
    { id: "root", component: "Card", child: "body" },
    { id: "body", component: "Column", children },
    ...out,
  ];
}

// ---- JSON pointer-ish paths ("/a/b"; "/" is the whole model) ----------------------------------

const parts = (path: string) => path.split("/").filter(Boolean);

export function getPath(model: unknown, path: string): unknown {
  let cur = model;
  for (const p of parts(path)) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Json)[p];
  }
  return cur;
}

/** Returns the new model (the same object, changed in place, unless `path` is "/"). */
export function setPath(model: Json, path: string, value: unknown): Json {
  const ps = parts(path);
  if (!ps.length) return structuredClone(value) as Json;
  let cur = model;
  for (const p of ps.slice(0, -1)) {
    if (cur[p] === null || typeof cur[p] !== "object") cur[p] = {};
    cur = cur[p] as Json;
  }
  cur[ps[ps.length - 1]] = structuredClone(value);
  return model;
}

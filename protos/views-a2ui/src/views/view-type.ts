// PROTOTYPE - throwaway. How a view type declares its serialized form, compatible with A2UI:
// the components of its surface, which data-model paths show (and accept writes to) which
// fields, the read-only data the components bind to, and which A2UI events run which actions.
// The hub never reads this; the A2UI server stub does, and nothing else: subscribers only ever
// see the result.

import {
  type A2uiComponent,
  type Binding,
  bind,
  type FunctionCall,
  PROFILE,
  type SurfaceProfile,
  VERSION_PATH,
} from "./a2ui.ts";
import type { Json } from "./observable.ts";
import type { FieldSchema } from "./schema.ts";
import type { FieldPolicy, ViewObject } from "./view-object.ts";

export interface A2uiForm<T extends ViewObject = ViewObject> {
  /** The surface's components (A2UI 1.0, the root's id "root"). Re-run when the object changes
   * other than through a field write; only a changed result is sent. */
  components(object: T): A2uiComponent[];
  /** Data-model path → field name. The field's value is shown there, and a subscriber may write
   * exactly these paths (whole values: a write below a path is refused, which keeps values like
   * a map's center and zoom atomic). */
  fields: Readonly<Record<string, string>>;
  /** Read-only data for the components to bind to (besides the fields and /meta). */
  data?(object: T): Json;
  /** A2UI event name → action name (default: an event runs the action of its name). */
  events?: Readonly<Record<string, string>>;
}

export interface ViewType<T extends ViewObject = ViewObject> {
  /** The object's `type`. */
  readonly type: string;
  /** A fresh object (restore rebuilds objects through it). */
  create(id: string): T;
  readonly a2ui: A2uiForm<T>;
}

// biome-ignore lint/suspicious/noExplicitAny: a registry of view types of any object class
export type ViewTypes = Readonly<Record<string, ViewType<any>>>;

export function defineViewType<T extends ViewObject>(def: ViewType<T>): ViewType<T> {
  return def;
}

// ---- what the server stub derives from a declaration -------------------------------------------

/** The surface's data model: the read-only data, each field at its path, the version at /meta. */
export function surfaceDataModel<T extends ViewObject>(form: A2uiForm<T>, object: T): Json {
  const model: Json = structuredClone(form.data?.(object) ?? {});
  for (const [path, field] of Object.entries(form.fields)) {
    setIn(model, path, object.fields[field]?.value ?? null);
  }
  setIn(model, VERSION_PATH, object.version);
  return model;
}

/** createSurface.metadata.extensions.sw_views: the policy of each writable path. */
export function surfaceProfile<T extends ViewObject>(form: A2uiForm<T>, object: T) {
  const policies: Record<string, FieldPolicy> = {};
  for (const [path, field] of Object.entries(form.fields)) {
    const f = object.fields[field];
    if (f) policies[path] = f.policy;
  }
  const profile: SurfaceProfile = { policies, versionPath: VERSION_PATH };
  return { extensions: { [PROFILE]: profile } };
}

export function fieldAt<T extends ViewObject>(form: A2uiForm<T>, path: string) {
  const norm = `/${path.split("/").filter(Boolean).join("/")}`;
  return Object.hasOwn(form.fields, norm) ? form.fields[norm] : undefined;
}

export function pathOf<T extends ViewObject>(form: A2uiForm<T>, field: string) {
  return Object.entries(form.fields).find(([, f]) => f === field)?.[0];
}

export function actionFor<T extends ViewObject>(form: A2uiForm<T>, object: T, event: string) {
  if (form.events) return Object.hasOwn(form.events, event) ? form.events[event] : undefined;
  return Object.hasOwn(object.actions, event) ? event : undefined;
}

function setIn(model: Json, path: string, value: unknown) {
  const ps = path.split("/").filter(Boolean);
  let cur = model;
  for (const p of ps.slice(0, -1)) {
    if (cur[p] === null || typeof cur[p] !== "object") cur[p] = {};
    cur = cur[p] as Json;
  }
  cur[ps[ps.length - 1]] = structuredClone(value);
}

// ---- builders for A2UI 1.0 basic-catalog components ----------------------------------------------

type Props = Record<string, unknown>;
const c = (id: string, component: string, props: Props): A2uiComponent => ({
  id,
  component,
  ...props,
});

export const ui = {
  card: (id: string, child: string) => c(id, "Card", { child }),
  column: (id: string, children: string[]) => c(id, "Column", { children }),
  row: (id: string, children: string[]) => c(id, "Row", { children }),
  /** Text is Markdown in A2UI 1.0 (headings with `##`). */
  text: (id: string, text: string | Binding | FunctionCall, props: Props = {}) =>
    c(id, "Text", { text, ...props }),
  /** A caption the renderers show as an error/notice line (a hint in component metadata). */
  notice: (id: string, path: string) =>
    c(id, "Text", {
      text: bind(path),
      variant: "caption",
      metadata: { extensions: { [PROFILE]: { tone: "error" } } },
    }),
  /** A TextField bound to a field's path, its schema turned into A2UI `checks`. */
  textField: (
    id: string,
    path: string,
    label: string,
    schema: FieldSchema,
    opts: { required?: boolean; long?: boolean; placeholder?: string } = {},
  ) =>
    c(id, "TextField", {
      label,
      value: bind(path),
      variant: opts.long
        ? "longText"
        : schema.type === "number" || schema.type === "integer"
          ? "number"
          : "shortText",
      ...(opts.placeholder ? { placeholder: opts.placeholder } : {}),
      checks: checksFor(path, label, schema, opts.required),
    }),
  /** A Button with its label child; the event carries the object version it was pressed on. */
  button: (id: string, label: string, event: string, opts: { primary?: boolean } = {}) => [
    c(id, "Button", {
      child: `${id}Label`,
      variant: opts.primary ? "primary" : "default",
      action: { event: { name: event, context: { base: bind(VERSION_PATH) } } },
    }),
    c(`${id}Label`, "Text", { text: label }),
  ],
};

/** A field's schema as A2UI 1.0 checks (`required`, `numeric`, `length`): what a renderer shows
 * as validation, and what an agent reads as the field's schema. */
export function checksFor(path: string, label: string, schema: FieldSchema, required?: boolean) {
  const value = bind(path);
  const checks: Props[] = [];
  if (required) {
    checks.push({
      condition: { "@call": "required", args: { value } },
      message: `${label} is required`,
    });
  }
  if (schema.type === "number" || schema.type === "integer") {
    const args: Props = { value };
    if (schema.minimum !== undefined) args.min = schema.minimum;
    if (schema.maximum !== undefined) args.max = schema.maximum;
    if ("min" in args || "max" in args) {
      checks.push({
        condition: { "@call": "numeric", args },
        message: `${label} must be a number from ${schema.minimum} to ${schema.maximum}`,
      });
    }
  }
  if (schema.type === "string" && (schema.minLength || schema.maxLength)) {
    const args: Props = { value };
    if (schema.minLength) args.min = schema.minLength;
    if (schema.maxLength) args.max = schema.maxLength;
    checks.push({
      condition: { "@call": "length", args },
      message: `${label} must be at most ${schema.maxLength} characters`,
    });
  }
  return checks;
}

/** The form of objects whose type declares none: data as captions, a TextField per field, a
 * Button per action. */
export const genericForm: A2uiForm = {
  fields: {},
  components(object) {
    const out: A2uiComponent[] = [];
    const children: string[] = [];
    if (object.title) {
      children.push("title");
      out.push(ui.text("title", `## ${object.title}`));
    }
    for (const key of Object.keys(object.data)) {
      children.push(`data_${key}`);
      out.push(ui.text(`data_${key}`, bind(`/data/${key}`)));
    }
    for (const [name, f] of Object.entries(object.fields)) {
      children.push(`field_${name}`);
      out.push(ui.textField(`field_${name}`, `/fields/${name}`, f.label, f.schema));
    }
    const buttons = Object.values(object.actions).map((a) => `action_${a.name}`);
    for (const a of Object.values(object.actions))
      out.push(...ui.button(`action_${a.name}`, a.label, a.name));
    if (buttons.length) {
      children.push("actions");
      out.push(ui.row("actions", buttons));
    }
    return [ui.card("root", "body"), ui.column("body", children), ...out];
  },
};

/** The generic form's field paths for an object (`/fields/<name>`). */
export function genericFormFor(object: ViewObject): A2uiForm {
  return {
    ...genericForm,
    fields: Object.fromEntries(Object.keys(object.fields).map((f) => [`/fields/${f}`, f])),
    data: (o) => ({ data: o.data }),
  };
}

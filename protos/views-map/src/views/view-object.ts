// PROTOTYPE - throwaway. UI objects: reactive, serializable data with fields users fill and actions
// users run. An object does not know who shows it; its `_backend` (the hub on the server, a client
// stub elsewhere) decides what `field.set` and `action.run` do.

import { type Json, Observable } from "./observable.ts";
import type { FieldSchema } from "./schema.ts";

export type WriteRefusal = "gone" | "not-writable";
export type WriteResult =
  | { accepted: true; seq: number }
  | { accepted: false; refusal: WriteRefusal; detail?: string };

export type ActionRefusal = "stale" | "invalid" | "disabled" | "gone" | "unhandled";
export type ActionResult =
  | { accepted: true; seq: number }
  | { accepted: false; refusal: ActionRefusal; detail?: string };

/** What a field write or an action run goes through. */
export interface ViewBackend {
  setField(objectId: string, field: string, value: unknown): Promise<WriteResult>;
  /** `base` is the object version the caller saw. */
  runAction(objectId: string, action: string, input: Json, base: number): Promise<ActionResult>;
}

/** A value users edit. Drafts: no version check, last writer wins (server order). */
export class Field extends Observable {
  name = "";
  label = "";
  schema: FieldSchema = {};
  value: unknown = null;
  /** The hub sequence number of the write that set `value`, and its writer. */
  seq = 0;
  by = "";
  /** The schema check of `value` (computed by the hub on each write). */
  error = "";
  _owner?: ViewObject;

  set(value: unknown): Promise<WriteResult> {
    const owner = this._owner;
    const backend = owner?._backend;
    if (!owner || !backend) {
      if (this.assign({ value })) this.notify();
      return Promise.resolve({ accepted: true, seq: this.seq });
    }
    return backend.setField(owner.id, this.name, value);
  }
}

export type ActionStatus = "idle" | "running" | "done" | "failed";

/** A button, a menu item, a command. `status` and `error` describe the last run made through
 * this copy of the object: a client stub keeps them local, so a refusal reaches only its sender. */
export class Action extends Observable {
  name = "";
  label = "";
  enabled = true;
  status: ActionStatus = "idle";
  error = "";
  _owner?: ViewObject;

  run(input: Json = {}): Promise<ActionResult> {
    const owner = this._owner;
    const backend = owner?._backend;
    if (!owner || !backend) return Promise.resolve({ accepted: false, refusal: "unhandled" });
    return backend.runAction(owner.id, this.name, input, owner.version);
  }
}

export class ViewObject extends Observable {
  id: string;
  /** The class name renderers map to components. */
  type = "ViewObject";
  /** The hub sequence number of the last change to this object. */
  version = 0;
  title = "";
  /** Data to show (read-only for users). */
  data: Json = {};
  fields: Record<string, Field> = {};
  actions: Record<string, Action> = {};
  _backend?: ViewBackend;

  constructor(id = "") {
    super();
    this.id = id;
  }

  protected addField(name: string, schema: FieldSchema, value: unknown = null): Field {
    const f = new Field();
    f.assign({ name, label: schema.title ?? name, schema, value });
    f._owner = this;
    this.fields[name] = f;
    return f;
  }

  protected addAction(name: string, label: string, enabled = true): Action {
    const a = new Action();
    a.assign({ name, label, enabled });
    a._owner = this;
    this.actions[name] = a;
    return a;
  }

  override assign(obj: Json): boolean {
    const { fields, actions, ...rest } = obj;
    let changed = super.assign(rest);
    if (fields && typeof fields === "object") {
      changed = syncChildren(this, this.fields, fields as Record<string, Json>, Field) || changed;
    }
    if (actions && typeof actions === "object") {
      changed =
        syncChildren(this, this.actions, actions as Record<string, Json>, Action) || changed;
    }
    return changed;
  }
}

function syncChildren<T extends Field | Action>(
  owner: ViewObject,
  target: Record<string, T>,
  json: Record<string, Json>,
  Cls: new () => T,
): boolean {
  let changed = false;
  for (const [name, j] of Object.entries(json)) {
    let child = target[name];
    if (!child) {
      child = new Cls();
      child._owner = owner;
      target[name] = child;
      changed = true;
    }
    if (child.assign(j)) {
      child.notify();
      changed = true;
    }
  }
  for (const name of Object.keys(target)) {
    if (!(name in json)) {
      delete target[name];
      changed = true;
    }
  }
  return changed;
}

/** Type name → class; unknown types become plain `ViewObject`s (renderers show them generically). */
export type ViewTypes = Record<string, new (id: string) => ViewObject>;

export function viewFromJSON(json: Json, types: ViewTypes): ViewObject {
  const Cls = types[json.type as string] ?? ViewObject;
  const obj = new Cls(json.id as string);
  obj.assign(json);
  return obj;
}

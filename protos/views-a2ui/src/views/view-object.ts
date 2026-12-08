// PROTOTYPE - throwaway. View objects: reactive, serializable data with fields people fill and
// actions people run. A publisher-side detail: subscribers never see them, only the A2UI form
// their view type declares (src/view-types/).

import { type Json, Observable } from "./observable.ts";
import type { FieldSchema } from "./schema.ts";

/**
 * How concurrent writes to a field merge (the publisher enforces it):
 * - `draft`: last writer wins, in the hub's order, no version;
 * - `versioned`: a write names the object version it saw and is refused `stale` when someone
 *   else changed the field since (first writer wins);
 * - `continuous`: last writer wins, one atomic value (a map's center and zoom), written often;
 *   clients coalesce and throttle, never write back what they received.
 */
export type FieldPolicy = "draft" | "versioned" | "continuous";

/** A value people edit. */
export class Field extends Observable {
  name = "";
  label = "";
  schema: FieldSchema = {};
  policy: FieldPolicy = "draft";
  value: unknown = null;
  /** The hub sequence number of the write that set `value`, and its writer. */
  seq = 0;
  by = "";
  /** The schema check of `value` (computed by the hub on each write). */
  error = "";
}

/** A button, a menu item, a command. Runs always carry the object version their caller saw: the
 * first accepted run wins. */
export class Action extends Observable {
  name = "";
  label = "";
  enabled = true;
}

export class ViewObject extends Observable {
  id: string;
  /** The view type's name (it selects the A2UI form; never sent to subscribers). */
  type = "ViewObject";
  /** The hub sequence number of the last change to this object. */
  version = 0;
  title = "";
  /** Data to show (read-only for people). */
  data: Json = {};
  fields: Record<string, Field> = {};
  actions: Record<string, Action> = {};

  constructor(id = "") {
    super();
    this.id = id;
  }

  protected addField(
    name: string,
    schema: FieldSchema,
    value: unknown = null,
    policy: FieldPolicy = "draft",
  ): Field {
    const f = new Field();
    f.assign({ name, label: schema.title ?? name, schema, value, policy });
    this.fields[name] = f;
    return f;
  }

  protected addAction(name: string, label: string, enabled = true): Action {
    const a = new Action();
    a.assign({ name, label, enabled });
    this.actions[name] = a;
    return a;
  }

  /** A field's value. */
  value<T = unknown>(field: string): T {
    return this.fields[field]?.value as T;
  }

  override assign(obj: Json): boolean {
    const { fields, actions, ...rest } = obj;
    let changed = super.assign(rest);
    if (fields && typeof fields === "object") {
      changed = syncChildren(this.fields, fields as Record<string, Json>, Field) || changed;
    }
    if (actions && typeof actions === "object") {
      changed = syncChildren(this.actions, actions as Record<string, Json>, Action) || changed;
    }
    return changed;
  }
}

function syncChildren<T extends Field | Action>(
  target: Record<string, T>,
  json: Record<string, Json>,
  Cls: new () => T,
): boolean {
  let changed = false;
  for (const [name, j] of Object.entries(json)) {
    let child = target[name];
    if (!child) {
      child = new Cls();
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

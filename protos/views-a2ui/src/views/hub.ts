// PROTOTYPE - throwaway. The hub: the authority that holds the published objects, orders every
// change with one sequence number, enforces each field's policy and the access policy, and
// streams the changes to subscribers (the A2UI server stubs).
//
//   publish(obj) · remove(id) · write(field) · run(action) → ordered HubEvents → subscribers

import type { Json } from "./observable.ts";
import { checkValue } from "./schema.ts";
import { ViewObject } from "./view-object.ts";
import type { ViewTypes } from "./view-type.ts";

/** Who changed something: a client id, or "app" for the app core. */
export type By = string;

export type HubEvent =
  | { seq: number; kind: "published"; id: string }
  | {
      seq: number;
      kind: "field";
      id: string;
      field: string;
      value: unknown;
      by: By;
      /** A tag the writer gave (e.g. "sync" for writes the app derives from other writes). */
      via?: string;
    }
  | { seq: number; kind: "changed"; id: string; by: By }
  | { seq: number; kind: "removed"; id: string }
  | { seq: number; kind: "action"; id: string; action: string; by: By };

export type Refusal = "gone" | "not-writable" | "stale" | "invalid" | "disabled" | "unhandled";

export type Outcome =
  | { accepted: true; seq: number; duplicate?: boolean }
  | { accepted: false; refusal: Refusal; detail?: string };

export interface FieldWrite {
  id: string;
  field: string;
  value: unknown;
  by: By;
  /** The writer's own increasing number for the write, within its session: a write re-sent
   * after a reconnection (or a restart) is applied once. */
  writeId?: number;
  session?: string;
  /** For versioned fields: the object version the writer saw (writes without one, the app's
   * own, are not checked; the A2UI stub refuses subscribers' writes without one). */
  base?: number;
  via?: string;
}

export interface ActionRun {
  id: string;
  action: string;
  input?: Json;
  by: By;
  /** The object version the caller saw. */
  base: number;
}

export interface ActionContext {
  hub: ViewHub;
  object: ViewObject;
  input: Json;
  by: By;
}

export type ActionHandler = (
  ctx: ActionContext,
) =>
  | undefined
  | { refusal: "invalid" | "stale"; detail?: string }
  | Promise<undefined | { refusal: "invalid" | "stale"; detail?: string }>;

/** Who sees and writes what ("app" always may). */
export interface AccessPolicy {
  canSee?(by: By, object: ViewObject): boolean;
  canWrite?(by: By, object: ViewObject, member: { field?: string; action?: string }): boolean;
}

const KEEP_CHANGES = 200;

export class ViewHub {
  seq = 0;
  access: AccessPolicy = {};
  private readonly objects = new Map<string, ViewObject>();
  private readonly offs = new Map<string, () => void>();
  /** Per object: who changed it at which seq (for the `stale` check). */
  private readonly changes = new Map<string, Array<{ seq: number; by: By }>>();
  /** Per writer session (`by#session`): the last write id applied (idempotent re-sends). */
  private writers: Record<By, number> = {};
  private readonly handlers = new Map<string, ActionHandler>();
  private readonly listeners = new Set<(e: HubEvent) => void>();
  private readonly queue: HubEvent[] = [];
  private draining = false;
  private muted = false;
  /** Changes before this seq are not in `changes` (restored hub). */
  private knownSince = 0;

  constructor(readonly types: ViewTypes = {}) {}

  // ---- reading --------------------------------------------------------------------------------

  get(id: string): ViewObject | undefined {
    return this.objects.get(id);
  }

  list(): ViewObject[] {
    return [...this.objects.values()];
  }

  canSee(by: By, object: ViewObject): boolean {
    return by === "app" || (this.access.canSee?.(by, object) ?? true);
  }

  canWrite(by: By, object: ViewObject, member: { field?: string; action?: string }): boolean {
    return by === "app" || (this.access.canWrite?.(by, object, member) ?? true);
  }

  subscribe(listener: (e: HubEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ---- the app core's side ------------------------------------------------------------------

  publish<T extends ViewObject>(obj: T): T {
    if (this.objects.has(obj.id)) throw new Error(`already published: ${obj.id}`);
    const seq = ++this.seq;
    obj.version = seq;
    this.attach(obj);
    this.touch(obj.id, seq, "app");
    this.emit({ seq, kind: "published", id: obj.id });
    return obj;
  }

  remove(id: string): boolean {
    if (!this.objects.has(id)) return false;
    this.offs.get(id)?.();
    this.offs.delete(id);
    this.objects.delete(id);
    this.changes.delete(id);
    this.emit({ seq: ++this.seq, kind: "removed", id });
    return true;
  }

  /** The handler of an action for every object of a type (bound by type: survives a restore). */
  handle(type: string, action: string, handler: ActionHandler): () => void {
    const key = `${type}/${action}`;
    this.handlers.set(key, handler);
    return () => {
      this.handlers.delete(key);
    };
  }

  // ---- writes and runs ------------------------------------------------------------------------

  write(w: FieldWrite): Outcome {
    const obj = this.objects.get(w.id);
    if (!obj || !this.canSee(w.by, obj)) return { accepted: false, refusal: "gone" };
    const field = obj.fields[w.field];
    if (!field) return { accepted: false, refusal: "not-writable", detail: `no field ${w.field}` };
    if (!this.canWrite(w.by, obj, { field: w.field })) {
      return { accepted: false, refusal: "not-writable", detail: `${w.by} may not write it` };
    }
    const writer = `${w.by}#${w.session ?? ""}`;
    if (w.writeId !== undefined && w.writeId <= (this.writers[writer] ?? 0)) {
      return { accepted: true, seq: field.seq, duplicate: true };
    }
    if (w.writeId !== undefined) this.writers[writer] = w.writeId;
    if (field.policy === "versioned" && w.base !== undefined) {
      if (field.seq > w.base && field.by !== w.by) {
        return { accepted: false, refusal: "stale", detail: `changed by ${field.by} meanwhile` };
      }
    }
    const seq = ++this.seq;
    const error = checkValue(field.schema, w.value) ?? "";
    this.muted = true;
    try {
      if (field.assign({ value: w.value, seq, by: w.by, error })) field.notify();
      field.seq = seq;
      obj.version = seq;
      obj.notify();
    } finally {
      this.muted = false;
    }
    this.touch(obj.id, seq, w.by);
    this.emit({
      seq,
      kind: "field",
      id: obj.id,
      field: w.field,
      value: w.value,
      by: w.by,
      via: w.via,
    });
    return { accepted: true, seq };
  }

  async run(r: ActionRun): Promise<Outcome> {
    const obj = this.objects.get(r.id);
    if (!obj || !this.canSee(r.by, obj)) return { accepted: false, refusal: "gone" };
    const action = obj.actions[r.action];
    if (!action) return { accepted: false, refusal: "gone", detail: `no action ${r.action}` };
    if (!this.canWrite(r.by, obj, { action: r.action })) {
      return { accepted: false, refusal: "not-writable", detail: `${r.by} may not run it` };
    }
    if (!action.enabled) return { accepted: false, refusal: "disabled" };
    if (this.changedByOthers(obj.id, r.base, r.by)) {
      return { accepted: false, refusal: "stale", detail: "changed by someone else meanwhile" };
    }
    const handler = this.handlers.get(`${obj.type}/${r.action}`);
    if (!handler) return { accepted: false, refusal: "unhandled" };
    const refused = await handler({ hub: this, object: obj, input: r.input ?? {}, by: r.by });
    if (refused) return { accepted: false, ...refused };
    this.emit({ seq: this.seq, kind: "action", id: r.id, action: r.action, by: r.by });
    return { accepted: true, seq: this.seq };
  }

  // ---- persistence ----------------------------------------------------------------------------

  /** The whole hub as one JSON string: the sequence, every object (drafts included) and the
   * last write id of each writer. */
  serialize(): string {
    return JSON.stringify({
      seq: this.seq,
      objects: this.list().map((o) => o.toJSON()),
      writers: this.writers,
    });
  }

  static restore(text: string, types: ViewTypes): ViewHub {
    const { seq, objects, writers } = JSON.parse(text) as {
      seq: number;
      objects: Json[];
      writers?: Record<By, number>;
    };
    const hub = new ViewHub(types);
    hub.seq = seq;
    hub.knownSince = seq;
    hub.writers = { ...(writers ?? {}) };
    for (const json of objects) {
      const vt = types[json.type as string];
      const obj = vt?.create(json.id as string) ?? new ViewObject(json.id as string);
      obj.assign(json);
      hub.attach(obj);
    }
    return hub;
  }

  // ---- internals ------------------------------------------------------------------------------

  private attach(obj: ViewObject) {
    this.objects.set(obj.id, obj);
    // App code may change an object directly and call `notify()`: one "changed" event.
    this.offs.set(
      obj.id,
      obj.onUpdate(() => {
        if (this.muted) return;
        const seq = ++this.seq;
        obj.version = seq;
        this.touch(obj.id, seq, "app");
        this.emit({ seq, kind: "changed", id: obj.id, by: "app" });
      }),
    );
  }

  private touch(id: string, seq: number, by: By) {
    const list = this.changes.get(id) ?? [];
    this.changes.set(id, list);
    list.push({ seq, by });
    if (list.length > KEEP_CHANGES) list.splice(0, list.length - KEEP_CHANGES);
  }

  /** "Stale" means changed by someone else since the version the caller saw (its own drafts
   * after that version do not make its own submit stale). */
  private changedByOthers(id: string, base: number, by: By): boolean {
    const obj = this.objects.get(id);
    if (!obj || obj.version <= base) return false;
    if (base < this.knownSince) return true;
    const list = this.changes.get(id) ?? [];
    if (list.length >= KEEP_CHANGES && list[0].seq > base + 1) return true;
    return list.some((c) => c.seq > base && c.by !== by);
  }

  /** Events are delivered in seq order even when a listener changes the hub while handling one. */
  private emit(e: HubEvent) {
    this.queue.push(e);
    if (this.draining) return;
    this.draining = true;
    try {
      for (let next = this.queue.shift(); next; next = this.queue.shift()) {
        for (const l of [...this.listeners]) l(next);
      }
    } finally {
      this.draining = false;
    }
  }
}

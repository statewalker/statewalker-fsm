// PROTOTYPE - throwaway. The hub: the authority that holds the published objects, orders every
// change with one sequence number and streams the changes to subscribers (the stubs).
//
//   publish(obj) · remove(id) · write(field) · run(action) → ordered HubEvents → subscribers
//
// Fields are last-writer-wins in the hub's order. Action runs carry the object version the caller
// saw (`base`) and are refused `stale` when someone else changed the object since.

import type { Json } from "./observable.ts";
import { checkValue } from "./schema.ts";
import {
  type ActionResult,
  type ViewBackend,
  type ViewObject,
  type ViewTypes,
  viewFromJSON,
  type WriteResult,
} from "./view-object.ts";

/** Who changed something: a client id, or "app" for the app core. */
export type By = string;

export type HubEvent =
  | { seq: number; kind: "published"; id: string; object: Json }
  | {
      seq: number;
      kind: "field";
      id: string;
      field: string;
      /** The whole field's JSON (value, seq, by, error, ...). */
      value: Json;
      by: By;
      /** The writer's own number for the write (its acknowledgement). */
      writeId?: number;
      /** A tag the writer gave (e.g. "sync" for writes the app derives from other writes). */
      via?: string;
    }
  | { seq: number; kind: "changed"; id: string; object: Json; by: By }
  | { seq: number; kind: "removed"; id: string }
  | { seq: number; kind: "action"; id: string; action: string; by: By };

export interface FieldWrite {
  id: string;
  field: string;
  value: unknown;
  by: By;
  writeId?: number;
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

/** Returns nothing to accept, or a refusal. */
export type ActionHandler = (
  ctx: ActionContext,
) =>
  | undefined
  | { refusal: "invalid" | "stale"; detail?: string }
  | Promise<undefined | { refusal: "invalid" | "stale"; detail?: string }>;

const KEEP_CHANGES = 200;

export class ViewHub implements ViewBackend {
  seq = 0;
  private readonly objects = new Map<string, ViewObject>();
  private readonly offs = new Map<string, () => void>();
  /** Per object: who changed it at which seq (for the `stale` check). */
  private readonly changes = new Map<string, Array<{ seq: number; by: By }>>();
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

  snapshot(): { seq: number; objects: Json[] } {
    return { seq: this.seq, objects: this.list().map((o) => o.toJSON()) };
  }

  /** Every change, in order, after the ones already made. */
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
    this.emit({ seq, kind: "published", id: obj.id, object: obj.toJSON() });
    return obj;
  }

  remove(id: string): boolean {
    const obj = this.objects.get(id);
    if (!obj) return false;
    this.offs.get(id)?.();
    this.offs.delete(id);
    this.objects.delete(id);
    this.changes.delete(id);
    obj._backend = undefined;
    this.emit({ seq: ++this.seq, kind: "removed", id });
    return true;
  }

  /** Registers the handler of an action for every object of a type (handlers are behaviour, not
   * data: they survive a restore because they are bound by type, not by instance). */
  handle(type: string, action: string, handler: ActionHandler): () => void {
    const key = `${type}/${action}`;
    this.handlers.set(key, handler);
    return () => {
      this.handlers.delete(key);
    };
  }

  // ---- writes (from the app or the stubs) ---------------------------------------------------

  write(w: FieldWrite): WriteResult {
    const obj = this.objects.get(w.id);
    if (!obj) return { accepted: false, refusal: "gone" };
    const field = obj.fields[w.field];
    if (!field) return { accepted: false, refusal: "not-writable", detail: `no field ${w.field}` };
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
      value: field.toJSON(),
      by: w.by,
      writeId: w.writeId,
      via: w.via,
    });
    return { accepted: true, seq };
  }

  async run(r: ActionRun): Promise<ActionResult> {
    const obj = this.objects.get(r.id);
    if (!obj) return { accepted: false, refusal: "gone" };
    const action = obj.actions[r.action];
    if (!action) return { accepted: false, refusal: "gone", detail: `no action ${r.action}` };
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

  // ViewBackend: what server-side objects' `field.set` / `action.run` do (as the app).
  setField(objectId: string, field: string, value: unknown): Promise<WriteResult> {
    return Promise.resolve(this.write({ id: objectId, field, value, by: "app" }));
  }

  runAction(objectId: string, action: string, input: Json, base: number): Promise<ActionResult> {
    return this.run({ id: objectId, action, input, by: "app", base });
  }

  // ---- persistence ----------------------------------------------------------------------------

  /** The whole hub as one JSON string: the sequence and every object (drafts included). */
  serialize(): string {
    return JSON.stringify(this.snapshot());
  }

  static restore(text: string, types: ViewTypes): ViewHub {
    const { seq, objects } = JSON.parse(text) as { seq: number; objects: Json[] };
    const hub = new ViewHub(types);
    hub.seq = seq;
    hub.knownSince = seq;
    for (const json of objects) hub.attach(viewFromJSON(json, types));
    return hub;
  }

  // ---- internals ------------------------------------------------------------------------------

  private attach(obj: ViewObject) {
    obj._backend = this;
    this.objects.set(obj.id, obj);
    // App code may also change an object directly and call `notify()`: one "changed" event.
    this.offs.set(
      obj.id,
      obj.onUpdate(() => {
        if (this.muted) return;
        const seq = ++this.seq;
        this.muted = true;
        obj.version = seq;
        this.muted = false;
        this.touch(obj.id, seq, "app");
        this.emit({ seq, kind: "changed", id: obj.id, object: obj.toJSON(), by: "app" });
      }),
    );
  }

  private touch(id: string, seq: number, by: By) {
    const list = this.changes.get(id) ?? [];
    this.changes.set(id, list);
    list.push({ seq, by });
    if (list.length > KEEP_CHANGES) list.splice(0, list.length - KEEP_CHANGES);
  }

  private changedByOthers(id: string, base: number, by: By): boolean {
    const obj = this.objects.get(id);
    if (!obj || obj.version <= base) return false;
    if (base < this.knownSince) return true;
    const list = this.changes.get(id) ?? [];
    if (list.length && list[0].seq > base + 1 && list.length >= KEEP_CHANGES) return true;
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

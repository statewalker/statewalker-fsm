// PROTOTYPE - throwaway. The BaseClass pattern of @statewalker/shared-baseclass, copied (no
// dependency): `onUpdate(cb) → unsubscribe`, `notify()`, `toJSON()`, `fromJSON()`.
// Fields starting with `_` and functions are neither serialized nor assigned.

const UNSAFE = new Set(["__proto__", "constructor", "prototype"]);

function plain(v: unknown): unknown {
  if (v instanceof Observable) return v.toJSON();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  }
  return v;
}

const same = (a: unknown, b: unknown) =>
  a === b || (typeof a === "object" && JSON.stringify(a) === JSON.stringify(b));

export class Observable {
  private readonly _listeners = new Set<() => void>();

  onUpdate = (callback: () => void): (() => void) => {
    this._listeners.add(callback);
    return () => {
      this._listeners.delete(callback);
    };
  };

  notify(): void {
    for (const l of [...this._listeners]) l();
  }

  toJSON(): Record<string, unknown> {
    const self = this as unknown as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(this)) {
      if (key.startsWith("_") || typeof self[key] === "function") continue;
      out[key] = plain(self[key]);
    }
    return out;
  }

  /** Assigns `obj` (parsed JSON) and notifies once if anything changed. */
  fromJSON(obj: Record<string, unknown>): this {
    this.update(obj);
    return this;
  }

  /** Like `fromJSON`, returning whether anything changed. */
  update(obj: Record<string, unknown>): boolean {
    const changed = this.assign(obj);
    if (changed) this.notify();
    return changed;
  }

  /** Assigns without notifying; subclasses override it for nested models. */
  protected assign(obj: Record<string, unknown>): boolean {
    const self = this as unknown as Record<string, unknown>;
    let changed = false;
    for (const key of Object.keys(obj)) {
      if (UNSAFE.has(key) || key.startsWith("_") || typeof self[key] === "function") continue;
      if (!same(self[key], obj[key])) {
        self[key] = obj[key];
        changed = true;
      }
    }
    return changed;
  }
}

/** Keeps a record of child models in step with its JSON: same instances updated, new ones
 * created, missing ones dropped. Returns whether anything changed. */
export function syncChildren<T extends Observable>(
  target: Record<string, T>,
  json: Record<string, Record<string, unknown>>,
  create: () => T,
): boolean {
  let changed = false;
  for (const [name, j] of Object.entries(json)) {
    const child = target[name];
    if (child) changed = child.update(j) || changed;
    else {
      target[name] = create().fromJSON(j);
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

// PROTOTYPE - throwaway. The BaseClass pattern of @statewalker/shared-baseclass, copied (no
// dependency): `onUpdate(cb) → unsubscribe`, `notify()`, `toJSON()`, `fromJSON()`.
// Keys starting with `_` and functions are neither serialized nor assigned.

export type Json = Record<string, unknown>;

const UNSAFE = new Set(["__proto__", "constructor", "prototype"]);

export function plain(v: unknown): unknown {
  if (v instanceof Observable) return v.toJSON();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === "object") {
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  }
  return v;
}

export const sameJson = (a: unknown, b: unknown): boolean =>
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

  toJSON(): Json {
    const self = this as unknown as Json;
    const out: Json = {};
    for (const key of Object.keys(this)) {
      if (key.startsWith("_") || typeof self[key] === "function") continue;
      out[key] = plain(self[key]);
    }
    return out;
  }

  /** Assigns `obj` (parsed JSON) and notifies once if anything changed. */
  fromJSON(obj: Json): this {
    if (this.assign(obj)) this.notify();
    return this;
  }

  /** Assigns without notifying, returning whether anything changed; subclasses override it for
   * nested observables. */
  assign(obj: Json): boolean {
    const self = this as unknown as Json;
    let changed = false;
    for (const key of Object.keys(obj)) {
      if (UNSAFE.has(key) || key.startsWith("_") || typeof self[key] === "function") continue;
      if (!sameJson(self[key], obj[key])) {
        self[key] = obj[key];
        changed = true;
      }
    }
    return changed;
  }
}

// PROTOTYPE - throwaway (copied from protos/views-map). Binding a widget to a continuously changing shared value (a map's view):
// DOM-free, so the Map component's Leaflet adapter (or any other widget) uses the same policy.
//
// - `remote(v)`: the shared value changed. Applied to the widget (`apply`) unless the user is in a
//   gesture (then deferred until it ends) or the binding does not follow (then only remembered).
// - while `apply` runs, the widget's own events (`begin`/`move`/`end`) are ignored: applying a
//   remote value never writes it back (no echo loop).
// - `begin` / `move` / `end`: the user's gesture. Moves are written at most once per
//   `throttleMs` (the trailing one included), `end` writes the final value at once.
// - at the end of a gesture that wrote something, the deferred remote value is dropped: the
//   user's final write is later in the server's order and supersedes it. A gesture that wrote
//   nothing applies the deferred value.
// - `setFollow(false)`: the widget keeps a local, unpublished view; nothing is written or
//   applied. `setFollow(true)`: the widget jumps back to the shared value.

import { getPath } from "../views/a2ui.ts";
import type { A2uiClient } from "./a2ui-client.ts";

export interface ContinuousOptions<T> {
  write(value: T): void;
  apply(value: T): void;
  equals?(a: T, b: T): boolean;
  throttleMs?: number;
  now?(): number;
  setTimer?(fn: () => void, ms: number): unknown;
  clearTimer?(handle: unknown): void;
}

export class ContinuousBinding<T> {
  follow = true;
  inGesture = false;
  /** The last shared value seen, and the one deferred during a gesture. */
  shared?: T;
  deferred?: T;
  /** The widget's current value (as far as the binding knows). */
  local?: T;
  /** How many writes were sent (for tests and the inspector). */
  writes = 0;
  private applying = false;
  private lastWriteAt = Number.NEGATIVE_INFINITY;
  private lastWritten?: T;
  private trailing?: unknown;
  private wroteInGesture = false;
  private readonly o: Required<ContinuousOptions<T>>;

  constructor(options: ContinuousOptions<T>) {
    this.o = {
      equals: (a, b) => JSON.stringify(a) === JSON.stringify(b),
      throttleMs: 50,
      now: () => Date.now(),
      setTimer: (fn, ms) => setTimeout(fn, ms),
      clearTimer: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
      ...options,
    };
  }

  /** The shared value changed (from the server, or from this client's optimistic overlay). */
  remote(value: T): void {
    this.shared = value;
    if (!this.follow) return;
    if (this.inGesture) {
      this.deferred = value;
      return;
    }
    this.applyValue(value);
  }

  begin(): void {
    if (this.applying) return;
    this.inGesture = true;
    this.wroteInGesture = false;
  }

  move(value: T): void {
    if (this.applying) return;
    this.local = value;
    if (!this.follow) return;
    const wait = this.lastWriteAt + this.o.throttleMs - this.o.now();
    if (wait <= 0) this.send(value);
    else if (this.trailing === undefined) {
      this.trailing = this.o.setTimer(() => {
        this.trailing = undefined;
        if (this.local !== undefined) this.send(this.local);
      }, wait);
    }
  }

  end(value: T): void {
    if (this.applying) return;
    const wasGesture = this.inGesture;
    this.inGesture = false;
    this.local = value;
    this.cancelTrailing();
    if (!this.follow) return;
    if (this.lastWritten === undefined || !this.o.equals(value, this.lastWritten)) this.send(value);
    const deferred = this.deferred;
    this.deferred = undefined;
    if (wasGesture && !this.wroteInGesture && deferred !== undefined) this.applyValue(deferred);
  }

  setFollow(follow: boolean): void {
    this.follow = follow;
    this.cancelTrailing();
    if (follow && this.shared !== undefined) this.applyValue(this.shared);
  }

  /** Runs a programmatic change of the widget (a resize, ...) whose events must not write. */
  quiet(fn: () => void): void {
    const was = this.applying;
    this.applying = true;
    try {
      fn();
    } finally {
      this.applying = was;
    }
  }

  dispose(): void {
    this.cancelTrailing();
  }

  private applyValue(value: T) {
    if (this.local !== undefined && this.o.equals(value, this.local)) return;
    this.local = value;
    this.applying = true;
    try {
      this.o.apply(value);
    } finally {
      this.applying = false;
    }
  }

  private send(value: T) {
    this.lastWriteAt = this.o.now();
    this.lastWritten = value;
    this.wroteInGesture = true;
    this.writes++;
    this.o.write(value);
  }

  private cancelTrailing() {
    if (this.trailing !== undefined) this.o.clearTimer(this.trailing);
    this.trailing = undefined;
  }
}

// ---- binding a continuous value of an A2UI surface (through the client layer) ----------------

export type SurfaceBindingOptions<T> = Omit<ContinuousOptions<T>, "write">;

/** Binds a widget to `path` of a surface: the widget's gestures write through `client.write`
 * (coalesced there, one in flight), the shown value (server, then this client's pending writes)
 * reaches the binding as `remote`, which defers it during a gesture and never echoes it back. */
export function bindSurfaceValue<T>(
  client: A2uiClient,
  surfaceId: string,
  path: string,
  options: SurfaceBindingOptions<T>,
): { binding: ContinuousBinding<T>; dispose(): void } {
  const binding = new ContinuousBinding<T>({
    ...options,
    write: (v) => {
      void client.write(surfaceId, path, v);
    },
  });
  let last = "";
  const update = () => {
    const v = getPath(client.model(surfaceId), path) as T | undefined;
    const s = JSON.stringify(v);
    if (v === undefined || s === last) return;
    last = s;
    binding.remote(v);
  };
  const off = client.onChange((id, change) => {
    if (id === surfaceId && (change === "data" || change === "created")) update();
  });
  update();
  return {
    binding,
    dispose() {
      off();
      binding.dispose();
    },
  };
}

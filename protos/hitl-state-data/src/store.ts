import type { StateData } from "./protocol.ts";

export type StoreEvent = { type: "changed"; object: StateData } | { type: "removed"; id: string };

/**
 * The engine's state data: observable, versioned objects keyed by id. Every put bumps the
 * object's version; listeners hear each change in order. Objects are plain JSON.
 */
export class StateDataStore {
  #objects = new Map<string, StateData>();
  /** The last version of each removed object, so a late writer learns what became of it. */
  #removed = new Map<string, StateData>();
  #listeners = new Set<(event: StoreEvent) => void>();

  get(id: string): StateData | undefined {
    return this.#objects.get(id);
  }

  all(): StateData[] {
    return [...this.#objects.values()];
  }

  lastOf(id: string): StateData | undefined {
    return this.#objects.get(id) ?? this.#removed.get(id);
  }

  ownedBy(owner: string): StateData[] {
    return this.all().filter((o) => o.owner === owner);
  }

  /** Add or replace an object; its version becomes the previous one plus one. */
  put(object: StateData): StateData {
    const version = (this.#objects.get(object.id)?.version ?? 0) + 1;
    const next = structuredClone({ ...object, version });
    this.#objects.set(next.id, next);
    this.#emit({ type: "changed", object: next });
    return next;
  }

  /** Put back an object exactly as serialized (restore): no new version, no event. */
  load(object: StateData): void {
    this.#objects.set(object.id, structuredClone(object));
  }

  remove(id: string): void {
    const last = this.#objects.get(id);
    if (!last) return;
    this.#objects.delete(id);
    this.#removed.set(id, last);
    this.#emit({ type: "removed", id });
  }

  listen(listener: (event: StoreEvent) => void): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  #emit(event: StoreEvent) {
    for (const listener of [...this.#listeners]) listener(event);
  }
}

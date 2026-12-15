// The typed event bus: the engine's only extension point beside layers.

export type Listener<T> = (payload: T) => void | Promise<void>;

/**
 * Named, typed events. `emit` calls the listeners in the order they subscribed, awaiting each, so
 * an emitter waits until every listener has handled the event (the history is written before the
 * run moves on). A throwing listener does not stop the others; `emit` rejects with the first error.
 */
export class EventBus<Events extends Record<string, unknown>> {
  private readonly listeners = new Map<keyof Events, Array<Listener<never>>>();

  on<K extends keyof Events>(name: K, listener: Listener<Events[K]>): () => void {
    const list = this.listeners.get(name) ?? [];
    list.push(listener as Listener<never>);
    this.listeners.set(name, list);
    return () => {
      const i = list.indexOf(listener as Listener<never>);
      if (i >= 0) list.splice(i, 1);
    };
  }

  async emit<K extends keyof Events>(name: K, payload: Events[K]): Promise<void> {
    let failure: { error: unknown } | undefined;
    for (const listener of [...(this.listeners.get(name) ?? [])]) {
      try {
        await (listener as Listener<Events[K]>)(payload);
      } catch (error) {
        failure ??= { error };
      }
    }
    if (failure) throw failure.error;
  }
}

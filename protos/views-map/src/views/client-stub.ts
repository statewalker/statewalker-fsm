// PROTOTYPE - throwaway. The client stub: rebuilds the hub's objects, as instances of the same
// classes, from the A2UI stream, and turns `field.set` / `action.run` on them into A2UI writes.
// Renderers working on objects (React here) attach to these proxies exactly as they would to the
// hub's own objects.

import { A2uiConnection } from "./a2ui-client.ts";
import type { Endpoint } from "./endpoint.ts";
import type { Json } from "./observable.ts";
import {
  type ActionResult,
  type ViewBackend,
  type ViewObject,
  type ViewTypes,
  viewFromJSON,
  type WriteResult,
} from "./view-object.ts";

export class ViewClient implements ViewBackend {
  readonly objects = new Map<string, ViewObject>();
  readonly connection: A2uiConnection;
  private readonly listeners = new Set<() => void>();
  private list: ViewObject[] = [];

  constructor(
    clientId: string,
    readonly types: ViewTypes,
  ) {
    this.connection = new A2uiConnection(clientId);
    this.connection.onChange((id, change) => this.onSurface(id, change));
  }

  get clientId(): string {
    return this.connection.clientId;
  }

  connect(endpoint: Endpoint): this {
    this.connection.connect(endpoint);
    return this;
  }

  /** The objects in publication order (a stable array between changes, for React). */
  getObjects = (): ViewObject[] => this.list;

  /** Called when objects appear or go. */
  onObjects = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  setField(objectId: string, field: string, value: unknown): Promise<WriteResult> {
    return this.connection.write(objectId, `/fields/${field}/value`, value);
  }

  runAction(objectId: string, action: string, input: Json): Promise<ActionResult> {
    return this.connection.action(objectId, action, { input });
  }

  private onSurface(id: string, change: string) {
    if (change === "deleted") {
      const obj = this.objects.get(id);
      if (!obj) return;
      obj._backend = undefined;
      this.objects.delete(id);
      this.changed();
      return;
    }
    if (change !== "data") return;
    const model = this.connection.model(id);
    if (!model.type) return; // the data model has not arrived yet
    const existing = this.objects.get(id);
    if (existing) {
      existing.fromJSON(model);
      return;
    }
    const obj = viewFromJSON(model, this.types);
    obj._backend = this;
    this.objects.set(id, obj);
    this.changed();
  }

  private changed() {
    this.list = [...this.objects.values()];
    for (const l of [...this.listeners]) l();
  }
}

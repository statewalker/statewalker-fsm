// PROTOTYPE - throwaway. The server stubs: serve a hub over an endpoint.
//
// `serveA2ui`: each object is a surface; its components come from the projection of its type,
// its data model is its JSON. Hub events become A2UI messages; data-model writes from the client
// become field writes, A2UI `action`s become action runs (results go to that client only).
//
// `serveJson`: the same objects as plain JSON (a snapshot, then the hub's events) for CLI-like,
// read-only subscribers.

import {
  type ClientMessage,
  type Component,
  defaultProjection,
  type Projection,
  type ServerMessage,
} from "./a2ui.ts";
import { type Endpoint, onMessages } from "./endpoint.ts";
import type { HubEvent, ViewHub } from "./hub.ts";
import type { Json } from "./observable.ts";

export interface ServeA2uiOptions {
  /** type → components; others get `defaultProjection`. */
  projections?: Record<string, Projection>;
  /** The shell region surfaces go to. */
  slot?: string;
}

const FIELD_WRITE = /^\/fields\/([^/]+)(?:\/value)?$/;

export function serveA2ui(hub: ViewHub, endpoint: Endpoint, options: ServeA2uiOptions = {}) {
  const send = (m: ServerMessage) => endpoint.postMessage(JSON.stringify(m));
  const project = (object: Json): Component[] =>
    (options.projections?.[object.type as string] ?? defaultProjection)(object);
  const shownComponents = new Map<string, string>();
  let clientId = "";
  let offHub: (() => void) | undefined;

  const open = (object: Json) => {
    const surfaceId = object.id as string;
    const components = project(object);
    shownComponents.set(surfaceId, JSON.stringify(components));
    send({
      createSurface: {
        surfaceId,
        slot: options.slot ?? "main",
        title: (object.title as string) || undefined,
        objectType: object.type as string,
      },
    });
    send({ updateComponents: { surfaceId, components } });
    const seq = object.version as number;
    send({ updateDataModel: { surfaceId, path: "/", value: object, seq } });
  };

  const onEvent = (e: HubEvent) => {
    switch (e.kind) {
      case "published":
        open(e.object);
        break;
      case "field":
        send({
          updateDataModel: {
            surfaceId: e.id,
            path: `/fields/${e.field}`,
            value: e.value,
            seq: e.seq,
            by: e.by,
            writeId: e.by === clientId ? e.writeId : undefined,
          },
        });
        break;
      case "changed": {
        const components = project(e.object);
        const text = JSON.stringify(components);
        if (shownComponents.get(e.id) !== text) {
          shownComponents.set(e.id, text);
          send({ updateComponents: { surfaceId: e.id, components } });
        }
        send({
          updateDataModel: { surfaceId: e.id, path: "/", value: e.object, seq: e.seq, by: e.by },
        });
        break;
      }
      case "removed":
        shownComponents.delete(e.id);
        send({ deleteSurface: { surfaceId: e.id } });
        break;
      case "action":
        break;
    }
  };

  const offMessages = onMessages(endpoint, async (raw) => {
    const m = raw as ClientMessage;
    if ("hello" in m) {
      clientId = m.hello.clientId;
      offHub?.();
      for (const object of hub.snapshot().objects) open(object);
      send({ snapshotEnd: { seq: hub.seq } });
      offHub = hub.subscribe(onEvent);
    } else if ("updateDataModel" in m) {
      const { surfaceId, path, value, writeId } = m.updateDataModel;
      const match = FIELD_WRITE.exec(path);
      const result = match
        ? hub.write({ id: surfaceId, field: match[1], value, by: clientId, writeId })
        : ({ accepted: false, refusal: "not-writable", detail: path } as const);
      // An accepted write is acknowledged by its own echo (an updateDataModel with its writeId).
      if (!result.accepted) send({ writeResult: { writeId, ...result } });
    } else if ("action" in m) {
      const a = m.action;
      const input = (a.context?.input as Json) ?? {};
      const result = await hub.run({
        id: a.surfaceId,
        action: a.name,
        input,
        by: clientId,
        base: a.version,
      });
      send({
        actionResult: { actionId: a.actionId, surfaceId: a.surfaceId, name: a.name, ...result },
      });
    }
  });

  return () => {
    offHub?.();
    offMessages();
  };
}

export type JsonServerMessage =
  | { snapshot: { seq: number; objects: Json[] } }
  | { event: HubEvent };

export function serveJson(hub: ViewHub, endpoint: Endpoint): () => void {
  const send = (m: JsonServerMessage) => endpoint.postMessage(JSON.stringify(m));
  send({ snapshot: hub.snapshot() });
  return hub.subscribe((event) => send({ event }));
}

// PROTOTYPE - throwaway. The A2UI server stub: serves a hub's objects to one connection as A2UI
// 1.0 surfaces, through each view type's declared form. Subscribers never learn that objects
// exist: they get surfaces, components and data models, and answer with A2UI actions and
// `setData` calls.
//
//   hub event "published"  → createSurface (components, data model, profile inline)
//             "field"      → updateDataModel at the field's path, then at /meta/version
//             "changed"    → updateComponents (when they changed) + updateDataModel "/"
//             "removed"    → deleteSurface
//   callAgentFunction setData → hub.write → agentFunctionResponse (to the writer only)
//   action                    → hub.run   → updateDataModel /meta/actions/<event> (runner only)

import {
  A2UI_VERSION,
  type A2uiComponent,
  type ActionProfile,
  type ActionStatus,
  actionStatusPath,
  type ClientFrame,
  PROFILE,
  SET_DATA,
  type ServerFrame,
  type SetDataArgs,
  setPath,
  VERSION_PATH,
  VIEWS_CATALOG_ID,
} from "./a2ui.ts";
import { type Endpoint, onMessages } from "./endpoint.ts";
import type { HubEvent, Outcome, ViewHub } from "./hub.ts";
import type { Json } from "./observable.ts";
import type { ViewObject } from "./view-object.ts";
import {
  type A2uiForm,
  actionFor,
  fieldAt,
  genericFormFor,
  pathOf,
  surfaceDataModel,
  surfaceProfile,
} from "./view-type.ts";

export interface ServeA2uiOptions {
  catalogId?: string;
  /** Every frame in and out of this connection (for logs). */
  onFrame?(direction: "in" | "out", frame: unknown): void;
}

/** functionCallId of a write: `<session>-<n>` (the client's session, its increasing number). */
const WRITE_ID = /^(.*)-(\d+)$/;

export function serveA2ui(hub: ViewHub, endpoint: Endpoint, options: ServeA2uiOptions = {}) {
  const send = (m: ServerFrame) => {
    options.onFrame?.("out", m);
    endpoint.postMessage(JSON.stringify(m));
  };
  const v = A2UI_VERSION;
  let clientId = "";
  /** surfaceId → the components last sent (JSON) */
  const shown = new Map<string, string>();
  /** surfaceId → event → the last run's outcome, this connection's only */
  const local = new Map<string, Record<string, ActionStatus>>();
  let offHub: (() => void) | undefined;

  const formOf = (obj: ViewObject): A2uiForm => hub.types[obj.type]?.a2ui ?? genericFormFor(obj);

  const dataModel = (obj: ViewObject) => {
    let model = surfaceDataModel(formOf(obj), obj);
    for (const [event, status] of Object.entries(local.get(obj.id) ?? {})) {
      model = setPath(model, actionStatusPath(event), status);
    }
    return model;
  };

  const open = (obj: ViewObject, known: boolean) => {
    const form = formOf(obj);
    const components = form.components(obj);
    shown.set(obj.id, JSON.stringify(components));
    if (known) {
      send({ version: v, updateComponents: { surfaceId: obj.id, components } });
      send({
        version: v,
        updateDataModel: { surfaceId: obj.id, path: "/", value: dataModel(obj) },
      });
      return;
    }
    send({
      version: v,
      createSurface: {
        surfaceId: obj.id,
        catalogId: options.catalogId ?? VIEWS_CATALOG_ID,
        components,
        dataModel: dataModel(obj),
        metadata: surfaceProfile(form, obj),
      },
    });
  };

  const close = (id: string) => {
    if (!shown.delete(id)) return;
    local.delete(id);
    send({ version: v, deleteSurface: { surfaceId: id } });
  };

  const onEvent = (e: HubEvent) => {
    const obj = hub.get(e.id);
    switch (e.kind) {
      case "published":
        if (obj && hub.canSee(clientId, obj)) open(obj, false);
        break;
      case "field": {
        if (!obj || !shown.has(e.id)) break;
        const path = pathOf(formOf(obj), e.field);
        if (path) {
          send({ version: v, updateDataModel: { surfaceId: e.id, path, value: e.value } });
          send({
            version: v,
            updateDataModel: { surfaceId: e.id, path: VERSION_PATH, value: obj.version },
          });
        }
        break;
      }
      case "changed": {
        if (!obj || !shown.has(e.id)) break;
        const components: A2uiComponent[] = formOf(obj).components(obj);
        const text = JSON.stringify(components);
        if (shown.get(e.id) !== text) {
          shown.set(e.id, text);
          send({ version: v, updateComponents: { surfaceId: e.id, components } });
        }
        send({
          version: v,
          updateDataModel: { surfaceId: e.id, path: "/", value: dataModel(obj) },
        });
        break;
      }
      case "removed":
        close(e.id);
        break;
      case "action":
        break;
    }
  };

  const respond = (functionCallId: string, r: Outcome) =>
    send({
      version: v,
      agentFunctionResponse: r.accepted
        ? { functionCallId, value: { seq: r.seq, ...(r.duplicate ? { duplicate: true } : {}) } }
        : { functionCallId, error: { code: r.refusal, message: r.detail ?? r.refusal } },
    });

  const offMessages = onMessages(endpoint, async (raw) => {
    const m = raw as ClientFrame;
    options.onFrame?.("in", m);
    if ("hello" in m) {
      clientId = m.hello.clientId;
      offHub?.();
      const known = new Set(m.hello.knownSurfaces);
      shown.clear();
      for (const obj of hub.list()) if (hub.canSee(clientId, obj)) open(obj, known.has(obj.id));
      for (const id of known) {
        if (!shown.has(id)) send({ version: v, deleteSurface: { surfaceId: id } });
      }
      offHub = hub.subscribe(onEvent);
    } else if ("callAgentFunction" in m) {
      const { surfaceId, functionCallId, callFunction } = m.callAgentFunction;
      if (callFunction["@call"] !== SET_DATA) {
        respond(functionCallId, {
          accepted: false,
          refusal: "unhandled",
          detail: "no such function",
        });
        return;
      }
      const args = (callFunction.args ?? {}) as unknown as SetDataArgs;
      const obj = hub.get(surfaceId);
      if (!obj || !shown.has(surfaceId)) {
        respond(functionCallId, { accepted: false, refusal: "gone" });
        return;
      }
      const field = fieldAt(formOf(obj), args.path);
      if (!field) {
        respond(functionCallId, { accepted: false, refusal: "not-writable", detail: args.path });
        return;
      }
      if (obj.fields[field]?.policy === "versioned" && typeof args.base !== "number") {
        respond(functionCallId, { accepted: false, refusal: "stale", detail: "no base version" });
        return;
      }
      const n = WRITE_ID.exec(functionCallId);
      respond(
        functionCallId,
        hub.write({
          id: surfaceId,
          field,
          value: args.value,
          by: clientId,
          session: n?.[1],
          writeId: n ? Number(n[2]) : undefined,
          base: args.base,
        }),
      );
    } else if ("action" in m) {
      const a = m.action;
      const profile = a.metadata?.extensions?.[PROFILE] as ActionProfile | undefined;
      const actionId = profile?.actionId ?? "";
      const obj = hub.get(a.surfaceId);
      const name = obj ? actionFor(formOf(obj), obj, a.name) : undefined;
      const { base, ...input } = a.context as Json;
      const result: Outcome =
        !obj || !name
          ? { accepted: false, refusal: "gone", detail: `no action ${a.name}` }
          : await hub.run({
              id: a.surfaceId,
              action: name,
              input,
              by: clientId,
              base: typeof base === "number" ? base : 0,
            });
      if (!shown.has(a.surfaceId)) return;
      const status: ActionStatus = result.accepted
        ? { status: "done", error: "", actionId }
        : {
            status: "failed",
            error: `${result.refusal}${result.detail ? `: ${result.detail}` : ""}`,
            actionId,
          };
      local.set(a.surfaceId, { ...local.get(a.surfaceId), [a.name]: status });
      send({
        version: v,
        updateDataModel: { surfaceId: a.surfaceId, path: actionStatusPath(a.name), value: status },
      });
    }
  });

  return () => {
    offHub?.();
    offMessages();
  };
}

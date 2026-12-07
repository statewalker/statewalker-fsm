import type { ClientAction, Component, ServerMessage } from "./a2ui-protocol.ts";
import { type Client, ordered } from "./client.ts";
import type { InputRequest, PropertySchema, StateData } from "./protocol.ts";

/**
 * A client of the protocol that speaks A2UI v0.9 to its renderer: one surface per state data
 * object, components generated from the request's schema, actions turned back into writes.
 */
export class A2uiView {
  /** Every message sent to the renderer, in order. */
  readonly messages: ServerMessage[] = [];
  #open = new Set<string>();

  constructor(
    readonly client: Client,
    readonly send: (message: ServerMessage) => void = () => {},
  ) {
    client.listen((event) => {
      if (event.type === "snapshot")
        for (const o of ordered(client.objects.values())) this.#show(o);
      else if (event.type === "changed") this.#show(event.object);
      else this.#close(event.id);
    });
    for (const o of ordered(client.objects.values())) this.#show(o);
  }

  /** An A2UI action from the renderer: `submit` answers the request, `decline` declines it. */
  async handleAction({ action }: ClientAction): Promise<boolean> {
    const request = this.client.objects.get(action.surfaceId);
    if (request?.type !== "request") return false;
    const result = await this.client.write(
      request.id,
      action.name === "decline"
        ? { action: "decline", reason: String(action.context.reason ?? "") }
        : { action: "accept", value: answerFromContext(request, action.context) },
    );
    if (result.type === "refused" && this.#open.has(request.id)) {
      const text = `Refused (${result.reason})${result.detail ? `: ${result.detail}` : ""}`;
      this.#emit({ updateDataModel: { surfaceId: request.id, path: "/error", value: text } });
    }
    return result.type === "accepted";
  }

  #show(o: StateData) {
    if (o.type === "request" && (o.status === "withdrawn" || o.status === "expired")) {
      this.#close(o.id);
      return;
    }
    if (!this.#open.has(o.id)) {
      this.#open.add(o.id);
      this.#emit({ createSurface: { surfaceId: o.id, slot: o.owner, title: titleOf(o) } });
      this.#emit({ updateComponents: { surfaceId: o.id, components: componentsOf(o) } });
    }
    this.#emit({ updateDataModel: { surfaceId: o.id, path: "/", value: dataModelOf(o) } });
  }

  #close(id: string) {
    if (this.#open.delete(id)) this.#emit({ deleteSurface: { surfaceId: id } });
  }

  #emit(message: ServerMessage) {
    this.messages.push(message);
    this.send(message);
  }
}

const titleOf = (o: StateData) => (o.type === "display" ? undefined : (o.display?.title ?? o.kind));

function dataModelOf(o: StateData): Record<string, unknown> {
  if (o.type === "display") return { text: o.text };
  const status =
    o.status === "open"
      ? "Open"
      : `${o.status[0].toUpperCase()}${o.status.slice(1)} by ${o.answeredBy}`;
  return { answer: { ...o.default }, status, error: "", reason: "" };
}

/** The flat component list of a surface: root `Column`, fields from the schema, buttons. */
export function componentsOf(o: StateData): Component[] {
  if (o.type === "display") {
    return [
      { id: "root", component: "Column", children: ["text"] },
      { id: "text", component: "Text", text: { path: "/text" }, variant: "markdown" },
    ];
  }
  const fields = Object.entries(o.schema.properties).map(([key, p]) => fieldOf(key, p, o));
  const context = Object.fromEntries(
    Object.keys(o.schema.properties).map((k) => [k, { path: `/answer/${k}` }]),
  );
  return [
    {
      id: "root",
      component: "Column",
      children: ["message", ...fields.map((f) => f.id), "status", "error", "submit", "decline"],
    },
    { id: "message", component: "Text", text: o.message },
    ...fields,
    { id: "status", component: "Text", text: { path: "/status" } },
    { id: "error", component: "Text", text: { path: "/error" } },
    { id: "submit-label", component: "Text", text: o.display?.submitLabel ?? "Submit" },
    {
      id: "submit",
      component: "Button",
      child: "submit-label",
      action: { name: "submit", context },
    },
    { id: "decline-label", component: "Text", text: "Decline" },
    {
      id: "decline",
      component: "Button",
      child: "decline-label",
      action: { name: "decline", context: { reason: { path: "/reason" } } },
    },
  ];
}

function fieldOf(key: string, p: PropertySchema, r: InputRequest): Component {
  const label = `${p.title ?? key}${r.schema.required?.includes(key) ? " *" : ""}`;
  const value = { path: `/answer/${key}` };
  const id = `field-${key}`;
  if (p.enum) {
    return {
      id,
      component: "ChoicePicker",
      label,
      variant: "mutuallyExclusive",
      options: p.enum.map((v) => ({ label: v, value: v })),
      value,
    };
  }
  if (p.type === "boolean") return { id, component: "CheckBox", label, value };
  const variant = p.type === "string" ? "shortText" : "number";
  return { id, component: "TextField", label, value, variant };
}

/** Back from the action's resolved context to an answer: schema keys only, numbers parsed. */
function answerFromContext(r: InputRequest, context: Record<string, unknown>) {
  const answer: Record<string, unknown> = {};
  for (const [key, p] of Object.entries(r.schema.properties)) {
    let v = context[key];
    if (v === undefined || v === "" || v === null) continue;
    if (Array.isArray(v)) v = v[0]; // ChoicePicker values are lists
    if ((p.type === "number" || p.type === "integer") && typeof v === "string") v = Number(v);
    answer[key] = v;
  }
  return answer;
}

export interface SurfaceState {
  title?: string;
  slot: string;
  components: Record<string, Component>;
  dataModel: unknown;
}

/** The renderer's side: apply A2UI messages to the surfaces they describe. */
export function applyMessages(
  messages: ServerMessage[],
  surfaces = new Map<string, SurfaceState>(),
): Map<string, SurfaceState> {
  for (const m of messages) {
    if ("createSurface" in m) {
      const { surfaceId, slot, title } = m.createSurface;
      surfaces.set(surfaceId, { slot, title, components: {}, dataModel: {} });
    } else if ("updateComponents" in m) {
      const s = surfaces.get(m.updateComponents.surfaceId);
      for (const c of m.updateComponents.components) if (s) s.components[c.id] = c;
    } else if ("updateDataModel" in m) {
      const s = surfaces.get(m.updateDataModel.surfaceId);
      if (s) s.dataModel = setAt(s.dataModel, m.updateDataModel.path, m.updateDataModel.value);
    } else {
      surfaces.delete(m.deleteSurface.surfaceId);
    }
  }
  return surfaces;
}

function setAt(model: unknown, path: string, value: unknown): unknown {
  const keys = path.split("/").filter(Boolean);
  if (!keys.length) return structuredClone(value);
  const root = structuredClone((model ?? {}) as Record<string, unknown>);
  let node = root;
  for (const k of keys.slice(0, -1)) {
    node[k] ??= {};
    node = node[k] as Record<string, unknown>;
  }
  node[keys[keys.length - 1]] = structuredClone(value);
  return root;
}

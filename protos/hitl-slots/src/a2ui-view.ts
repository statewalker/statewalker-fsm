// An A2UI view: turns the slot's elements into A2UI v0.9-shaped messages (one surface per
// element, components generated from the request's schema) and A2UI actions back into answers.
// `surfaces()` is what a client holding these messages shows.
import type { Slots } from "@statewalker/shared-slots";
import {
  type Answerer,
  type AnswerResult,
  type RequestElement,
  refused,
  type UiElement,
  uiElementsSlot,
} from "./elements.ts";
import type { ClientAction, Component, ServerMessage } from "./protocol.ts";

export interface Surface {
  surfaceId: string;
  slot: string;
  title?: string;
  components: Component[];
  data: Record<string, unknown>;
}

export class A2uiView {
  readonly messages: ServerMessage[] = [];
  private readonly store = new Map<string, Surface>();
  private shown = new Set<string>();
  private readonly off: () => void;

  constructor(
    private readonly slots: Slots,
    private readonly by: Answerer = { kind: "person" },
  ) {
    this.off = slots.observe(uiElementsSlot, (entries) => {
      for (const [address, el] of entries) if (!this.shown.has(address)) this.open(el);
      for (const address of this.shown) {
        if (!entries.has(address)) this.send({ deleteSurface: { surfaceId: address } });
      }
      this.shown = new Set(entries.keys());
    });
  }

  surfaces(): Surface[] {
    return [...this.store.values()];
  }

  /** An A2UI action from the client: `submit` answers with its context, `decline` declines. */
  handleAction({ action }: ClientAction): AnswerResult {
    const el = this.slots.get(uiElementsSlot, action.surfaceId);
    if (el?.kind !== "input") return refused(`${action.surfaceId} is not an open request`);
    if (action.name === "decline") return el.decline(String(action.context.reason ?? ""), this.by);
    if (action.name === "submit") return el.answer(coerce(el, action.context), this.by);
    return refused(`unknown action ${action.name}`);
  }

  dispose() {
    this.off();
  }

  private open(el: UiElement) {
    const surfaceId = el.address;
    const slot = el.kind === "display" ? "display" : "requests";
    const title = el.kind === "display" ? undefined : el.message;
    this.send({ createSurface: { surfaceId, slot, ...(title ? { title } : {}) } });
    this.send({ updateComponents: { surfaceId, components: components(el) } });
    if (el.kind === "input") {
      this.send({ updateDataModel: { surfaceId, path: "/", value: { ...(el.default ?? {}) } } });
    }
  }

  private send(message: ServerMessage) {
    this.messages.push(message);
    apply(this.store, message);
  }
}

function components(el: UiElement): Component[] {
  if (el.kind === "display") {
    return [
      { id: "root", component: "Column", children: ["text"] },
      { id: "text", component: "Text", text: el.text, format: el.format },
    ];
  }
  const names = Object.keys(el.schema.properties);
  const required = new Set(el.schema.required ?? []);
  const fields: Component[] = names.map((name) => {
    const f = el.schema.properties[name];
    const label = `${f.title ?? name}${required.has(name) ? " *" : ""}`;
    const value = { path: `/${name}` };
    if (f.enum) {
      const options = f.enum.map((v) => ({ value: v, label: v }));
      return { id: `field-${name}`, component: "ChoicePicker", label, value, options };
    }
    if (f.type === "boolean") return { id: `field-${name}`, component: "CheckBox", label, value };
    const textFieldType =
      f.type === "string" ? (f.format === "uri" ? "url" : "shortText") : "number";
    const hint = f.description ? { placeholder: f.description } : {};
    return { id: `field-${name}`, component: "TextField", label, value, textFieldType, ...hint };
  });
  const context = Object.fromEntries(names.map((n) => [n, { path: `/${n}` }]));
  return [
    {
      id: "root",
      component: "Column",
      children: ["message", ...fields.map((f) => f.id), "actions"],
    },
    { id: "message", component: "Text", text: el.message },
    ...fields,
    { id: "actions", component: "Row", children: ["submit", "decline"] },
    { id: "submit", component: "Button", label: "Submit", action: { name: "submit", context } },
    {
      id: "decline",
      component: "Button",
      label: "Decline",
      action: { name: "decline", context: { reason: { path: "/_reason" } } },
    },
  ];
}

/** Client values are strings: read them back as the schema's types; drop empty optionals. */
function coerce(el: RequestElement, context: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const [name, v] of Object.entries(context)) {
    const f = el.schema.properties[name];
    if (v === undefined || v === "" || !f) continue;
    out[name] =
      (f.type === "number" || f.type === "integer") && typeof v === "string" ? Number(v) : v;
  }
  return out;
}

function apply(store: Map<string, Surface>, message: ServerMessage) {
  if ("createSurface" in message) {
    const { surfaceId, slot, title } = message.createSurface;
    store.set(surfaceId, {
      surfaceId,
      slot,
      ...(title ? { title } : {}),
      components: [],
      data: {},
    });
  } else if ("updateComponents" in message) {
    const s = store.get(message.updateComponents.surfaceId);
    if (!s) return;
    const byId = new Map(s.components.map((c) => [c.id, c]));
    for (const c of message.updateComponents.components) byId.set(c.id, c);
    s.components = [...byId.values()];
  } else if ("updateDataModel" in message) {
    const s = store.get(message.updateDataModel.surfaceId);
    if (!s) return;
    const { path, value } = message.updateDataModel;
    if (path === "/") s.data = value as Record<string, unknown>;
    else s.data = { ...s.data, [path.slice(1)]: value };
  } else {
    store.delete(message.deleteSurface.surfaceId);
  }
}

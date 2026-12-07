// PROTOTYPE - throwaway. An A2UI view: one surface per entry of state data, its components
// generated from the request's schema; A2UI actions come back as writes.

import type { Slots } from "@statewalker/shared-slots";
import type { ClientAction, Component, ServerMessage } from "./a2ui-protocol.ts";
import { type EntryChange, observeEntries, stateDataSlot } from "./adapter.ts";
import type { Answerer, StateData, WriteResult } from "./state-data.ts";

/** The flat component list of one entry; root id "root", bindings into `/answer/<field>`. */
export function componentsOf(d: StateData): Component[] {
  const children: string[] = [];
  const out: Component[] = [];
  const add = (c: Component) => {
    out.push(c);
    return c.id;
  };
  d.blocks.forEach((b, i) => {
    children.push(add({ id: `block-${i}`, component: "Text", text: b.text, variant: "markdown" }));
  });
  const r = d.request;
  if (r) {
    children.push(add({ id: "message", component: "Text", text: r.message, variant: "h3" }));
    for (const [name, f] of Object.entries(r.schema.properties)) {
      const value = { path: `/answer/${name}` };
      const label = f.title ?? name;
      const id = `field-${name}`;
      if (f.enum) {
        const options = f.enum.map((v) => ({ label: v, value: v }));
        children.push(
          add({
            id,
            component: "ChoicePicker",
            label,
            options,
            value,
            variant: "mutuallyExclusive",
          }),
        );
      } else if (f.type === "boolean") {
        children.push(add({ id, component: "CheckBox", label, value }));
      } else {
        const variant = f.type === "string" ? "shortText" : "number";
        children.push(add({ id, component: "TextField", label, value, variant }));
      }
    }
    children.push(add({ id: "status", component: "Text", text: { path: "/status" } }));
    add({ id: "submit-label", component: "Text", text: "Submit" });
    add({ id: "decline-label", component: "Text", text: "Decline" });
    const submit = { name: "answer", context: { value: { path: "/answer" } } };
    const decline = { name: "decline", context: { reason: "declined" } };
    const buttons = [
      add({
        id: "submit",
        component: "Button",
        child: "submit-label",
        variant: "primary",
        action: submit,
      }),
      add({ id: "decline", component: "Button", child: "decline-label", action: decline }),
    ];
    children.push(add({ id: "actions", component: "Row", children: buttons }));
  }
  for (const i of d.intents) {
    add({ id: `intent-${i.name}-label`, component: "Text", text: i.label });
    const action = { name: `intent:${i.name}`, context: { input: {} } };
    children.push(
      add({ id: `intent-${i.name}`, component: "Button", child: `intent-${i.name}-label`, action }),
    );
  }
  return [{ id: "root", component: "Column", children }, ...out];
}

export class A2uiView {
  readonly messages: ServerMessage[] = [];
  private readonly surfaces = new Map<string, string>(); // surfaceId -> components JSON
  private readonly off: () => void;

  constructor(
    private readonly slots: Slots,
    readonly as: Answerer,
    private readonly send: (m: ServerMessage) => void = () => {},
  ) {
    this.off = observeEntries(slots, (changes) => {
      for (const c of changes) this.apply(c);
    });
  }

  private emit(m: ServerMessage) {
    this.messages.push(m);
    this.send(m);
  }

  private apply(c: EntryChange) {
    if (c.type === "removed") {
      this.surfaces.delete(c.last.data.address);
      return this.emit({ deleteSurface: { surfaceId: c.last.data.address } });
    }
    const d = c.entry.data;
    const surfaceId = d.address;
    const components = componentsOf(d);
    const json = JSON.stringify(components);
    const status = d.request?.status ?? "";
    if (!this.surfaces.has(surfaceId)) {
      this.emit({
        createSurface: { surfaceId, slot: "main", title: d.request?.message ?? d.state },
      });
      this.emit({ updateComponents: { surfaceId, components } });
      const answer = d.request?.answer ?? d.request?.default ?? {};
      this.emit({ updateDataModel: { surfaceId, path: "/", value: { answer, status } } });
    } else {
      if (this.surfaces.get(surfaceId) !== json)
        this.emit({ updateComponents: { surfaceId, components } });
      this.emit({ updateDataModel: { surfaceId, path: "/status", value: status } });
    }
    this.surfaces.set(surfaceId, json);
  }

  /** Turns an A2UI action into a write; a refusal is returned and shown on the surface. */
  async handleAction({ action }: ClientAction): Promise<WriteResult> {
    const entry = this.slots.get(stateDataSlot, action.surfaceId);
    const ctx = action.context;
    let result: WriteResult = { accepted: false, refusal: "gone" };
    if (entry && action.name === "answer")
      result = await entry.answer(ctx.value as Record<string, unknown>, this.as);
    else if (entry && action.name === "decline")
      result = await entry.decline(String(ctx.reason), this.as);
    else if (entry && action.name.startsWith("intent:")) {
      const intent = entry.intents.find((i) => `intent:${i.name}` === action.name);
      if (intent) result = await intent.call((ctx.input ?? {}) as Record<string, unknown>, this.as);
    }
    if (!result.accepted && this.surfaces.has(action.surfaceId)) {
      this.emit({
        updateDataModel: { surfaceId: action.surfaceId, path: "/error", value: result.refusal },
      });
    }
    return result;
  }

  dispose() {
    this.off();
  }
}

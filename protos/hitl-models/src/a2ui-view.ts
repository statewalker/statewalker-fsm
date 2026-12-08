// PROTOTYPE - throwaway. An A2UI view: one surface per model (surfaceId = address). Blocks are
// Texts bound to `/blocks/<i>/text`, fields are inputs bound to `/fields/<name>` (two-way: an edit
// becomes `field.set`), one Button per action with `enabled` bound to `/actions/<name>/enabled`.
// Model changes become `updateDataModel` of the paths that changed.

import type { Slots } from "@statewalker/shared-slots";
import type { DataChange } from "./a2ui-client.ts";
import type { ClientAction, Component, ServerMessage } from "./a2ui-protocol.ts";
import {
  ANONYMOUS,
  type Answerer,
  type DisplayModel,
  isForm,
  modelSlot,
  type WriteResult,
} from "./models.ts";

const GONE: WriteResult = { accepted: false, refusal: "gone" };

/** The flat component list of a model; root id "root". */
export function componentsOf(m: DisplayModel): Component[] {
  const children: string[] = [];
  const out: Component[] = [];
  const add = (c: Component) => {
    out.push(c);
    return c.id;
  };
  m.blocks.forEach((_, i) => {
    const text = { path: `/blocks/${i}/text` };
    children.push(add({ id: `block-${i}`, component: "Text", text, variant: "markdown" }));
  });
  if (isForm(m)) {
    children.push(add({ id: "message", component: "Text", text: m.message, variant: "h3" }));
    for (const f of Object.values(m.fields)) {
      const value = { path: `/fields/${f.name}` };
      const label = f.schema.title ?? f.name;
      const id = `field-${f.name}`;
      if (f.schema.enum) {
        const options = f.schema.enum.map((v) => ({ label: v, value: v }));
        const variant = "mutuallyExclusive";
        children.push(add({ id, component: "ChoicePicker", label, options, value, variant }));
      } else if (f.schema.type === "boolean") {
        children.push(add({ id, component: "CheckBox", label, value }));
      } else {
        const variant = f.schema.type === "string" ? "shortText" : "number";
        children.push(add({ id, component: "TextField", label, value, variant }));
      }
      const error = { path: `/errors/${f.name}` };
      children.push(add({ id: `${id}-error`, component: "Text", text: error, variant: "caption" }));
    }
    children.push(add({ id: "status", component: "Text", text: { path: "/status" } }));
  }
  const buttons: string[] = [];
  for (const a of Object.values(m.actions)) {
    add({ id: `action-${a.name}-label`, component: "Text", text: a.label });
    buttons.push(
      add({
        id: `action-${a.name}`,
        component: "Button",
        child: `action-${a.name}-label`,
        enabled: { path: `/actions/${a.name}/enabled` },
        action: { name: a.name, context: { version: { path: "/version" } } },
      }),
    );
    const error = { path: `/actions/${a.name}/error` };
    children.push(add({ id: `action-${a.name}-error`, component: "Text", text: error }));
  }
  if (buttons.length) children.push(add({ id: "actions", component: "Row", children: buttons }));
  return [{ id: "root", component: "Column", children }, ...out];
}

/** The surface's data model. */
export function dataOf(m: DisplayModel): Record<string, unknown> {
  const form = isForm(m) ? m : undefined;
  const fields = Object.values(form?.fields ?? {});
  return {
    version: m.version,
    status: form?.status ?? "shown",
    blocks: m.blocks.map((b) => ({ text: b.text, value: b.value ?? null })),
    fields: Object.fromEntries(fields.map((f) => [f.name, f.value])),
    errors: Object.fromEntries(fields.map((f) => [f.name, f.error])),
    actions: Object.fromEntries(
      Object.values(m.actions).map((a) => [
        a.name,
        { label: a.label, enabled: a.enabled, status: a.status, error: a.error },
      ]),
    ),
  };
}

/** The messages that bring `data` from `prev`: one per changed field, one per other changed key. */
function dataUpdates(
  surfaceId: string,
  prev: Record<string, unknown>,
  data: Record<string, unknown>,
) {
  const out: ServerMessage[] = [];
  const differ = (a: unknown, b: unknown) => JSON.stringify(a) !== JSON.stringify(b);
  for (const [key, value] of Object.entries(data)) {
    if (key === "fields") {
      const before = prev.fields as Record<string, unknown>;
      for (const [name, v] of Object.entries(value as Record<string, unknown>)) {
        if (differ(before[name], v)) {
          out.push({ updateDataModel: { surfaceId, path: `/fields/${name}`, value: v } });
        }
      }
    } else if (differ(prev[key], value)) {
      out.push({ updateDataModel: { surfaceId, path: `/${key}`, value } });
    }
  }
  return out;
}

function openingMessages(m: DisplayModel): ServerMessage[] {
  const surfaceId = m.address;
  const title = isForm(m) ? m.message : `${m.state} ${m.key}`;
  return [
    { createSurface: { surfaceId, slot: "main", title } },
    { updateComponents: { surfaceId, components: componentsOf(m) } },
    { updateDataModel: { surfaceId, path: "/", value: dataOf(m) } },
  ];
}

/** An A2UI action run on the model: `context.version` is what the surface showed. */
function runAction(m: DisplayModel | undefined, a: ClientAction["action"], by: Answerer) {
  const action = m?.actions[a.name];
  if (!action) return Promise.resolve(GONE);
  const input = (a.context.input ?? {}) as Record<string, unknown>;
  const version = typeof a.context.version === "number" ? a.context.version : undefined;
  return action.run(input, by, version);
}

interface Shown {
  model: DisplayModel;
  components: string;
  data: Record<string, unknown>;
  off: () => void;
}

export class A2uiView {
  readonly messages: ServerMessage[] = [];
  private readonly shown = new Map<string, Shown>();
  private readonly off: () => void;

  constructor(
    slots: Slots,
    readonly as: Answerer,
    private readonly send: (m: ServerMessage) => void = () => {},
  ) {
    this.off = slots.observe(modelSlot, (entries) => {
      for (const [address, model] of entries) if (!this.shown.has(address)) this.open(model);
      for (const [address, s] of this.shown) {
        if (entries.has(address)) continue;
        s.off();
        this.shown.delete(address);
        this.emit({ deleteSurface: { surfaceId: address } });
      }
    });
  }

  private emit(m: ServerMessage) {
    this.messages.push(m);
    this.send(m);
  }

  private open(model: DisplayModel) {
    const surfaceId = model.address;
    for (const m of openingMessages(model)) this.emit(m);
    const shown: Shown = {
      model,
      components: JSON.stringify(componentsOf(model)),
      data: dataOf(model),
      off: model.onUpdate(() => {
        const components = componentsOf(model);
        const json = JSON.stringify(components);
        if (json !== shown.components) this.emit({ updateComponents: { surfaceId, components } });
        const data = dataOf(model);
        for (const m of dataUpdates(surfaceId, shown.data, data)) this.emit(m);
        Object.assign(shown, { components: json, data });
      }),
    };
    this.shown.set(surfaceId, shown);
  }

  /** An A2UI action from the surface: runs the model's action under this view's identity. */
  handleAction({ action }: ClientAction): Promise<WriteResult> {
    return runAction(this.shown.get(action.surfaceId)?.model, action, this.as);
  }

  /** A two-way bound input changed: `/fields/<name>` becomes a draft write. */
  handleDataChange({ surfaceId, path, value }: DataChange): Promise<WriteResult> | undefined {
    const name = /^\/fields\/([^/]+)$/.exec(path)?.[1];
    const m = this.shown.get(surfaceId)?.model;
    const field = m && name && isForm(m) ? m.fields[name] : undefined;
    return field?.set(value, this.as);
  }

  dispose() {
    this.off();
    for (const s of this.shown.values()) s.off();
  }
}

/**
 * What a statewalker-platform page would hand to system.a2ui's
 * `process(messages, { origin: "server", onAction })`: the surface's opening messages, and an
 * `onAction` running the model's action. `subscribe` streams later changes to `process` too.
 */
export function toPlatformA2ui(model: DisplayModel, by: Answerer = ANONYMOUS) {
  return {
    messages: openingMessages(model),
    onAction: (action: ClientAction | ClientAction["action"]) =>
      runAction(model, "action" in action ? action.action : action, by),
    subscribe(process: (messages: ServerMessage[]) => void): () => void {
      let data = dataOf(model);
      let components = JSON.stringify(componentsOf(model));
      return model.onUpdate(() => {
        const out: ServerMessage[] = [];
        const next = componentsOf(model);
        if (JSON.stringify(next) !== components) {
          components = JSON.stringify(next);
          out.push({ updateComponents: { surfaceId: model.address, components: next } });
        }
        const d = dataOf(model);
        out.push(...dataUpdates(model.address, data, d));
        data = d;
        if (out.length) process(out);
      });
    },
  };
}

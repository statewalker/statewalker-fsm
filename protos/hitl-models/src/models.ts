// PROTOTYPE - throwaway. The observable models views render: a DisplayModel (blocks plus
// actions) and a FormModel (a display plus a request: fields with drafts, a submit action).
// The same classes run in the engine and, as proxies, at the far end of a MessagePort: `set` and
// `run` go to the model's backend (the engine, or a remote client), and changes come back through
// `fromJSON`, which notifies `onUpdate`.

import { defineKeyedSlot } from "@statewalker/shared-slots";
import { Observable, syncChildren } from "./observable.ts";
import { type AnswerSchema, type FieldSchema, formErrors, type Rule } from "./schema.ts";

export interface Answerer {
  id: string;
  kind: string; // "person", "agent", ...
}

export const ANONYMOUS: Answerer = { id: "anonymous", kind: "person" };

export interface Block {
  kind: "markdown" | "progress";
  text: string;
  /** For progress blocks: 0..1. */
  value?: number;
}

export type Refusal = "stale" | "invalid" | "not-writable" | "gone";

export type WriteResult =
  | { accepted: true; version: number }
  | { accepted: false; refusal: Refusal; detail?: string };

/** Where `set` and `run` go: the engine in process, a remote client elsewhere. */
export interface ModelBackend {
  setField(address: string, name: string, value: unknown, by: Answerer): Promise<WriteResult>;
  run(
    address: string,
    name: string,
    input: Record<string, unknown>,
    by: Answerer,
    version?: number,
  ): Promise<WriteResult>;
}

export type ActionStatus = "idle" | "running" | "done" | "failed";

export class ActionModel extends Observable {
  name = "";
  label = "";
  enabled = true;
  status: ActionStatus = "idle";
  /** The refusal of the last failed run. */
  error = "";

  constructor(private readonly _owner: DisplayModel) {
    super();
  }

  /** Runs the action; `version` is the model version the caller saw (default: this model's). */
  run(input: Record<string, unknown> = {}, by = ANONYMOUS, version = this._owner.version) {
    return this._owner._backend.run(this._owner.address, this.name, input, by, version);
  }
}

export class FieldModel extends Observable {
  name = "";
  schema: FieldSchema = { type: "string" };
  value: unknown = null;
  error = "";

  constructor(private readonly _owner: FormModel) {
    super();
  }

  /** A draft write: last writer wins, no version, no trigger. */
  set(value: unknown, by = ANONYMOUS): Promise<WriteResult> {
    return this._owner._backend.setField(this._owner.address, this.name, value, by);
  }
}

export class DisplayModel extends Observable {
  type: "display" | "form" = "display";
  address = "";
  run = "";
  instance = 0;
  state = "";
  key = "";
  version = 0;
  blocks: Block[] = [];
  actions: Record<string, ActionModel> = {};

  constructor(readonly _backend: ModelBackend) {
    super();
  }

  /** Whether the model still takes writes (a form: until answered). */
  get isOpen(): boolean {
    return true;
  }

  protected override assign(obj: Record<string, unknown>): boolean {
    const { actions, ...rest } = obj;
    const changed = super.assign(rest);
    if (!actions) return changed;
    const json = actions as Record<string, Record<string, unknown>>;
    return syncChildren(this.actions, json, () => new ActionModel(this)) || changed;
  }
}

export type FormStatus = "open" | "answered";

export class FormModel extends DisplayModel {
  override type = "form" as const;
  id = "";
  kind = "";
  message = "";
  schema: AnswerSchema = { type: "object", properties: {} };
  default: Record<string, unknown> | null = null;
  addressee: { kind: string } | null = null;
  rules: Rule[] = [];
  status: FormStatus = "open";
  answer: Record<string, unknown> | null = null;
  answeredBy: Answerer | null = null;
  answeredAt: string | null = null;
  fields: Record<string, FieldModel> = {};

  override get isOpen() {
    return this.status === "open";
  }

  /** The drafts, without empty fields. */
  get values(): Record<string, unknown> {
    const out: Record<string, unknown> = {};
    for (const f of Object.values(this.fields)) {
      if (f.value !== null && f.value !== undefined && f.value !== "") out[f.name] = f.value;
    }
    return out;
  }

  /** Schema and rule problems of `values` (the drafts by default), by field. Pure: a view can
   * call it before sending anything. */
  check(values = this.values): Record<string, string> {
    return formErrors(this.schema, this.rules, values);
  }

  /** Recomputes each field's error and each action's `enabled` from the drafts. */
  revalidate() {
    const errors = this.check();
    for (const f of Object.values(this.fields)) f.error = errors[f.name] ?? "";
    for (const a of Object.values(this.actions)) {
      a.enabled =
        this.isOpen &&
        a.status !== "running" &&
        (a.name !== "submit" || !Object.keys(errors).length);
    }
  }

  protected override assign(obj: Record<string, unknown>): boolean {
    const { fields, ...rest } = obj;
    const changed = super.assign(rest);
    if (!fields) return changed;
    const json = fields as Record<string, Record<string, unknown>>;
    return syncChildren(this.fields, json, () => new FieldModel(this)) || changed;
  }
}

export type AnyModel = DisplayModel | FormModel;

export const isForm = (m: DisplayModel): m is FormModel => m instanceof FormModel;

/** Builds a model (or a proxy) from its JSON. */
export function modelFromJSON(json: Record<string, unknown>, backend: ModelBackend): DisplayModel {
  const model = json.type === "form" ? new FormModel(backend) : new DisplayModel(backend);
  return model.fromJSON(json);
}

/** The slot every view reads: one model per address, registered once, never replaced. */
export const modelSlot = defineKeyedSlot<DisplayModel>("fsm-process:state-data");

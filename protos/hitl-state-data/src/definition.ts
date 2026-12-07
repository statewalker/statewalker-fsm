import type { FsmStateConfig } from "@statewalker/fsm";
import type { AnswerSchema, InputRequest, RequiredUnless } from "./protocol.ts";

// A process definition is data end to end: the chart, and for each state the state data it
// shows and asks on entry and the triggers that turn changes of that data into events.

export interface ProcessDefinition {
  config: FsmStateConfig;
  variables?: Record<string, unknown>;
  states: Record<string, StateDeclaration>;
}

export interface StateDeclaration {
  data: Array<DisplayDeclaration | RequestDeclaration>;
  triggers?: TriggerDeclaration[];
}

export interface DisplayDeclaration {
  type: "display";
  name: string;
  /** Markdown; `{{a.b}}` is replaced by the variable at that path when the state is entered. */
  text: string;
}

export interface RequestDeclaration {
  type: "request";
  name: string;
  kind: string;
  message: string;
  schema: AnswerSchema;
  rules?: RequiredUnless[];
  /** The variable whose value, when set, is the request's default (a prefilled form). */
  defaultFrom?: string;
  display?: InputRequest["display"];
  addressee?: InputRequest["addressee"];
}

export interface TriggerDeclaration {
  /** The request kind this trigger watches, in the same state. */
  request: string;
  /** Paths into the request object ("status", "answer.decision") and the values they must have. */
  when: Record<string, unknown>;
  event: string;
  /** Copy the request's answer into this variable before the event is dispatched. */
  assign?: string;
}

export const getPath = (value: unknown, path: string): unknown =>
  path
    .split(".")
    .reduce<unknown>(
      (v, k) => (v && typeof v === "object" ? (v as Record<string, unknown>)[k] : undefined),
      value,
    );

export const fillTemplate = (text: string, vars: Record<string, unknown>): string =>
  text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, path) => String(getPath(vars, path) ?? ""));

// The contract between a process and its views: one keyed slot holding every open UI element,
// keyed by the element's address `<process>/<state>#<visit>/<name>`.
import { defineKeyedSlot } from "@statewalker/shared-slots";
import type { AnswerSchema } from "./schema.ts";

/** A display block, as the process declares it (data only). */
export interface DisplayDecl {
  kind: "display";
  name: string;
  format: "markdown";
  text: string;
}

/** An input request, as the process declares it (data only). */
export interface RequestDecl {
  kind: "input";
  name: string;
  /** The request kind, e.g. `questions` or `approval`. */
  requestKind: string;
  message: string;
  schema: AnswerSchema;
  default?: Record<string, unknown>;
  /** Who may answer: answerers of this kind only. */
  audience?: { kind: string };
}

export type ElementDecl = DisplayDecl | RequestDecl;

export type Answerer = { kind: string; id?: string };

export type AnswerResult = { ok: true } | { ok: false; reason: string };

interface Placed {
  /** `<process>/<state>#<visit>/<name>`: unique per state visit. */
  address: string;
  state: string;
}

export type DisplayElement = DisplayDecl & Placed;

/** A published request: its declaration plus the callbacks that return the result to its state. */
export type RequestElement = RequestDecl &
  Placed & {
    answer(value: Record<string, unknown>, by?: Answerer): AnswerResult;
    decline(reason: string, by?: Answerer): AnswerResult;
  };

export type UiElement = DisplayElement | RequestElement;

export const uiElementsSlot = defineKeyedSlot<UiElement>("hitl:ui-elements");

export const refused = (reason: string): AnswerResult => ({ ok: false, reason });

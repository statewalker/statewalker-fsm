// The scripted answer file (statewalker-root#769), read and written only here: the answers a
// script gives a run's input requests, in order, instead of a person.
//
//   { "answers": [
//       { "request": "details", "value": { "title": "Taxi", "amount": 12 } },
//       { "request": "root.2/Review/ok", "decline": "not mine", "note": "for the reader" } ] }
//
// A step names its request by key, by address (`<instance>/<state>/<key>`) or by surface id
// (`<instance>/<state>/<visit>/<key>`). Each step is used once: an open request takes the first
// unused step that names it, so a request opened again (a rework loop) takes the next one, and
// concurrent requests of one key (a fan-out's children) take them in the order they are seen.
import type { AnswerWrite } from "../core/index.ts";
import { requestAddressOf } from "./surface-model.ts";

export type AnswerStep = (
  | { request: string; value: Record<string, unknown> }
  | { request: string; decline: string }
) & { note?: string };

export type AnswerScript = { answers: AnswerStep[] };

/** An open request, as the player matches it. */
export type ScriptedRequest = { instance: string; state: string; key: string; surface: string };

/** The answer a script gives an open request: the write, and the index of its step. */
export type ScriptedAnswer<R extends ScriptedRequest = ScriptedRequest> = {
  request: R;
  write: AnswerWrite;
  step: number;
};

export class AnswerScriptError extends Error {}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function decodeStep(raw: unknown, at: string): AnswerStep {
  if (!isObject(raw)) throw new AnswerScriptError(`${at} must be an object`);
  const { request, value, decline, note } = raw;
  if (typeof request !== "string" || !request) {
    throw new AnswerScriptError(`${at} needs "request", a request's key, address or surface id`);
  }
  if ((value === undefined) === (decline === undefined)) {
    throw new AnswerScriptError(`${at} needs either "value" or "decline"`);
  }
  if (note !== undefined && typeof note !== "string") {
    throw new AnswerScriptError(`${at}: "note" must be a string`);
  }
  const extra = note !== undefined ? { note } : {};
  if (decline !== undefined) {
    if (typeof decline !== "string") throw new AnswerScriptError(`${at}: "decline" is a reason`);
    return { request, decline, ...extra };
  }
  if (!isObject(value)) throw new AnswerScriptError(`${at}: "value" must be an object`);
  return { request, value, ...extra };
}

/** Reads an answer script; throws `AnswerScriptError` saying what is wrong. */
export function decodeAnswerScript(text: string): AnswerScript {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new AnswerScriptError(`the answer script is not JSON: ${(error as Error).message}`);
  }
  if (!isObject(raw)) throw new AnswerScriptError("the answer script must be an object");
  if (!Array.isArray(raw.answers)) {
    throw new AnswerScriptError('the answer script\'s "answers" must be a list');
  }
  return { answers: raw.answers.map((step, i) => decodeStep(step, `answers[${i}]`)) };
}

/** Writes an answer script. */
export function encodeAnswerScript(script: AnswerScript): string {
  return `${JSON.stringify({ answers: script.answers.map((s, i) => decodeStep(s, `answers[${i}]`)) }, null, 2)}\n`;
}

const names = (step: AnswerStep, r: ScriptedRequest) =>
  step.request === r.key ||
  step.request === r.surface ||
  step.request === requestAddressOf(r.instance, r);

const writeOf = (step: AnswerStep): AnswerWrite =>
  "decline" in step
    ? { action: "decline", reason: step.decline }
    : { action: "accept", value: step.value };

/** Plays a script: which step answers which open request, each step and request once. */
export function answerScriptPlayer(script: AnswerScript) {
  const used = new Set<number>();
  const answered = new Set<string>();
  return {
    /** The next answer to give among the open requests; undefined when the script has none. */
    next<R extends ScriptedRequest>(open: R[]): ScriptedAnswer<R> | undefined {
      for (const request of open) {
        if (answered.has(request.surface)) continue;
        const step = script.answers.findIndex((s, i) => !used.has(i) && names(s, request));
        if (step < 0) continue;
        used.add(step);
        answered.add(request.surface);
        return { request, write: writeOf(script.answers[step]), step };
      }
      return undefined;
    },
    /** The steps not used yet. */
    remaining: (): AnswerStep[] => script.answers.filter((_, i) => !used.has(i)),
  };
}

export type AnswerScriptPlayer = ReturnType<typeof answerScriptPlayer>;

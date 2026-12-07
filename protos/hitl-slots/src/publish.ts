// Publishing a state's elements on the slot: binds the declarations to callbacks that return an
// answer to the state, decides first-answer-wins, and withdraws a request once it is answered.
import type { Slots } from "@statewalker/shared-slots";
import {
  type Answerer,
  type AnswerResult,
  type ElementDecl,
  type RequestDecl,
  refused,
  type UiElement,
  uiElementsSlot,
} from "./elements.ts";
import { validate } from "./schema.ts";

/** What a state does with an answer: an event to dispatch, or a refusal (the request stays open). */
export type Outcome = { event: string } | { refuse: string };

export interface AnswerHandlers {
  answered?(name: string, value: Record<string, unknown>): Outcome;
  declined?(name: string, reason: string): Outcome;
}

export interface Published {
  /** The declarations still open (answered requests left out): what a snapshot keeps. */
  open(): ElementDecl[];
  dispose(): void;
}

export function publishElements(
  slots: Slots,
  prefix: string,
  state: string,
  decls: ElementDecl[],
  handlers: AnswerHandlers,
  dispatch: (event: string) => void,
): Published {
  const live = new Map<string, { decl: ElementDecl; dispose: () => void }>();
  for (const decl of decls) {
    const address = `${prefix}/${decl.name}`;
    const element: UiElement =
      decl.kind === "display"
        ? { ...decl, address, state }
        : bindRequest(decl, address, state, handlers, () => close(decl.name), dispatch);
    live.set(decl.name, { decl, dispose: slots.register(uiElementsSlot, address, element) });
  }
  function close(name: string) {
    live.get(name)?.dispose();
    live.delete(name);
  }
  return {
    open: () => [...live.values()].map((e) => e.decl),
    dispose: () => {
      for (const name of [...live.keys()]) close(name);
    },
  };
}

function bindRequest(
  decl: RequestDecl,
  address: string,
  state: string,
  handlers: AnswerHandlers,
  withdraw: () => void,
  dispatch: (event: string) => void,
): UiElement {
  let settled = false;
  const settle = (by: Answerer | undefined, decide: () => Outcome | undefined): AnswerResult => {
    if (settled) return refused(`${address} is already answered`);
    if (decl.audience && by && by.kind !== decl.audience.kind) {
      return refused(`${address} is for answerers of kind ${decl.audience.kind}`);
    }
    const outcome = decide() ?? { refuse: "the state takes no such answer" };
    if ("refuse" in outcome) return refused(outcome.refuse);
    settled = true;
    withdraw();
    dispatch(outcome.event);
    return { ok: true };
  };
  return {
    ...decl,
    address,
    state,
    answer: (value, by) =>
      settle(by, () => {
        const problems = validate(decl.schema, value);
        if (problems.length > 0) return { refuse: problems.join("; ") };
        return handlers.answered?.(decl.name, value);
      }),
    decline: (reason, by) => settle(by, () => handlers.declined?.(decl.name, reason)),
  };
}

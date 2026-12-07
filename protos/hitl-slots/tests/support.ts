import { Slots } from "@statewalker/shared-slots";
import { A2uiView, type Surface } from "../src/a2ui-view.ts";
import { SlotsEngine } from "../src/engine.ts";
import { expenseProcess } from "../src/expense.ts";
import type { ActionDef, ClientAction } from "../src/protocol.ts";
import { isBinding } from "../src/protocol.ts";
import { TextView } from "../src/text-view.ts";

export const expense = { title: "Taxi", amount: 42.5, receipt: "run:files/receipt-1.pdf" };

/** A running process with a text view and an A2UI view attached from the start. */
export async function startWithViews() {
  const slots = new Slots();
  const text = new TextView(slots);
  const a2ui = new A2uiView(slots);
  const engine = new SlotsEngine(expenseProcess, slots);
  await engine.start();
  return { slots, engine, text, a2ui };
}

/** Answer Collect through the text view: the process moves on to Review. */
export async function toReview(engine: SlotsEngine, text: TextView) {
  text.answer("expense/Collect#1/questions", expense);
  await engine.idle();
}

/**
 * What an A2UI client does when a button is pressed: the user's edits go into the data model,
 * then the button's action context is resolved against it.
 */
export function press(
  surface: Surface,
  buttonId: string,
  edits: Record<string, unknown>,
): ClientAction {
  const data = { ...surface.data, ...edits };
  const button = surface.components.find((c) => c.id === buttonId);
  if (!button) throw new Error(`no ${buttonId} in ${surface.surfaceId}`);
  const action = button.action as ActionDef;
  const context = Object.fromEntries(
    Object.entries(action.context ?? {}).map(([k, v]) => [
      k,
      isBinding(v) ? data[v.path.slice(1)] : v,
    ]),
  );
  return {
    action: {
      surfaceId: surface.surfaceId,
      name: action.name,
      sourceComponentId: buttonId,
      context,
    },
  };
}

export function surface(view: A2uiView, surfaceId: string): Surface {
  const s = view.surfaces().find((x) => x.surfaceId === surfaceId);
  if (!s) throw new Error(`no surface ${surfaceId}`);
  return s;
}

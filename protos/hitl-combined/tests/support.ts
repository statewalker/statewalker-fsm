import { Commands, CommandsRegistry } from "@statewalker/shared-commands";
import { Slots } from "@statewalker/shared-slots";
import { A2uiClient } from "../src/a2ui-client.ts";
import { A2uiView } from "../src/a2ui-view.ts";
import { mirrorStateData } from "../src/adapter.ts";
import { Engine } from "../src/engine.ts";
import { expense } from "../src/expense.ts";
import { TextView } from "../src/text-view.ts";

export const now = () => "2026-12-07T10:00:00.000Z";
export const alice = { id: "alice", kind: "person" };
export const bob = { id: "bob", kind: "person" };
export const robot = { id: "robot", kind: "agent" };

/** Lets microtask-reconciled views and MessagePort messages catch up. */
export const settle = () => new Promise((r) => setTimeout(r, 5));

export async function startExpense(run = "exp-1") {
  return host(await Engine.start(expense, run, { now }));
}

export async function restoreExpense(snapshot: string) {
  return host(await Engine.restore(expense, snapshot, { now }));
}

/** An engine with its slot and command bus mirrored. */
export function host(engine: Engine) {
  const slots = new Slots();
  const commands = Commands.create();
  const registry = CommandsRegistry.create();
  const unmirror = mirrorStateData(engine, slots, { commands, registry });
  return { engine, slots, commands, registry, unmirror };
}

/** An A2UI view wired to a stand-in renderer. */
export function a2ui(slots: Slots, as = alice) {
  const client = new A2uiClient();
  const view = new A2uiView(slots, as, (m) => client.apply(m));
  return { view, client };
}

export const text = (slots: Slots, as = bob) => new TextView(slots, as);

export const surfacesOf = (client: A2uiClient) => JSON.stringify([...client.surfaces.entries()]);

export const expenseAnswer = { title: "Lunch", amount: 42, receipt: "run:files/receipt-1.pdf" };

/** Answers Collect through an A2UI view, the way a user would: edit fields, click submit. */
export async function submitCollect(view: A2uiView, client: A2uiClient, address: string) {
  for (const [k, v] of Object.entries(expenseAnswer)) client.setValue(address, `/answer/${k}`, v);
  const result = await view.handleAction(client.click(address, "submit"));
  await settle();
  return result;
}

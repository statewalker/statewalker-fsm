import { Slots } from "@statewalker/shared-slots";
import { A2uiClient } from "../src/a2ui-client.ts";
import { A2uiView } from "../src/a2ui-view.ts";
import { Engine } from "../src/engine.ts";
import { expense } from "../src/expense.ts";
import { RemoteModels, serveModels } from "../src/remote.ts";
import { TextView } from "../src/text-view.ts";

export const now = () => "2026-12-08T10:00:00.000Z";
export const alice = { id: "alice", kind: "person" };
export const bob = { id: "bob", kind: "person" };
export const carol = { id: "carol", kind: "person" };
export const robot = { id: "robot", kind: "agent" };

/** Lets MessagePort messages catch up. */
export const settle = () => new Promise((r) => setTimeout(r, 5));

export const startExpense = (run = "exp-1") => Engine.start(expense, run, { now });
export const restoreExpense = (snapshot: string) => Engine.restore(expense, snapshot, { now });

/** An A2UI view wired to a stand-in renderer, two-way bindings included. */
export function a2ui(slots: Slots, as = alice) {
  const client = new A2uiClient();
  const view = new A2uiView(slots, as, (m) => client.apply(m));
  client.onDataChange = (c) => {
    view.handleDataChange(c);
  };
  return { view, client };
}

export const text = (slots: Slots, as = bob) => new TextView(slots, as);

/** A remote side: proxies over a MessageChannel, in a slot of their own. */
export async function remote(slots: Slots) {
  const channel = new MessageChannel();
  const stop = serveModels(slots, channel.port1);
  const client = new RemoteModels(channel.port2, new Slots());
  await client.ready;
  return {
    slots: client.slots,
    close: () => {
      stop();
      client.close();
    },
  };
}

export const surfacesOf = (client: A2uiClient) => JSON.stringify([...client.surfaces.entries()]);

export const expenseAnswer = { title: "Lunch", amount: 42, receipt: "run:files/receipt-1.pdf" };

/** Fills Collect through an A2UI surface, as a user would: type into each field, click submit. */
export async function submitCollect(
  { view, client }: ReturnType<typeof a2ui>,
  address: string,
  values: Record<string, unknown> = expenseAnswer,
) {
  for (const [k, v] of Object.entries(values)) client.setValue(address, `/fields/${k}`, v);
  await settle();
  return view.handleAction(client.click(address, "action-submit"));
}

import type { ClientAction, ServerMessage } from "../src/a2ui-protocol.ts";
import { isBinding } from "../src/a2ui-protocol.ts";
import { A2uiView, applyMessages } from "../src/a2ui-view.ts";
import { Client } from "../src/client.ts";
import type { Engine } from "../src/engine.ts";
import type { ClientIdentity } from "../src/protocol.ts";
import { TextView } from "../src/text-view.ts";

export const fixedClock = () => new Date("2026-12-07T10:00:00.000Z");

const cleanups: Array<() => void> = [];
export function closeAll() {
  while (cleanups.length) cleanups.pop()?.();
}

/** A client on its own MessageChannel to the engine. */
export async function attach(engine: Engine, identity: ClientIdentity): Promise<Client> {
  const { port1, port2 } = new MessageChannel();
  const disconnect = engine.connect(port1);
  const client = new Client(port2, identity);
  cleanups.push(() => {
    disconnect();
    client.close();
  });
  await client.connect();
  return client;
}

export const textView = async (engine: Engine, id: string, kind = "person") =>
  new TextView(await attach(engine, { id, kind }));

export const a2uiView = async (engine: Engine, id: string, kind = "person") =>
  new A2uiView(await attach(engine, { id, kind }));

/** Wait until the condition holds (messages cross ports asynchronously). */
export async function until(condition: () => boolean, ms = 2000): Promise<void> {
  const end = Date.now() + ms;
  while (!condition()) {
    if (Date.now() > end) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 1));
  }
}

/** Let in-flight port messages land. */
export const settle = () => new Promise((r) => setTimeout(r, 20));

/** The surfaces a renderer shows after applying every message a view sent. */
export const surfaces = (messages: ServerMessage[]) => Object.fromEntries(applyMessages(messages));

/**
 * Act as the A2UI renderer: the user fills the surface's fields (data model under /answer) and
 * presses a button; the action's bindings are resolved against the data model, as A2UI does.
 */
export function pressButton(
  view: A2uiView,
  surfaceId: string,
  buttonId: "submit" | "decline",
  input: Record<string, unknown>,
): ClientAction {
  const surface = applyMessages(view.messages).get(surfaceId);
  if (!surface) throw new Error(`no surface ${surfaceId}`);
  const model = surface.dataModel as Record<string, Record<string, unknown>>;
  const data = { ...model, answer: { ...model.answer, ...input }, reason: input.reason ?? "" };
  const def = surface.components[buttonId].action as {
    name: string;
    context: Record<string, unknown>;
  };
  const context = Object.fromEntries(
    Object.entries(def.context).map(([k, v]) => [k, isBinding(v) ? resolve(data, v.path) : v]),
  );
  return { action: { surfaceId, name: def.name, sourceComponentId: buttonId, context } };
}

const resolve = (model: unknown, path: string) =>
  path
    .split("/")
    .filter(Boolean)
    .reduce<unknown>((v, k) => (v as Record<string, unknown> | undefined)?.[k], model);

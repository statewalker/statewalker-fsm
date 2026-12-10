// PROTOTYPE (#687, triggers). The one owner of the stored trigger record: one per armed trigger of
// a leaf visit, written at the leaf entry's checkpoint and with every event its trigger emits (the
// subscription's cursor advances in the same batch as the event). Deps and wake-up times are NOT
// stored: every load re-evaluates every armed trigger and gets them back.
import type { KvOp, KvPort } from "./kv.ts";
import type { Proposal } from "./triggers.ts";

export type TriggerRecord = {
  /** `<instance>:<leaf>#<n>` (no slash) */
  id: string;
  /** The trigger's export name (or a chart timer: `after:5s`, `at:deadline`, `timeout:1m`). */
  trigger: string;
  visit: number;
  /** The visit's state data the trigger may read as `state:<name>`. */
  state: { enteredAt: number } & Record<string, unknown>;
  /** A subscription's cursor: what it has already seen. */
  seen?: unknown;
};

/** The event log: one record per emitted event, in order. */
export type EventRecord = { n: number; id: string; proposal: Proposal; at: number };

const PREFIX = "trig:";
const EVENTS = "event:";
const pad = (n: number) => String(n).padStart(8, "0");

export const recordOp = (record: TriggerRecord): KvOp => ({
  key: `${PREFIX}${record.id}`,
  value: JSON.stringify(record),
});
export const disarmOp = (id: string): KvOp => ({ key: `${PREFIX}${id}` });
export const eventOp = (event: EventRecord): KvOp => ({
  key: `${EVENTS}${pad(event.n)}`,
  value: JSON.stringify(event),
});

export async function readRecords(kv: KvPort): Promise<TriggerRecord[]> {
  const out: TriggerRecord[] = [];
  for (const e of await kv.list(PREFIX)) {
    const raw = await kv.get(e.key);
    if (raw) out.push(JSON.parse(raw) as TriggerRecord);
  }
  return out;
}

export async function readEvents(kv: KvPort): Promise<EventRecord[]> {
  const out: EventRecord[] = [];
  for (const e of await kv.list(EVENTS)) {
    const raw = await kv.get(e.key);
    if (raw) out.push(JSON.parse(raw) as EventRecord);
  }
  return out;
}

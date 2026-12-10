// The stored trigger records (statewalker-root#693): the one owner of their shape. An instance
// snapshot and its history entries hold one record per active visit, outermost first:
//
//   { "state": "Wait", "visit": 2, "enteredAt": 1767225600000, "armed": true, "seen": [...] }
//   { "state": "Outer", "visit": 1, "enteredAt": 1767225600000, "delivered": ["Outer/after/10m"] }
//
// `enteredAt` is the visit's entry time (its clock observations, `after` and `timeout`, are
// recomputed from it); `armed` is set when the leaf's trigger is armed, at the leaf's entry (it
// is first evaluated once the visit's handlers finished);
// `seen` is a subscription's cursor, which belongs to the visit (decision 18 of #687); `delivered`
// names the visit's own timers whose firing committed while it stayed active (a composite's), so
// none fires a second time, after a reload too. Wake-up times, dependencies and timers are never
// stored: every load evaluates every armed trigger again.

export type TriggerRecord = {
  state: string;
  visit: number;
  enteredAt: number;
  armed?: true;
  seen?: unknown;
  /** The ids of the visit's timers already delivered while it stayed active. */
  delivered?: string[];
};

/** A record of a visit entered at `enteredAt`, its trigger not armed yet. */
export const newRecord = (state: string, visit: number, enteredAt: number): TriggerRecord => ({
  state,
  visit,
  enteredAt,
});

/** A copy of a record, with only its own fields, in their order. */
export function copyRecord(record: TriggerRecord): TriggerRecord {
  return {
    state: record.state,
    visit: record.visit,
    enteredAt: record.enteredAt,
    ...(record.armed ? { armed: true as const } : {}),
    ...(record.seen !== undefined ? { seen: structuredClone(record.seen) } : {}),
    ...(record.delivered?.length ? { delivered: [...record.delivered] } : {}),
  };
}

/** Whether the visit's timer `id` was already delivered. */
export const isDelivered = (record: TriggerRecord, id: string) =>
  record.delivered?.includes(id) ?? false;

/** Records that the visit's timer `id` was delivered. */
export function markDelivered(record: TriggerRecord, id: string) {
  if (!isDelivered(record, id)) record.delivered = [...(record.delivered ?? []), id];
}

/** Records as a snapshot holds them: copies, or undefined when there is none. */
export function storedRecords(records: Iterable<TriggerRecord>): TriggerRecord[] | undefined {
  const out = [...records].map(copyRecord);
  return out.length ? out : undefined;
}

/** Records read from a snapshot or an entry, checked; a malformed one is an error. */
export function readRecords(value: unknown): TriggerRecord[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new Error("trigger records are not a list");
  return value.map((r) => {
    const v = r as Partial<TriggerRecord>;
    if (
      typeof v?.state !== "string" ||
      typeof v.visit !== "number" ||
      typeof v.enteredAt !== "number" ||
      (v.delivered !== undefined &&
        (!Array.isArray(v.delivered) || !v.delivered.every((d) => typeof d === "string")))
    ) {
      throw new Error(`not a trigger record: ${JSON.stringify(r)}`);
    }
    return copyRecord(v as TriggerRecord);
  });
}

/** The JSON of a record list, to tell whether it changed (absent and empty are the same). */
export const recordsKey = (records: TriggerRecord[] | undefined): string =>
  JSON.stringify((records ?? []).map(copyRecord));

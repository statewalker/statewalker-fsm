// PROTOTYPE - throwaway. A text view: what a CLI would print for the state data in the slot.

import type { Slots } from "@statewalker/shared-slots";
import { type EntryChange, observeEntries, type StateDataEntry, stateDataSlot } from "./adapter.ts";
import type { Answerer, StateData, WriteResult } from "./state-data.ts";

export function renderEntry(d: StateData): string {
  const lines = [`${d.address} (v${d.version})`];
  for (const b of d.blocks) lines.push(...b.text.split("\n").map((l) => `  ${l}`));
  const r = d.request;
  if (r) {
    const state =
      r.status === "open"
        ? "open"
        : `${r.status} by ${r.answeredBy?.id}: ${JSON.stringify(r.status === "answered" ? r.answer : r.reason)}`;
    lines.push(
      `  ? ${r.kind} "${r.message}" [${state}]${r.addressee ? ` for ${r.addressee.kind}` : ""}`,
    );
    for (const [name, f] of Object.entries(r.schema.properties)) {
      const type = f.enum ? f.enum.join("|") : f.format ? `${f.type}, ${f.format}` : f.type;
      const req = r.schema.required?.includes(name) ? " *" : "";
      const def = r.default?.[name] !== undefined ? ` = ${JSON.stringify(r.default[name])}` : "";
      lines.push(`    - ${f.title ?? name} (${type})${req}${def}`);
    }
  }
  for (const i of d.intents)
    lines.push(`  ! ${i.name}: ${i.label}${i.calls.length ? ` (called ${i.calls.length}x)` : ""}`);
  return lines.join("\n");
}

export class TextView {
  /** What happened to requests this view saw: answered, declined, withdrawn. */
  readonly log: string[] = [];
  private readonly entries = new Map<string, StateDataEntry>();
  private readonly off: () => void;

  constructor(
    private readonly slots: Slots,
    readonly as: Answerer,
  ) {
    this.off = observeEntries(slots, (changes) => {
      for (const c of changes) this.apply(c);
    });
  }

  private apply(c: EntryChange) {
    if (c.type === "removed") {
      const r = c.last.data.request;
      this.entries.delete(c.last.data.address);
      const what = r?.status === "open" ? "withdrawn" : `${r?.status} by ${r?.answeredBy?.id}`;
      if (r) this.log.push(`${c.last.data.address}: ${what}`);
      return;
    }
    const prev = this.entries.get(c.entry.data.address)?.data.request;
    const r = c.entry.data.request;
    if (prev?.status === "open" && r && r.status !== "open") {
      this.log.push(`${c.entry.data.address}: ${r.status} by ${r.answeredBy?.id}`);
    }
    this.entries.set(c.entry.data.address, c.entry);
  }

  /** The screen: every entry of state data, in address order. */
  render(): string {
    return [...this.entries.keys()]
      .sort()
      .map((a) => renderEntry((this.entries.get(a) as StateDataEntry).data))
      .join("\n\n");
  }

  /** Answers as a CLI would: through the slot value, under this view's identity. */
  answer(address: string, value: Record<string, unknown>): Promise<WriteResult> {
    // The version this view showed: a write based on an outdated screen is refused as stale.
    const entry = this.entries.get(address) ?? this.slots.get(stateDataSlot, address);
    if (!entry) return Promise.resolve({ accepted: false, refusal: "gone" });
    return entry.answer(value, this.as);
  }

  dispose() {
    this.off();
  }
}

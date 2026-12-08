// PROTOTYPE - throwaway. A text view: what a CLI would print for the models in the slot.
// It subscribes to each model's `onUpdate` (to log answers) and renders on demand.

import type { Slots } from "@statewalker/shared-slots";
import { type Answerer, type DisplayModel, isForm, modelSlot, type WriteResult } from "./models.ts";

export function renderModel(m: DisplayModel): string {
  const lines = [`${m.address} (v${m.version})`];
  for (const b of m.blocks) {
    const text =
      b.kind === "progress"
        ? `[${"#".repeat(Math.round((b.value ?? 0) * 10)).padEnd(10)}] ${b.text}`
        : b.text;
    lines.push(...text.split("\n").map((l) => `  ${l}`));
  }
  if (isForm(m)) {
    const state =
      m.status === "open" ? "open" : `answered by ${m.answeredBy?.id}: ${JSON.stringify(m.answer)}`;
    lines.push(
      `  ? ${m.kind} "${m.message}" [${state}]${m.addressee ? ` for ${m.addressee.kind}` : ""}`,
    );
    for (const f of Object.values(m.fields)) {
      const s = f.schema;
      const type = s.enum ? s.enum.join("|") : s.format ? `${s.type}, ${s.format}` : s.type;
      const req = m.schema.required?.includes(f.name) ? " *" : "";
      const value = f.value === null ? "" : ` = ${JSON.stringify(f.value)}`;
      lines.push(
        `    - ${s.title ?? f.name} (${type})${req}${value}${f.error ? `  ! ${f.error}` : ""}`,
      );
    }
  }
  for (const a of Object.values(m.actions)) {
    const state = `${a.enabled ? "enabled" : "disabled"}, ${a.status}${a.error ? `: ${a.error}` : ""}`;
    lines.push(`  > ${a.name}: ${a.label} [${state}]`);
  }
  return lines.join("\n");
}

export class TextView {
  /** What happened to requests this view saw: answered, withdrawn. */
  readonly log: string[] = [];
  private readonly models = new Map<string, { model: DisplayModel; off: () => void }>();
  private readonly off: () => void;

  constructor(
    slots: Slots,
    readonly as: Answerer,
  ) {
    this.off = slots.observe(modelSlot, (entries) => {
      for (const [address, model] of entries) {
        if (this.models.has(address)) continue;
        let open = isForm(model) && model.isOpen;
        const off = model.onUpdate(() => {
          if (open && !model.isOpen && isForm(model)) {
            this.log.push(`${address}: answered by ${model.answeredBy?.id}`);
          }
          open = isForm(model) && model.isOpen;
        });
        this.models.set(address, { model, off });
      }
      for (const [address, { model, off }] of this.models) {
        if (entries.has(address)) continue;
        off();
        this.models.delete(address);
        if (isForm(model) && model.isOpen) this.log.push(`${address}: withdrawn`);
      }
    });
  }

  render(): string {
    return [...this.models.keys()]
      .sort()
      .map((a) => renderModel((this.models.get(a) as { model: DisplayModel }).model))
      .join("\n\n");
  }

  /** Types into a field, as a CLI prompt would. */
  set(address: string, field: string, value: unknown): Promise<WriteResult> {
    const m = this.models.get(address)?.model;
    const f = m && isForm(m) ? m.fields[field] : undefined;
    return f ? f.set(value, this.as) : Promise.resolve({ accepted: false, refusal: "gone" });
  }

  /** Runs an action, on the version this view shows. */
  run(address: string, action: string, input: Record<string, unknown> = {}): Promise<WriteResult> {
    const a = this.models.get(address)?.model.actions[action];
    return a ? a.run(input, this.as) : Promise.resolve({ accepted: false, refusal: "gone" });
  }

  dispose() {
    this.off();
    for (const { off } of this.models.values()) off();
  }
}

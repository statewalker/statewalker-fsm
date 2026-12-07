// What a CLI would print. `screen()` is the open elements now; `log` is what was printed over
// time (shown, withdrawn, refused).
import type { Slots } from "@statewalker/shared-slots";
import {
  type Answerer,
  type AnswerResult,
  type RequestElement,
  refused,
  type UiElement,
  uiElementsSlot,
} from "./elements.ts";

export class TextView {
  readonly log: string[] = [];
  private shown = new Map<string, UiElement>();
  private readonly off: () => void;

  constructor(
    private readonly slots: Slots,
    private readonly by: Answerer = { kind: "person" },
  ) {
    this.off = slots.observe(uiElementsSlot, (entries) => {
      for (const [address, el] of entries) if (!this.shown.has(address)) this.log.push(render(el));
      for (const address of this.shown.keys()) {
        if (!entries.has(address)) this.log.push(`- withdrawn ${address}`);
      }
      this.shown = new Map(entries);
    });
  }

  screen(): string {
    return [...this.shown.values()].map(render).join("\n\n");
  }

  answer(address: string, value: Record<string, unknown>): AnswerResult {
    return this.report(address, (el) => el.answer(value, this.by));
  }

  decline(address: string, reason: string): AnswerResult {
    return this.report(address, (el) => el.decline(reason, this.by));
  }

  private report(address: string, act: (el: RequestElement) => AnswerResult): AnswerResult {
    const el = this.slots.get(uiElementsSlot, address);
    const result = el?.kind === "input" ? act(el) : refused(`${address} is not an open request`);
    if (!result.ok) this.log.push(`! refused ${address}: ${result.reason}`);
    return result;
  }

  dispose() {
    this.off();
  }
}

function render(el: UiElement): string {
  if (el.kind === "display") return `# ${el.address}\n${el.text}`;
  const required = new Set(el.schema.required ?? []);
  const fields = Object.entries(el.schema.properties).map(([name, f]) => {
    const type = f.enum ? f.enum.join(" | ") : f.format ? `${f.type} (${f.format})` : f.type;
    const value = el.default?.[name];
    const prefill = value === undefined ? "" : ` [${String(value)}]`;
    return `  ${name}${required.has(name) ? "*" : ""}: ${type}${prefill}`;
  });
  const audience = el.audience ? ` for ${el.audience.kind}` : "";
  return [`? ${el.address} (${el.requestKind}${audience})`, `  ${el.message}`, ...fields].join(
    "\n",
  );
}

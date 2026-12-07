import { type Client, ordered } from "./client.ts";
import type { InputRequest, StateData, WriteValue } from "./protocol.ts";

/** What a CLI would print: the state data of the active states, re-rendered on every change. */
export class TextView {
  /** Every rendering, in order (the CLI's scrollback). */
  readonly frames: string[] = [];
  /** Lines about this view's own writes (accepted, refused). */
  readonly notices: string[] = [];

  constructor(readonly client: Client) {
    client.listen(() => this.#refresh());
    this.#refresh();
  }

  render(): string {
    return ordered(this.client.objects.values()).map(renderObject).join("\n\n");
  }

  /** The text a user would see now: the objects, then this view's notices. */
  screen(): string {
    return [this.render(), ...this.notices].join("\n");
  }

  async answer(id: string, value: WriteValue): Promise<boolean> {
    const result = await this.client.write(id, value);
    this.notices.push(
      result.type === "accepted"
        ? `> ${id}: accepted`
        : `> ${id}: refused (${result.reason})${result.current?.type === "request" ? `, it is ${result.current.status}` : ""}`,
    );
    this.#refresh();
    return result.type === "accepted";
  }

  #refresh() {
    this.frames.push(this.screen());
  }
}

function renderObject(o: StateData): string {
  if (o.type === "display") return `[${o.owner}] ${o.text}`;
  return renderRequest(o);
}

function renderRequest(r: InputRequest): string {
  const head = `[${r.owner}] ${r.display?.title ?? r.kind} (${r.id}) ${r.status.toUpperCase()}`;
  const lines = [r.addressee?.kind ? `${head}, for: ${r.addressee.kind}` : head, `  ${r.message}`];
  const required = new Set(r.schema.required);
  for (const [key, p] of Object.entries(r.schema.properties)) {
    const type = p.enum ? p.enum.join(" | ") : p.format ? `${p.type} (${p.format})` : p.type;
    const def = r.default?.[key] !== undefined ? ` [${JSON.stringify(r.default[key])}]` : "";
    lines.push(`  ${p.title ?? key}: ${type}${required.has(key) ? " *" : ""}${def}`);
  }
  for (const rule of r.rules ?? []) {
    lines.push(`  ${rule.require} is required unless ${JSON.stringify(rule.unless)}`);
  }
  if (r.status === "answered") {
    lines.push(`  answered by ${r.answeredBy}: ${JSON.stringify(r.answer)}`);
  } else if (r.status === "declined") {
    lines.push(`  declined by ${r.answeredBy}: ${r.declineReason}`);
  }
  return lines.join("\n");
}

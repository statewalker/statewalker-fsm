// What a CLI would print: the open display blocks and requests, plus notices of what happened.
import type { Commands } from "@statewalker/shared-commands";
import { observeRequests } from "./observe.ts";
import type { Answerer, AnswerResult, RequestEnvelope } from "./requests.ts";

export function renderText(env: RequestEnvelope): string {
  if (env.kind === "display") return `== ${env.title} ==\n${env.markdown ?? ""}`;
  const lines = [`? [${env.kind}] ${env.title} (${env.id})`];
  if (env.addressedTo) lines.push(`  for: ${env.addressedTo.map((a) => a.kind).join(", ")}`);
  const required = new Set(env.schema?.required ?? []);
  for (const [key, f] of Object.entries(env.schema?.properties ?? {})) {
    const type = f.enum ? f.enum.join(" | ") : f.format ? `${f.type} (${f.format})` : f.type;
    const def = f.default !== undefined ? ` [${JSON.stringify(f.default)}]` : "";
    lines.push(`  ${f.title ?? key}: ${type}${required.has(key) ? " *" : ""}${def}`);
  }
  for (const { requiredUnless: r } of env.constraints ?? [])
    lines.push(`  (${r.field} required unless ${r.unless.field} = ${String(r.unless.equals)})`);
  return lines.join("\n");
}

export class TextView {
  readonly open = new Map<string, RequestEnvelope>();
  readonly notices: string[] = [];
  private port?: Awaited<ReturnType<typeof observeRequests>>;

  private constructor(readonly me: Answerer) {}

  static async attach(commands: Commands, me: Answerer) {
    const view = new TextView(me);
    view.port = await observeRequests(commands, {
      opened: (env) => view.open.set(env.id, env),
      closed: ({ id, outcome, by }) => {
        if (!view.open.delete(id)) return;
        view.notices.push(`${id} ${outcome}${by ? ` by ${by.id}` : ""}`);
      },
    });
    return view;
  }

  render(): string {
    return [...this.open.values()].map(renderText).join("\n\n");
  }

  async answer(requestId: string, content: Record<string, unknown>): Promise<AnswerResult> {
    if (!this.port) throw new Error("not attached");
    const result = await this.port.answer({ requestId, content, by: this.me });
    if (!result.accepted) this.notices.push(`refused ${requestId}: ${result.reason}`);
    return result;
  }

  dispose() {
    this.port?.dispose();
  }
}

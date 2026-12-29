// The script: written once by an AI from the same description, on the platform's form of a job (steps.ts).
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CLAUDE_TIERS } from "../../../../src/node/index.ts";
import { withStandard } from "../../engine/standard.ts";
import type { Json } from "../cases.ts";
import { claude } from "./claude.ts";
import type { SideOptions, Work } from "./side.ts";
import { durable } from "./steps.ts";

/** What a script may use of the world: `env` of the kit. */
export function envOf(o: SideOptions, dir: string, asked: (id: string, to: string) => void) {
  const { world } = o;
  const transport = withStandard(
    ({ operation, input, key }) => world.call(operation, input, key),
    () => world.now,
  );
  return {
    now: () => world.now,
    async call(operation: string, input: Json, more: { key?: string } = {}) {
      // JSON goes over the wire
      const sent = JSON.parse(JSON.stringify(input ?? {}));
      const a = await transport({
        operation,
        input: sent,
        key: more.key ?? randomUUID(),
        signal: new AbortController().signal,
      }).catch((e) => {
        throw Object.assign(new Error((e as Error).message), { kind: "unknown" });
      });
      if (a.status === "ok") return a.output;
      if (a.status === "busy")
        throw Object.assign(new Error(a.message ?? "busy"), {
          kind: "busy",
          retryAfter: a.retryAfter,
        });
      throw Object.assign(new Error(a.message), { kind: "refused", code: a.code });
    },
    async ask(to: string, question: string) {
      const id = `ask-${randomUUID().slice(0, 8)}`;
      world.ask(to, question);
      asked(id, to);
      return id;
    },
    async ai({
      prompt,
      schema,
      tier,
    }: {
      prompt: string;
      schema: Json;
      tier?: "small" | "normal";
    }) {
      const { value } = await claude(prompt, {
        cwd: dir,
        model: CLAUDE_TIERS[tier ?? "small"],
        schema,
        args: ["--tools", "", "--no-session-persistence"],
        costs: o.costs,
      });
      return o.spoil(value);
    },
  };
}

export async function script(o: SideOptions): Promise<Work> {
  const { world } = o;
  const dir = join(o.dir, `script-${o.n}`);
  mkdirSync(dir, { recursive: true });
  copyFileSync(join(o.made, "automation.mjs"), join(dir, "automation.mjs"));
  let { default: run } = await import(pathToFileURL(join(dir, "automation.mjs")).href);
  let asks: { id: string; to: string }[] = [];
  const raw = envOf(o, dir, (id, to) => asks.push({ id, to }));
  // a call made outside a step holds the script awake too
  const env = {
    now: raw.now,
    call: (a: string, b: Json, c?: Json) => d.busy(() => raw.call(a, b, c)),
    ask: (a: string, b: string) => d.busy(() => raw.ask(a, b)),
    ai: (a: Json) => d.busy(() => raw.ai(a)),
  };
  const d: ReturnType<typeof durable> = durable({
    run: (...a) => run(...a),
    event: o.event,
    env,
    file: join(dir, "journal.json"),
    now: () => world.now,
  });
  let due = true;
  return {
    async advance() {
      const w = d.wake();
      if (d.end() || !(due || (w !== undefined && world.now >= w))) return;
      due = false;
      await d.pass();
    },
    wake: d.wake,
    async reply(r) {
      for (const a of asks.filter((x) => x.to === r.who))
        d.send(a.id, { yes: r.yes, text: r.says });
      asks = asks.filter((x) => x.to !== r.who);
      due = true;
    },
    async restart() {
      d.restart();
      due = true;
    },
    // the job runs again from its top with the new code, over the steps it kept
    async change(made) {
      copyFileSync(join(made, "automation.mjs"), join(dir, "changed.mjs"));
      run = (await import(pathToFileURL(join(dir, "changed.mjs")).href)).default;
      d.restart();
      due = true;
    },
    end: d.end,
    close: async () => {},
  };
}

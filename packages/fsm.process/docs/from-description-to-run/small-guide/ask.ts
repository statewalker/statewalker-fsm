// One fresh call of an agent through its command line, without tools; what it cost goes to a file. No model is named here:
// the engine's own table says which one a tier is.
import { spawn } from "node:child_process";
import { appendFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CLAUDE_TIERS } from "../../../src/node/index.ts";

// biome-ignore lint/suspicious/noExplicitAny: answers are plain JSON
type Json = any;
export type Tier = "small" | "normal" | "big";
export const text = { type: "string" };
export const list = (items: Json) => ({ type: "array", items });
export const obj = (properties: Json, required = Object.keys(properties)) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
export const spent = { usd: 0, calls: 0 };

type Ask = {
  label: string;
  tier?: Tier;
  effort?: string;
  system: string;
  prompt: string;
  schema: Json;
  /** Goes on with a conversation; `first` begins it. */
  session?: string;
  first?: boolean;
  cwd?: string;
  tools?: string;
};
/** With FAKE=<a module> its `answer` stands in for the model: a play for nothing, to try the program. */
const stand = process.env.FAKE ? await import(process.env.FAKE) : undefined;
export async function ask(o: Ask): Promise<Json> {
  if (stand) return stand.answer(o);
  for (let n = 1; ; n++)
    try {
      return await once(o);
    } catch (e) {
      if (n === 3 || o.session) throw e;
    }
}
const totals = new Map<string, number>();
function once({
  label,
  tier = "normal",
  effort = "low",
  system,
  prompt,
  schema,
  session,
  first,
  cwd,
  tools = "",
}: Ask) {
  const at = cwd ?? join(tmpdir(), "small-guide-ask");
  mkdirSync(at, { recursive: true });
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  const args = [
    "-p",
    "--model",
    CLAUDE_TIERS[tier],
    "--tools",
    tools,
    "--strict-mcp-config",
    "--effort",
    effort,
    "--system-prompt",
    system,
    "--output-format",
    "json",
    "--json-schema",
    JSON.stringify(schema),
    ...(session ? [first ? "--session-id" : "--resume", session] : ["--no-session-persistence"]),
    ...(tools ? ["--allowedTools", tools, "--permission-mode", "dontAsk"] : []),
  ];
  const t = Date.now();
  return new Promise<Json>((done, fail) => {
    const p = spawn("claude", args, { cwd: at, env });
    let said = "";
    let err = "";
    p.stdout.on("data", (b) => {
      said += b;
    });
    p.stderr.on("data", (b) => {
      err += b;
    });
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x: Json) => x.type === "result");
        // A conversation that is taken up again may report all it has cost so far.
        const before = totals.get(session ?? "") ?? 0;
        const all = r.total_cost_usd ?? 0;
        const usd = session && all >= before ? all - before : all;
        if (session) totals.set(session, all);
        spent.usd += usd;
        spent.calls++;
        if (process.env.COSTS)
          appendFileSync(
            process.env.COSTS,
            `${[new Date().toISOString().slice(0, 19), label, tier, usd.toFixed(4), Math.round((Date.now() - t) / 1000)].join("\t")}\n`,
          );
        if (r.is_error) throw new Error(r.result);
        done(r.structured_output ?? JSON.parse(r.result));
      } catch (e) {
        fail(new Error(`${label}: ${(e as Error).message} ${said.slice(-300)} ${err.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}

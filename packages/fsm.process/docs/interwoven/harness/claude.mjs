// One call of the claude command line, isolated: an empty folder, no settings, no tokens. Its cost goes to cost.jsonl.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Which model a tier is, from outside: TIERS="small=…,normal=…,big=…" */
const TIER = Object.fromEntries((process.env.TIERS ?? "").split(",").map((x) => x.split("=")));
export const WORK = process.env.WORK;
if (!WORK) throw new Error("WORK: a folder outside the checkout");
const LOG = join(import.meta.dirname, "../cost.jsonl");
const LIMIT = Number(process.env.LIMIT ?? 49);
export const spent = () =>
  existsSync(LOG)
    ? readFileSync(LOG, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .reduce((s, l) => s + JSON.parse(l).usd, 0)
    : 0;

export function claude(
  name,
  prompt,
  { tier = "normal", cwd, args = [], budget = 3, before = 0 } = {},
) {
  if (!TIER[tier]) throw new Error(`TIERS does not say which model is ${tier}`);
  if (spent() + budget * 0.5 > LIMIT)
    throw new Error(`the budget is spent: $${spent().toFixed(2)}`);
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  // biome-ignore format: a flag and its value on one line
  const all = ["-p", "--model", TIER[tier], "--permission-mode", "dontAsk", "--strict-mcp-config", "--setting-sources", "", "--output-format", "json", "--max-budget-usd", String(before + budget), ...args];
  const t = Date.now();
  return new Promise((done, fail) => {
    const p = spawn("claude", all, { cwd: cwd ?? mkdtempSync(join(tmpdir(), "ask-")), env });
    let said = "";
    let err = "";
    p.stdout.on("data", (b) => (said += b));
    p.stderr.on("data", (b) => (err += b));
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        // a conversation that goes on reports the sum so far
        const usd = Math.max(0, r.total_cost_usd - (r.total_cost_usd >= before ? before : 0));
        const sec = Math.round((Date.now() - t) / 1000);
        appendFileSync(
          LOG,
          `${JSON.stringify({ name, tier, usd: Math.round(usd * 1e4) / 1e4, sec, turns: r.num_turns, out: r.usage?.output_tokens })}\n`,
        );
        if (r.is_error)
          return fail(new Error(`${name}: ${r.subtype} ${String(r.result).slice(0, 300)}`));
        done({
          value: r.structured_output,
          text: r.result ?? "",
          usd,
          total: r.total_cost_usd,
          sec,
          turns: r.num_turns,
          session: r.session_id,
        });
      } catch (e) {
        fail(new Error(`${name}: ${e.message}: ${said.slice(-300)} ${err.slice(-300)}`));
      }
    });
    p.stdin.on("error", () => {});
    p.stdin.end(prompt);
  });
}
/** A question with a JSON answer and no tools; an answer once given is kept. */
export async function ask(name, prompt, schema, { tier = "normal", budget = 1 } = {}) {
  const dir = join(WORK, "asked");
  mkdirSync(dir, { recursive: true });
  const hash = createHash("sha256")
    .update(JSON.stringify([prompt, schema, tier]))
    .digest("hex")
    .slice(0, 16);
  const file = join(dir, `${name.replaceAll("/", "__")}.json`);
  if (existsSync(file)) {
    const old = JSON.parse(readFileSync(file, "utf8"));
    if (old.hash === hash) return old;
  }
  for (let i = 0; ; i++)
    try {
      const r = await claude(name, prompt, {
        tier,
        budget,
        args: ["--tools", "", "--no-session-persistence", "--json-schema", JSON.stringify(schema)],
      });
      if (!r.value) throw new Error(`${name}: no answer`);
      const kept = { hash, value: r.value, usd: r.usd, sec: r.sec };
      writeFileSync(file, JSON.stringify(kept, null, 1));
      return kept;
    } catch (e) {
      if (i >= 1 || /budget is spent/.test(e.message)) throw e;
      console.log(`again: ${e.message.slice(0, 200)}`);
    }
}
export async function pool(items, n, job) {
  const left = [...items];
  const out = [];
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let x = left.shift(); x !== undefined; x = left.shift())
        try {
          out.push(await job(x));
        } catch (e) {
          console.log(`failed: ${e.message.slice(0, 400)}`);
        }
    }),
  );
  return out;
}
export const text = { type: "string" };
export const obj = (properties, required = Object.keys(properties)) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
export const arr = (items) => ({ type: "array", items });

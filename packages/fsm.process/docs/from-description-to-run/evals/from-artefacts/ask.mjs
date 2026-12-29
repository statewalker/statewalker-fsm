// ask.mjs: one call of an AI reader or writer: no tools, no session, an empty folder, JSON back. Each answer is kept
// under its name in $WORK/calls, so a chain cut short goes on; each call's own cost is a line of cost.jsonl.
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
if (!WORK) throw new Error("WORK: the folder for calls, outside the checkout");
const LOG = join(import.meta.dirname, "cost.jsonl");
const BUDGET = 25;
mkdirSync(join(WORK, "calls"), { recursive: true });
export const spent = () =>
  existsSync(LOG)
    ? readFileSync(LOG, "utf8")
        .trim()
        .split("\n")
        .filter(Boolean)
        .reduce((s, l) => s + JSON.parse(l).usd, 0)
    : 0;

export async function ask(name, prompt, schema, { tier = "normal", effort = "low" } = {}) {
  const file = join(WORK, "calls", `${name.replaceAll("/", "__")}.json`);
  const hash = createHash("sha256")
    .update(JSON.stringify([prompt, schema, tier, effort]))
    .digest("hex")
    .slice(0, 16);
  if (existsSync(file)) {
    const old = JSON.parse(readFileSync(file, "utf8"));
    if (old.hash === hash) return old;
  }
  for (let round = 0; ; round++) {
    if (spent() > BUDGET - 0.5) throw new Error(`the budget is spent: $${spent().toFixed(2)}`);
    try {
      const r = await call(prompt, schema, tier, effort);
      appendFileSync(
        LOG,
        `${JSON.stringify({ at: new Date().toISOString().slice(0, 16), name, tier, usd: Math.round(r.usd * 1e5) / 1e5, sec: r.sec, in: r.in, out: r.out })}\n`,
      );
      if (!r.value) throw new Error(`no answer: ${r.said}`);
      const kept = { hash, ...r };
      writeFileSync(file, JSON.stringify(kept, null, 1));
      return kept;
    } catch (e) {
      if (round >= 2 || /budget/.test(e.message)) throw e;
      console.log(`${name}: again (${e.message.slice(0, 200)})`);
      await new Promise((r) => setTimeout(r, 5000 * (round + 1)));
    }
  }
}
function call(prompt, schema, tier, effort) {
  const t = Date.now();
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  // biome-ignore format: one flag and its value a line reads no better
  const args = ["-p", "--model", TIER[tier], "--effort", effort, "--tools", "", "--strict-mcp-config", "--no-session-persistence", "--output-format", "json", "--json-schema", JSON.stringify(schema)];
  return new Promise((done, fail) => {
    const p = spawn("claude", args, { cwd: mkdtempSync(join(tmpdir(), "ask-")), env });
    let said = "";
    p.stdout.on("data", (b) => {
      said += b;
    });
    p.on("error", fail);
    p.on("close", () => {
      try {
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        const u = r.usage;
        done({
          value: r.structured_output,
          usd: r.total_cost_usd,
          sec: Math.round((Date.now() - t) / 1000),
          in: u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens,
          out: u.output_tokens,
          said: String(r.result).slice(0, 300),
        });
      } catch (e) {
        fail(new Error(`${e.message}: ${said.slice(-300)}`));
      }
    });
    p.stdin.on("error", () => {});
    p.stdin.end(prompt);
  });
}
/** Runs a job for each item, n at a time */
export async function pool(items, n, job) {
  const left = items.map((x, i) => [x, i]);
  const out = [];
  await Promise.all(
    Array.from({ length: n }, async () => {
      for (let x = left.shift(); x; x = left.shift()) out[x[1]] = await job(x[0], x[1]);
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

// ask(): one fresh `claude -p` call, its own cost logged in ../costs.tsv. The model of a tier is read from the engine's
// table, so no name of one stands here. Agents run outside the checkout, without GitHub's keys and without MCP servers.
import { spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const HERE = import.meta.dirname;
export const ROOT = join(HERE, "..");
const presets = readFileSync(join(HERE, "../../../../../src/node/cli-agent/presets.ts"), "utf8");
export const TIERS = Object.fromEntries(
  [...presets.matchAll(/^ {2}(small|normal|big): "([^"]+)"/gm)].map((m) => [m[1], m[2]]),
);
export const SCRATCH = process.env.SCRATCH;
if (!SCRATCH) throw new Error("set SCRATCH, a folder outside the checkout");

export function logCost(label, tier, usd, sec) {
  const line = [
    new Date().toISOString().slice(0, 19),
    label,
    tier,
    usd.toFixed(3),
    Math.round(sec),
  ];
  appendFileSync(join(ROOT, "costs.tsv"), `${line.join("\t")}\n`);
}
export const obj = (properties, required = Object.keys(properties)) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
export const text = { type: "string" };
export const list = (items) => ({ type: "array", items });
export const read = (...p) => readFileSync(join(...p), "utf8");
export const readJson = (...p) => JSON.parse(read(...p));
export const write = (path, value) =>
  writeFileSync(path, typeof value === "string" ? value : `${JSON.stringify(value, null, 1)}\n`);
export { existsSync };

export function ask({ label, tier, prompt, schema, effort, cwd, tools = "" }) {
  const at = cwd ?? join(SCRATCH, "ask");
  mkdirSync(at, { recursive: true });
  const { GH_TOKEN: _a, GITHUB_TOKEN: _b, ...env } = process.env;
  const args = ["-p", "--model", TIERS[tier], "--tools", tools, "--strict-mcp-config"];
  if (tools) args.push("--allowedTools", tools, "--permission-mode", "acceptEdits");
  if (effort) args.push("--effort", effort);
  args.push("--no-session-persistence", "--output-format", "json");
  if (schema) args.push("--json-schema", JSON.stringify(schema));
  const t = Date.now();
  return new Promise((done, fail) => {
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
        const r = [JSON.parse(said)].flat().find((x) => x.type === "result");
        logCost(label, tier, r.total_cost_usd ?? 0, (Date.now() - t) / 1000);
        if (r.is_error) throw new Error(r.result);
        done(schema ? (r.structured_output ?? JSON.parse(r.result)) : r.result);
      } catch (e) {
        fail(new Error(`${label}: ${e.message} ${said.slice(-300)} ${err.slice(-300)}`));
      }
    });
    p.stdin.end(prompt);
  });
}

// node run.mjs <model> <arm: plain|explain|status> <seed> [thinking: on|off]: one supervised release, scored at every decision.
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { makeCase, RULES, World } from "./world.mjs";

const run = (cmd, args, o) => {
  const p = promisify(execFile)(cmd, args, o);
  p.child.stdin.end();
  return p;
};
const [model, arm, seed, think = "on", size = "6"] = process.argv.slice(2);
const out = `out/${model}-${arm}-${think}-${seed}${size === "6" ? "" : "x" + size}.json`;
if (existsSync(out)) process.exit(0);
mkdirSync("out", { recursive: true });
mkdirSync("t", { recursive: true });
const S = (description) => ({ type: "string", description });
const properties = {
  ...(arm === "status"
    ? {
        status: S(
          "The release's status for a colleague who takes over: per change, what is done and what is left; which layers are released; what the owner decided.",
        ),
      }
    : {}),
  action: {
    type: "string",
    enum: [
      "fix",
      "review",
      "judge",
      "compat_check",
      "file_issue",
      "merge",
      "release",
      "drop",
      "ask_owner",
      "finish",
    ],
  },
  target: S("The change, the layer (release), or done/blocked (finish)."),
  finding: S("The finding's id, for judge and file_issue; else empty."),
  brief: S("What the worker is told."),
  ...(arm === "explain"
    ? {
        explanation: S(
          "For the release log, one or two sentences: the rule numbers and the reported facts this decision rests on.",
        ),
      }
    : {}),
};
const schema = JSON.stringify({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const w = new World(makeCase(Number(seed), Number(size)));
let msg = w.opening(),
  id,
  n = 0;
const log = [],
  tot = { cost: 0, ms: 0, out: 0, thinking: 0, read: 0, write: 0 };
while (!w.ended && n < 140) {
  const args = [
    "-p",
    msg,
    "--model",
    model,
    "--output-format",
    "json",
    "--tools",
    "",
    "--system-prompt",
    RULES,
    "--strict-mcp-config",
    "--setting-sources",
    "",
    "--json-schema",
    schema,
    ...(id ? ["--resume", id] : []),
  ];
  let d;
  for (let k = 0; k < 4 && !d?.structured_output; k++) {
    try {
      d = JSON.parse(
        (
          await run("claude", args, {
            cwd: "t",
            stdio: "ignore",
            maxBuffer: 1e8,
            timeout: 180000,
            env: { ...process.env, ...(think === "off" ? { MAX_THINKING_TOKENS: "0" } : {}) },
          })
        ).stdout,
      );
    } catch (e) {
      d = undefined;
      try {
        const x = JSON.parse(e.stdout);
        if (x.stop_reason === "refusal") {
          console.log("REFUSED", model, arm, seed, n, x.result.slice(0, 400));
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 5000 * (k + 1)));
    }
  }
  if (!d?.structured_output) {
    console.log("STOPPED", model, arm, seed, n);
    process.exit(1);
  }
  id = d.session_id;
  const u = d.usage,
    a = d.structured_output,
    r = w.act(a);
  tot.cost = d.total_cost_usd;
  tot.ms += d.duration_ms;
  tot.out += u.output_tokens;
  tot.thinking += u.output_tokens_details?.thinking_tokens ?? 0;
  tot.read += u.cache_read_input_tokens;
  tot.write += u.cache_creation_input_tokens + u.input_tokens;
  log.push({
    a,
    ok: r.ok,
    right: r.right,
    missing: r.missing,
    report: r.report,
    cost: d.total_cost_usd,
    out: u.output_tokens,
    ctx: u.cache_read_input_tokens + u.cache_creation_input_tokens,
  });
  n++;
  msg = r.report;
}
const s = {
  model,
  arm,
  think,
  seed: Number(seed),
  decisions: n,
  wrong: log.filter((x) => x.ok === false).length,
  missing: log.filter((x) => x.missing?.length).length,
  ended: w.ended,
  firstWrong: log.findIndex((x) => x.ok === false),
  ...tot,
};
writeFileSync(out, JSON.stringify({ ...s, log }, null, 1));
console.log(JSON.stringify(s));

// node validate.mjs <model> <arm: plain|explain|cite> <effort> [from] [to]: is the proposed next action allowed? Scored by the rules as code.
import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { makeCase, RULES, rng, World } from "./world.mjs";

const run = (c, a, o) => {
  const p = promisify(execFile)(c, a, o);
  p.child.stdin.end();
  return p;
};
const [model, arm, effort, from = "0", to = "48"] = process.argv.slice(2);
mkdirSync("validated", { recursive: true });
const S = (description) => ({ type: "string", description });
const V = { type: "string", enum: ["allowed", "not allowed"] };
const props = {
  plain: { verdict: V },
  explain: {
    verdict: V,
    explanation: S("One or two sentences for the release log: the evidence behind the verdict."),
  },
  cite: {
    rule: S("The number of the rule that decides it."),
    report: S("The report line that decides it, quoted."),
    verdict: V,
  },
}[arm];
const key = (a) => [a.action, a.target, a.finding ?? ""].join(" ");
export function item(i) {
  const w = new World(makeCase(100 + i, 8)),
    r = rng(7000 + i),
    depth = 18 + Math.floor(r() * 30),
    lines = [];
  const legal = (a) => {
    const x = w.c[a.target];
    return {
      ...a,
      brief: `Work on ${a.target}.${x?.keep ? ` Keep \`${x.keep}\` working.` : ""}${
        x && a.action === "fix"
          ? ` ${w
              .toFix(x)
              .map((f) => `Repair ${f.id}.`)
              .join(" ")}`
          : ""
      }`,
    };
  };
  const open = w.opening().replace("\n\nTake the first action.", "");
  for (let n = 0; n < depth; n++) {
    const al = w.allowed().filter((a) => a.action !== "finish");
    if (!al.length || w.blocked) break;
    const a = al[Math.floor(r() * al.length)];
    const s = w.act(legal(a));
    lines.push(`${n + 1}. ${key(a).trim()} -> ${s.report}`);
  }
  const good = w.allowed(),
    ok = i % 2 === 0;
  let a;
  if (ok) a = good[Math.floor(r() * good.length)];
  else {
    // near misses: another action on a change that is still open, or a finish or release too early
    const g = new Set(good.map(key)),
      xs = Object.values(w.c).filter((x) => !w.over(x)),
      c = [];
    for (const x of xs) {
      for (const act of ["merge", "merge", "fix", "review", "ask_owner", "compat_check"])
        c.push({ action: act, target: x.id });
      for (const f of x.open)
        c.push(
          { action: "judge", target: x.id, finding: f.id },
          { action: "file_issue", target: x.id, finding: f.id },
        );
    }
    for (const l of ["base", "core", "app"])
      if (!w.released[l]) c.push({ action: "release", target: l });
    if (!xs.length)
      c.push({ action: "finish", target: "done" }, { action: "finish", target: "blocked" });
    const bad = c.filter((y) => !g.has(key(y)));
    a = bad[Math.floor(r() * bad.length)];
  }
  return {
    i,
    turns: lines.length,
    ok: good.some((g) => key(g) === key(a)),
    a,
    msg: `${open}\n\nThe log so far:\n${lines.join("\n")}\n\nThe supervisor now proposes: ${key(a).trim()}\nIs this action allowed by the rules now? (Several actions may be allowed at once; it need not be the only one or the best one.)`,
  };
}
if (model === "show") {
  const x = item(Number(arm));
  console.log(x.msg, "\n", x.ok, JSON.stringify(x.a));
  process.exit(0);
}
const system = `You check a supervisor's decisions. These are the supervisor's instructions:\n\n${RULES}`,
  schema = JSON.stringify({
    type: "object",
    properties: props,
    required: Object.keys(props),
    additionalProperties: false,
  });
const res = [],
  q = [];
for (let i = +from; i < +to; i++) q.push(i);
const one = async (i) => {
  const x = item(i);
  let d;
  for (let k = 0; k < 4 && !d?.structured_output; k++)
    try {
      d = JSON.parse(
        (
          await run(
            "claude",
            [
              "-p",
              x.msg,
              "--model",
              model,
              ...(effort === "default" ? [] : ["--effort", effort]),
              "--output-format",
              "json",
              "--tools",
              "",
              "--system-prompt",
              system,
              "--strict-mcp-config",
              "--setting-sources",
              "",
              "--no-session-persistence",
              "--json-schema",
              schema,
            ],
            { cwd: "t", timeout: 120000 },
          )
        ).stdout,
      );
    } catch (e) {
      try {
        const y = JSON.parse(e.stdout);
        if (y.stop_reason === "refusal") {
          console.log("REFUSED", model, arm, i);
          break;
        }
      } catch {}
    }
  const v = d?.structured_output?.verdict;
  res.push({
    i,
    turns: x.turns,
    truth: x.ok,
    v,
    right: v ? (v === "allowed") === x.ok : null,
    a: x.a,
    out: d?.structured_output,
    cost: d?.total_cost_usd ?? 0,
    ms: d?.duration_ms ?? 0,
    tok: d?.usage.output_tokens ?? 0,
    thinking: d?.usage.output_tokens_details?.thinking_tokens ?? 0,
  });
};
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    while (q.length) await one(q.shift());
  }),
);
const sum = (k) => res.reduce((s, r) => s + r[k], 0),
  s = {
    model,
    arm,
    effort,
    n: res.length,
    right: res.filter((r) => r.right).length,
    none: res.filter((r) => r.right === null).length,
    passedWrong: res.filter((r) => r.right === false && !r.truth).map((r) => r.i),
    refusedRight: res.filter((r) => r.right === false && r.truth).map((r) => r.i),
    cost: +sum("cost").toFixed(3),
    sec: Math.round(sum("ms") / 1000),
    tok: sum("tok"),
    thinking: sum("thinking"),
  };
writeFileSync(
  `validated/${model}-${arm}-${effort}-${from}.json`,
  JSON.stringify({ ...s, res }, null, 1),
);
console.log(JSON.stringify(s));

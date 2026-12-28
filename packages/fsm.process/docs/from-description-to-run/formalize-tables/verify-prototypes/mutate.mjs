// Mutation test of layer 1: break one transition of a library at a time and see what catches it.
//   node mutate.mjs <work folder> <out dir> [max mutants]
// Mutants (non-failure transitions only): retarget to a sibling, retarget to the end (""), delete, rename the event.
// Each mutant: cli validate (today's static check), then routes.mjs (walker: structure + model conformance + replay
// of the proved event sequences from the traces of today's check).
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const [work, outDir, maxArg] = process.argv.slice(2);
const max = Number(maxArg ?? 60);
const CLI = "/home/user/statewalker-fsm/packages/fsm.process/scripts/cli.mjs";
const here = path.dirname(new URL(import.meta.url).pathname);
const FAIL = new Set(["failed", "timedOut", "checkFailed", "childFailed", "revise", "reask"]);
fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });

const charts = {};
for (const p of fs.readdirSync(path.join(work, "processes"))) {
  const f = path.join(work, "processes", p, "process.fsm.json");
  if (fs.existsSync(f)) charts[p] = JSON.parse(fs.readFileSync(f, "utf8"));
}
const mutants = [];
for (const [p, chart] of Object.entries(charts)) {
  const walk = (s, where) => {
    (s.transitions ?? []).forEach((t, i) => {
      const [from, ev, to] = t;
      if (from === "" || FAIL.has(ev)) return;
      const sibs = (s.states ?? []).map((c) => c.key).filter((k) => k !== to && k !== from);
      if (sibs.length)
        mutants.push({ p, where, i, kind: "retarget", to: sibs[(i * 7) % sibs.length], t });
      if (to !== "") mutants.push({ p, where, i, kind: "toEnd", to: "", t });
      mutants.push({ p, where, i, kind: "delete", t });
      mutants.push({ p, where, i, kind: "renameEvent", t });
    });
    for (const c of s.states ?? []) walk(c, [...where, c.key]);
  };
  walk(chart, []);
}
// a spread sample: every kind, across the chart
const step = Math.max(1, Math.floor(mutants.length / max));
const sample = mutants.filter((_, i) => i % step === 0).slice(0, max);
const rows = [];
let tv = 0,
  tw = 0;
for (const [n, mu] of sample.entries()) {
  const dir = path.join(outDir, `m${n}`);
  fs.cpSync(path.join(work, "processes"), path.join(dir, "processes"), { recursive: true });
  if (fs.existsSync(path.join(work, "logs"))) {
    fs.mkdirSync(path.join(dir, "logs"), { recursive: true });
    fs.cpSync(path.join(work, "logs", "model"), path.join(dir, "logs", "model"), {
      recursive: true,
    });
    fs.mkdirSync(path.join(dir, "logs", "check"), { recursive: true });
    for (const f of fs
      .readdirSync(path.join(work, "logs", "check"))
      .filter((f) => f.endsWith(".trace.json")))
      fs.copyFileSync(path.join(work, "logs", "check", f), path.join(dir, "logs", "check", f));
  }
  const file = path.join(dir, "processes", mu.p, "process.fsm.json");
  const chart = JSON.parse(fs.readFileSync(file, "utf8"));
  let s = chart;
  for (const k of mu.where) s = s.states.find((c) => c.key === k);
  const t = s.transitions[mu.i];
  if (mu.kind === "retarget" || mu.kind === "toEnd") t[2] = mu.to;
  if (mu.kind === "delete") s.transitions.splice(mu.i, 1);
  if (mu.kind === "renameEvent") t[1] = `${t[1]}X`;
  fs.writeFileSync(file, JSON.stringify(chart, null, 1));
  let a = Date.now();
  const v = spawnSync("node", [CLI, "validate", path.join(dir, "processes")], { encoding: "utf8" });
  tv += Date.now() - a;
  const vout = (v.stdout + v.stderr).split("\n").filter((l) => /^(error|warning)/.test(l));
  a = Date.now();
  spawnSync(
    "node",
    [
      "--experimental-transform-types",
      "--no-warnings",
      path.join(here, "routes.mjs"),
      dir,
      "--json",
      path.join(dir, "r.json"),
    ],
    { encoding: "utf8" },
  );
  tw += Date.now() - a;
  const r = JSON.parse(fs.readFileSync(path.join(dir, "r.json"), "utf8"));
  const found = [];
  let replay = false;
  for (const o of Object.values(r.processes)) {
    if (o.unreachableStates.length) found.push(`unreachable ${o.unreachableStates.join(",")}`);
    if (o.deadEnds.length) found.push(`deadEnds ${o.deadEnds.length}`);
    if (o.implicitBubbles.length) found.push(`implicit ${o.implicitBubbles.join(",")}`);
    if (o.problems.length) found.push(`problems ${o.problems.join(";")}`);
    if (o.modelConformance?.missing.length)
      found.push(`model missing ${o.modelConformance.missing.join(";")}`);
    if (o.modelConformance?.extra.length)
      found.push(`model extra ${o.modelConformance.extra.join(";")}`);
    if (o.replayMismatches.length) replay = true;
  }
  rows.push({
    n,
    kind: mu.kind,
    t: `${mu.p}:${mu.where.join("/")}[${mu.t.join(",")}]${mu.to !== undefined ? `→${mu.to || '""'}` : ""}`,
    validate: vout.length > 0,
    walker: found.length > 0,
    replay,
    vout: vout.slice(0, 2),
    found: found.slice(0, 3),
  });
}
const sum = (k) => rows.filter((r) => r[k]).length;
console.log(
  JSON.stringify(
    {
      mutants: rows.length,
      of: mutants.length,
      validateCatches: sum("validate"),
      walkerCatches: sum("walker"),
      replayCatches: sum("replay"),
      walkerOnly: rows.filter((r) => r.walker && !r.validate).length,
      neither: rows.filter((r) => !r.walker && !r.validate && !r.replay).length,
      byKind: Object.fromEntries(
        ["retarget", "toEnd", "delete", "renameEvent"].map((k) => [
          k,
          {
            n: rows.filter((r) => r.kind === k).length,
            validate: rows.filter((r) => r.kind === k && r.validate).length,
            walker: rows.filter((r) => r.kind === k && r.walker).length,
            replay: rows.filter((r) => r.kind === k && r.replay).length,
          },
        ]),
      ),
      msPerMutant: { validate: Math.round(tv / rows.length), walker: Math.round(tw / rows.length) },
    },
    null,
    1,
  ),
);
fs.writeFileSync(path.join(outDir, "rows.json"), JSON.stringify(rows, null, 1));
for (const r of rows.filter((r) => !r.walker && !r.validate))
  console.log("MISSED by both:", r.kind, r.t, "replay:", r.replay);

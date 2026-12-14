// Reads what a run did and checks it against a path file.
//   node trace.mjs record <run home> <trace.json>    write the run's trace
//   node trace.mjs check <path.json> <trace.json>     check one path; exit 1 on a mismatch
//   node trace.mjs ambiguous <logs/check>             list paths whose checks also pass on a path that ended the same
//                                                     way by another route (same route, other data: not listed)
// A trace: { end, steps: [{ entered: [State…], event, from: [State…] }], visits: {State: n}, children: {Process: n}, files: {path: text} }.
// A path's checks (all optional):
//   "route":    ["Manager", "!Finance", "Diagnose:failed"]  in order; "!X": X never entered; "X:e": X was active when e left it;
//               "root.1/Review:fix": a step of a child instance (each instance keeps its own order)
//   "visits":   { "Manager": 3 }                             how many times the root entered each state
//   "children": { "Section": 3 }                             how many children of each process the run spawned
//   "files":    { "report.md": "## Standards" }              a root file (or "shared/<path>") containing the text
//   "vars":     { "action.kind": "rejectBug" }               a root variable at the end (a dotted path), equal as JSON
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const read = (file) => JSON.parse(readFileSync(file, "utf8"));
const lines = (dir) =>
  readdirSync(dir)
    .sort()
    .flatMap((f) =>
      readFileSync(join(dir, f), "utf8")
        .split("\n")
        .filter((l) => l.trim())
        .map((l) => JSON.parse(l)),
    );

function record(home, out) {
  const runs = join(home, "runs");
  const run = join(
    runs,
    readdirSync(runs).find((n) => !n.startsWith(".")),
  );
  const trace = {
    end: undefined,
    steps: [],
    visits: {},
    children: {},
    files: {},
    vars: {},
    instances: {},
  };
  const snapshot = join(run, "instances", "root", "snapshot.json");
  if (existsSync(snapshot)) trace.vars = read(snapshot).variables ?? {};
  for (const e of lines(join(run, "instances", "root", "log"))) {
    if (e.type === "step") {
      const entered = Object.keys(e.visits ?? {});
      trace.steps.push({ entered, event: e.event, from: e.from ?? [] });
      for (const s of entered) trace.visits[s] = (trace.visits[s] ?? 0) + 1;
    }
    if (e.type === "end") trace.end = e.event;
  }
  for (const id of readdirSync(join(run, "instances")).filter((n) => n !== "root")) {
    const start = lines(join(run, "instances", id, "log")).find((e) => e.type === "start");
    if (start) trace.children[start.process] = (trace.children[start.process] ?? 0) + 1;
    trace.instances[id] = lines(join(run, "instances", id, "log"))
      .filter((e) => e.type === "step")
      .map((e) => ({ entered: Object.keys(e.visits ?? {}), event: e.event, from: e.from ?? [] }));
  }
  const walk = (dir, prefix) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p, `${prefix}${entry.name}/`);
      else trace.files[`${prefix}${entry.name}`] = readFileSync(p, "utf8");
    }
  };
  walk(join(run, "instances", "root", "data"), "");
  walk(join(run, "shared"), "shared/");
  writeFileSync(out, JSON.stringify(trace, null, 1));
  return trace;
}

// Returns the list of checks that fail (empty when the path matches the trace).
function mismatches(path, trace) {
  const out = [];
  const at = {}; // per instance: the position in its entered states, one entry per (step, state)
  for (const item of path.route ?? []) {
    const slash = item.indexOf("/");
    const id = slash < 0 ? "root" : item.slice(0, slash).replace(/^!/, "");
    const want = slash < 0 ? item : (item.startsWith("!") ? "!" : "") + item.slice(slash + 1);
    const steps = id === "root" ? trace.steps : (trace.instances?.[id] ?? []);
    const flat = steps.flatMap((s, step) => s.entered.map((state) => ({ step, state })));
    if (want.startsWith("!")) {
      if (flat.some((e) => e.state === want.slice(1))) out.push(`route ${item}: entered`);
      continue;
    }
    const [state, event] = want.split(":");
    const p = at[id] ?? 0;
    let next = -1;
    if (event) {
      const last = p > 0 ? flat[p - 1].step : -1;
      const step = steps.findIndex(
        (s, i) => i > last && s.event === event && s.from.includes(state),
      );
      if (step >= 0) next = flat.findIndex((e) => e.step >= step);
      if (step >= 0 && next < 0) next = flat.length;
    } else {
      const i = flat.findIndex((e, j) => j >= p && e.state === state);
      if (i >= 0) next = i + 1;
    }
    if (next < 0) out.push(`route ${item}: not found${p ? ` after ${flat[p - 1].state}` : ""}`);
    else at[id] = next;
  }
  for (const [state, n] of Object.entries(path.visits ?? {}))
    if ((trace.visits[state] ?? 0) !== n)
      out.push(`visits ${state}: ${trace.visits[state] ?? 0}, expected ${n}`);
  for (const [process, n] of Object.entries(path.children ?? {}))
    if ((trace.children[process] ?? 0) !== n)
      out.push(`children ${process}: ${trace.children[process] ?? 0}, expected ${n}`);
  for (const [file, text] of Object.entries(path.files ?? {}))
    if (!(trace.files[file] ?? "").includes(text))
      out.push(`files ${file}: does not contain ${JSON.stringify(text)}`);
  for (const [name, value] of Object.entries(path.vars ?? {})) {
    const got = name.split(".").reduce((v, k) => (v == null ? undefined : v[k]), trace.vars);
    if (JSON.stringify(got) !== JSON.stringify(value))
      out.push(`vars ${name}: ${JSON.stringify(got)}, expected ${JSON.stringify(value)}`);
  }
  return out;
}

const describe = (trace) =>
  trace.steps
    .map((s, i) =>
      i === 0 ? s.entered.join(" > ") : `-${s.event}-> ${s.entered.join(" > ") || "(end)"}`,
    )
    .join(" ");

const [command, a, b] = process.argv.slice(2);
if (command === "record") {
  const trace = record(a, b);
  console.log(`route: ${describe(trace)}`);
  console.log(
    `visits: ${JSON.stringify(trace.visits)} children: ${JSON.stringify(trace.children)}`,
  );
  console.log(`vars: ${JSON.stringify(trace.vars).slice(0, 400)}`);
  for (const [id, steps] of Object.entries(trace.instances))
    console.log(`${id}: ${describe({ steps })}`);
} else if (command === "check") {
  const bad = mismatches(read(a), read(b));
  for (const m of bad) console.log(`mismatch: ${m}`);
  process.exit(bad.length ? 1 : 0);
} else if (command === "ambiguous") {
  const names = readdirSync(a)
    .filter((f) => f.endsWith(".trace.json"))
    .map((f) => basename(f, ".trace.json"));
  const paths = Object.fromEntries(
    names.map((n) => [
      n,
      { path: read(join(a, `${n}.path.json`)), trace: read(join(a, `${n}.trace.json`)) },
    ]),
  );
  let found = 0;
  for (const n of names)
    for (const m of names) {
      if (n === m || paths[n].trace.end !== paths[m].trace.end) continue;
      if (describe(paths[n].trace) === describe(paths[m].trace)) continue; // the same way with other data
      if (mismatches(paths[n].path, paths[m].trace).length === 0) {
        console.log(
          `AMBIGUOUS  ${n}: its checks also pass on ${m} (add a route step, visits, children, files or vars that tell them apart)`,
        );
        found++;
        break;
      }
    }
  process.exit(found ? 1 : 0);
}

// Reads what a run did and checks it against a path file.
//   node trace.mjs record <run home> <trace.json>    write the run's trace
//   node trace.mjs check <path.json> <trace.json>     check one path; exit 1 on a mismatch
//   node trace.mjs waits <run home>                  print the states of a run that waits on nothing (no open form,
//                                                     no running job, no timer armed on the active states): nothing
//                                                     can move it, so check.sh stops it after its quiet seconds
//   node trace.mjs ambiguous <logs/check>             list paths whose checks also pass on a path that ended the same
//                                                     way by another route (same route, other data: not listed)
// A trace: { end, steps: [{ entered: [State…], event, from: [State…] }], visits: {State: n}, children: {Process: n}, files: {path: text} }.
// A path's checks (all optional):
//   "route":    ["Manager", "!Finance", "Diagnose:failed"]  in order; "!X": X never entered; "X:e": X was active when e left it;
//               "root.1/Review:fix": a step of a child instance (each instance keeps its own order)
//   "visits":   { "Manager": 3 }                             how many times the root entered each state
//   "children": { "Section": 3 }                             how many children of each process the run spawned
//   "files":    { "report.md": "## Standards", "spec.md": ["## A", "## B"], "!draft.md": "" }  a root file (or "shared/<path>", "fixtures/<path>": the run's copy of the fakes) containing the text ("!text": not containing it); "!file": never written
//   "vars":     { "action.kind": "rejectBug" }               a root variable at the end (a dotted path), equal as JSON
//   "forms":    { "details#2": "Which model?" }              the 2nd time form `details` opened (in the root), its message or
//               default held the text ("details": any time; "root.1/ballot": in a child)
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

function record(home, out, fixtures) {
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
    forms: [],
    errors: [],
  };
  // A failed step from a code error (a trigger or handler that threw, outputs or events the chart
  // does not allow): never a way a path is meant to go.
  const BUGS = ["error", "outputs", "events", "inputs", "ask", "show", "spawn"];
  const bug = (instance, e) => {
    if (e.event === "failed" && BUGS.includes(e.facts?.check))
      trace.errors.push({
        instance,
        state: (e.from ?? []).at(-1),
        check: e.facts.check,
        message: e.facts.message ?? "",
      });
  };
  const form = (instance, e) =>
    trace.forms.push({
      instance,
      id: e.request?.id,
      message: e.request?.message ?? "",
      default: e.request?.default,
    });
  const snapshot = join(run, "instances", "root", "snapshot.json");
  if (existsSync(snapshot)) trace.vars = read(snapshot).variables ?? {};
  for (const e of lines(join(run, "instances", "root", "log"))) {
    if (e.type === "step") {
      bug("root", e);
      const entered = Object.keys(e.visits ?? {});
      trace.steps.push({ entered, event: e.event, from: e.from ?? [] });
      for (const s of entered) trace.visits[s] = (trace.visits[s] ?? 0) + 1;
    }
    if (e.type === "end") trace.end = e.event;
    if (e.type === "request") form("root", e);
  }
  for (const id of readdirSync(join(run, "instances")).filter((n) => n !== "root")) {
    const start = lines(join(run, "instances", id, "log")).find((e) => e.type === "start");
    if (start) trace.children[start.process] = (trace.children[start.process] ?? 0) + 1;
    trace.instances[id] = lines(join(run, "instances", id, "log"))
      .filter((e) => {
        if (e.type === "request") form(id, e);
        if (e.type === "step") bug(id, e);
        return e.type === "step";
      })
      .map((e) => ({ entered: Object.keys(e.visits ?? {}), event: e.event, from: e.from ?? [] }));
  }
  const walk = (dir, prefix) => {
    if (!existsSync(dir)) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) {
        if (entry.name !== ".git" && entry.name !== "node_modules")
          walk(p, `${prefix}${entry.name}/`);
      } else trace.files[`${prefix}${entry.name}`] = readFileSync(p, "utf8");
    }
  };
  walk(join(run, "instances", "root", "data"), "");
  for (const id of Object.keys(trace.instances))
    if (id !== "root") walk(join(run, "instances", id, "data"), `${id}/`);
  walk(join(run, "shared"), "shared/");
  if (fixtures) walk(fixtures, "fixtures/"); // the run's copy of the fakes, after the run
  writeFileSync(out, JSON.stringify(trace, null, 1));
  return trace;
}

// Every state key of the library ($FSM_LIBRARY), so a check naming no state fails instead of passing.
const known = (() => {
  const dir = process.env.FSM_LIBRARY;
  if (!dir || !existsSync(dir)) return undefined;
  const keys = new Set();
  const add = (s) => {
    keys.add(s.key);
    for (const c of s.states ?? []) add(c);
  };
  for (const p of readdirSync(dir)) {
    const chart = join(dir, p, "process.fsm.json");
    if (existsSync(chart)) add(read(chart));
  }
  return keys;
})();

// Returns the list of checks that fail (empty when the path matches the trace).
function mismatches(path, trace) {
  const out = [];
  for (const e of trace.errors ?? [])
    out.push(`${e.instance}/${e.state} failed on a code error (${e.check}): ${e.message}`);
  if (known) {
    const names = [
      ...(path.route ?? []).map(
        (i) =>
          i
            .replace(/^!/, "")
            .replace(/^root[.\d]*\//, "")
            .split(":")[0],
      ),
      ...Object.keys(path.visits ?? {}).map((k) => k.replace(/^root[.\d]*\//, "")),
    ];
    for (const n of names)
      if (!known.has(n)) out.push(`${n}: no state of that name in the library`);
  }
  const at = {}; // per instance: the position in its entered states, one entry per (step, state)
  for (const item of path.route ?? []) {
    const slash = item.indexOf("/");
    const id = slash < 0 ? "root" : item.slice(0, slash).replace(/^!/, "");
    const want = slash < 0 ? item : (item.startsWith("!") ? "!" : "") + item.slice(slash + 1);
    const steps = id === "root" ? trace.steps : (trace.instances?.[id] ?? []);
    const flat = steps.flatMap((s, step) => s.entered.map((state) => ({ step, state })));
    if (want.startsWith("!")) {
      const [state, event] = want.slice(1).split(":");
      const happened = event
        ? steps.some((s) => s.event === event && s.from.includes(state))
        : flat.some((e) => e.state === state);
      if (happened) out.push(`route ${item}: ${event ? "happened" : "entered"}`);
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
  for (const [key, n] of Object.entries(path.visits ?? {})) {
    const slash = key.indexOf("/");
    const got =
      slash < 0
        ? (trace.visits[key] ?? 0)
        : (trace.instances?.[key.slice(0, slash)] ?? []).filter((s) =>
            s.entered.includes(key.slice(slash + 1)),
          ).length;
    if (got !== n) out.push(`visits ${key}: ${got}, expected ${n}`);
  }
  for (const [process, n] of Object.entries(path.children ?? {}))
    if ((trace.children[process] ?? 0) !== n)
      out.push(`children ${process}: ${trace.children[process] ?? 0}, expected ${n}`);
  for (const [file, text] of Object.entries(path.files ?? {})) {
    if (file.startsWith("!")) {
      if (file.slice(1) in trace.files) out.push(`files ${file}: exists`);
    } else
      for (const part of Array.isArray(text) ? text : [text]) {
        const body = `\n${trace.files[file] ?? ""}`; // a heading on the first line matches "\n# Title" too
        if (!(file in trace.files)) out.push(`files ${file}: missing`);
        else if (part.startsWith("!")) {
          if (body.includes(part.slice(1)))
            out.push(`files ${file}: contains ${JSON.stringify(part.slice(1))}`);
        } else if (!body.includes(part))
          out.push(`files ${file}: does not contain ${JSON.stringify(part)}`);
      }
  }
  for (const [key, text] of Object.entries(path.forms ?? {})) {
    const slash = key.indexOf("/");
    const instance = slash < 0 ? "root" : key.slice(0, slash);
    // "<instance>/<ask>" or, as answers spell it, "<instance>/<State>/<ask>"
    const [formId, nth] = (slash < 0 ? key : key.slice(key.lastIndexOf("/") + 1)).split("#");
    const opened = (trace.forms ?? []).filter((f) => f.instance === instance && f.id === formId);
    const pick = nth ? [opened[Number(nth) - 1]].filter(Boolean) : opened;
    for (const part of Array.isArray(text) ? text : [text]) {
      const shown = (f) => `${f.message}\n${JSON.stringify(f.default ?? {})}`;
      if (!pick.length) out.push(`forms ${key}: never opened`);
      else if (part.startsWith("!")) {
        // "!text": opened, and none of the picked openings shows it (a cleared note)
        if (pick.some((f) => shown(f).includes(part.slice(1))))
          out.push(`forms ${key}: shows ${JSON.stringify(part.slice(1))}`);
      } else if (!pick.some((f) => shown(f).includes(part)))
        out.push(`forms ${key}: nothing containing ${JSON.stringify(part)}`);
    }
  }
  for (const [name, value] of Object.entries(path.vars ?? {})) {
    const got = name.split(".").reduce((v, k) => (v == null ? undefined : v[k]), trace.vars);
    if (JSON.stringify(got) !== JSON.stringify(value))
      out.push(`vars ${name}: ${JSON.stringify(got)}, expected ${JSON.stringify(value)}`);
  }
  return out;
}

const route = (steps) =>
  steps
    .map((s, i) =>
      i === 0 ? s.entered.join(" > ") : `-${s.event}-> ${s.entered.join(" > ") || "(end)"}`,
    )
    .join(" ");
// The root's route, then each child's: two traces that differ only in data describe the same.
const describe = (trace) =>
  [
    route(trace.steps),
    ...Object.entries(trace.instances ?? {}).map(([id, steps]) => `${id}: ${route(steps)}`),
  ].join("\n");

// A run that waits on nothing: every running instance has no open request, no pending or blocked agent job, no spawn
// whose child can still move, and no timer (after, at, timeout) on its active states; the root's (and each child's)
// active state is printed. A trigger's own wake-up (a self-scheduled time) is not visible here, so a quiet run is
// stopped only after check.sh's quiet seconds.
function waits(home) {
  const runs = join(home, "runs");
  if (!existsSync(runs)) return [];
  const run = readdirSync(runs).find((n) => !n.startsWith("."));
  if (!run) return [];
  const dir = join(runs, run, "instances");
  if (!existsSync(dir)) return [];
  const snap = (id) => {
    const f = join(dir, id, "snapshot.json");
    return existsSync(f) ? read(f) : undefined;
  };
  const chartOf = (hash) => {
    const f = join(home, "bundles", String(hash), "process.fsm.json");
    return existsSync(f) ? read(f) : undefined;
  };
  const stuck = new Map();
  const idle = (id, depth = 0) => {
    if (depth > 8) return false;
    const s = snap(id);
    if (!s) return false;
    if (s.status !== "running") return false;
    for (const v of Object.values(s.stateData ?? {}))
      for (const r of Object.values(v ?? {}))
        if (r?.type === "request" && r?.request?.status === "open") return false;
    if (JSON.stringify(s.stateData ?? {}).includes('"status":"open"')) return false;
    // Timers on the active chain: a leaf timeout, an after window, an at time.
    const path = s.machine?.path ?? [];
    let node = chartOf(s.hash);
    for (let i = 0; node && i < path.length; i++) {
      if (i > 0) node = (node.states ?? []).find((x) => x.key === path[i]);
      if (!node) break;
      const leaf = i === path.length - 1;
      const at = Object.keys(node.at ?? {}).some(
        (p) =>
          p
            .split(".")
            .reduce((v, k) => (v && typeof v === "object" ? v[k] : undefined), s.variables ?? {}) !=
          null,
      );
      if ((leaf && node.timeout) || Object.keys(node.after ?? {}).length || at) return false;
    }
    const jobs = join(dir, id, "jobs");
    if (existsSync(jobs))
      for (const f of readdirSync(jobs).filter((n) => n.endsWith(".json"))) {
        const j = read(join(jobs, f));
        if (!["pending", "blocked", "started", "running"].includes(String(j.status))) continue; // the engine marks a job "started" before it has a handle (core/jobs.ts)
        if (j.kind !== "spawn" || j.child === undefined) return false;
        if (!idle(`${id}.${j.child}`, depth + 1)) return false;
      }
    stuck.set(id, `${s.process}/${path.slice(1).join("/") || path[0]}`);
    return true;
  };
  if (!idle("root")) return [];
  return [...stuck].map(([id, state]) => (id === "root" ? state : `${id} ${state}`));
}

const [command, a, b, c] = process.argv.slice(2);
if (command === "waits") {
  for (const l of waits(a)) console.log(l);
  process.exit(0);
}
if (command === "record") {
  const trace = record(a, b, c);
  console.log(`route: ${route(trace.steps)}`);
  console.log(
    `visits: ${JSON.stringify(trace.visits)} children: ${JSON.stringify(trace.children)}`,
  );
  console.log(`vars: ${JSON.stringify(trace.vars)}`);
  const opened = {};
  for (const f of trace.forms) {
    const key = `${f.instance === "root" ? "" : `${f.instance}/`}${f.id}`;
    opened[key] = (opened[key] ?? 0) + 1;
    console.log(`form ${key}#${opened[key]}: ${f.message.replace(/\s+/g, " ").slice(0, 160)}`);
  }
  for (const [id, steps] of Object.entries(trace.instances)) console.log(`${id}: ${route(steps)}`);
} else if (command === "check") {
  const bad = mismatches(read(a), read(b));
  for (const m of bad) console.log(`mismatch: ${m}`);
  process.exit(bad.length ? 1 : 0);
} else if (command === "ambiguous") {
  const names = readdirSync(a)
    .filter((f) => f.endsWith(".trace.json") && !f.startsWith("real-"))
    .map((f) => basename(f, ".trace.json"));
  const paths = Object.fromEntries(
    names.map((n) => [
      n,
      { path: read(join(a, `${n}.path.json`)), trace: read(join(a, `${n}.trace.json`)) },
    ]),
  );
  let found = 0;
  for (const n of names) {
    // every other path the checks pass on, so one round names all the pairs
    const also = names.filter(
      (m) =>
        m !== n &&
        paths[n].trace.end === paths[m].trace.end &&
        describe(paths[n].trace) !== describe(paths[m].trace) && // the same way with other data
        mismatches(paths[n].path, paths[m].trace).length === 0,
    );
    if (also.length === 0) continue;
    console.log(
      `AMBIGUOUS  ${n}: its checks also pass on ${also.join(", ")} (a route matches in order with other steps allowed between, so it never rules out an extra loop: add "visits", a "!State" or "!State:event" step, or children, files, vars, forms)`,
    );
    found++;
  }
  process.exit(found ? 1 : 0);
}

// The data-flow path picker: what crosses a state boundary, and which existing path proves it.
//   node paths-needed.mjs <work> [--json <file>]
// Layers 1 and 2 (routes.mjs, cases.mjs) prove every route and every rule without a run; what only a run shows is
// the data a state hands on: a variable or file one state writes and a later one reads, and each parameter a
// spawning state gives its child. For each crossing, a path covers it when it checks the value where it is used: a
// `vars` check on the variable, a `files` check on the file or on a file the reader writes, a `forms` check on an
// ask whose text reads it (a spawn parameter: a check in the child, `root.N/…` or `shared/…`, on what a child state
// reading the parameter shows or writes); when the path's trace is in <work>/logs/check, it must enter the writer and
// the reader. A writer: a rule's set, a state's declared outputs, a write, a spawn's into. A reader: a state's
// declared inputs, or its rules, asks, writes and spawn reading the name. A path also covers a crossing into an agent
// state whose stand-in compares it (`$given` in scripted/standins.gen.json, lib/standins.ts).
// Prints one line per crossing (NEEDED when no path covers it), then the paths to keep: the fewest that cover every
// covered crossing, one happy path (an expected end that is no decline, refusal or failure) and the real-* paths.
// Exit 0: the list is information for whoever writes the paths.
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { loadLibrary, routesOf, spawnedBy } from "./routes.mjs";

const UNHAPPY =
  /^(declin|reject|refus|fail|timedOut|timeout|checkFailed|childFailed|abandon|cancel|expired|withdraw|unconfirm|missing|outOfScope|stopped)/i;
const lit = (expr) => {
  try {
    const v = JSON.parse(expr);
    return typeof v === "string" ? v : undefined;
  } catch {
    return undefined;
  }
};
const textOf = (x) => (x === undefined ? "" : typeof x === "string" ? x : JSON.stringify(x));

/** Every leaf of a process with what it writes and reads, and the texts that show what it reads. */
function leavesOf(chart) {
  const out = [];
  const walk = (s) => {
    if (!s.states?.length && s !== chart) {
      const writes = { vars: new Set(), files: new Set() };
      for (const r of s.table ?? []) for (const k of Object.keys(r.set ?? {})) writes.vars.add(k);
      for (const v of s.outputs?.variables ?? []) writes.vars.add(v.name);
      for (const f of s.outputs?.files ?? []) writes.files.add(f.path);
      for (const w of s.write ?? []) {
        const p = lit(w.path);
        if (p) writes.files.add(p);
      }
      if (s.spawn?.into) writes.vars.add(s.spawn.into);
      const rules = (s.table ?? [])
        .map((r) => [r.when, ...Object.values(r.set ?? {}), r.reason ?? ""].join("\n"))
        .join("\n");
      const asks = Object.fromEntries(
        Object.entries(s.asks ?? {}).map(([id, a]) => [id, textOf(a)]),
      );
      const writeText = (s.write ?? [])
        .map((w) => `${w.path}\n${w.content}\n${w.when ?? ""}`)
        .join("\n");
      const spawnText = textOf(s.spawn) + textOf(s.spawns);
      const all = [rules, ...Object.values(asks), writeText, spawnText].join("\n");
      const reads = { vars: new Set(), files: new Set(), params: new Set() };
      for (const v of s.inputs?.variables ?? []) reads.vars.add(v.name);
      for (const f of s.inputs?.files ?? []) reads.files.add(f.path);
      for (const m of all.matchAll(/\bvars\.(\w+)/g)) reads.vars.add(m[1]);
      for (const m of all.matchAll(/\bfiles\["([^"]+)"\]|"([^"]+)" in files/g))
        reads.files.add(m[1] ?? m[2]);
      for (const m of all.matchAll(/\bparams\.(\w+)/g)) reads.params.add(m[1]);
      const spawns = [...new Set(spawnedBy(s))].map((process) => ({
        process,
        parameters: Object.keys(
          (s.spawn?.process === process
            ? s.spawn.parameters
            : (s.spawns ?? []).find((x) => x?.process === process)?.parameters) ?? {},
        ),
      }));
      out.push({
        key: s.key,
        writes,
        reads,
        asks,
        all,
        spawns,
        outFiles: writes.files,
        templateWrites: (s.write ?? []).some((w) => !lit(w.path)),
      });
    }
    for (const c of s.states ?? []) walk(c);
  };
  walk(chart);
  return out;
}

const mentions = (text, kind, name) =>
  kind === "var"
    ? new RegExp(`\\bvars\\.${name}\\b`).test(text)
    : kind === "file"
      ? text.includes(`files["${name}"]`) || text.includes(`"${name}" in files`)
      : new RegExp(`\\bparams\\.${name}\\b`).test(text);

function readPaths(work) {
  const dir = join(work, "paths");
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json") && !f.endsWith(".params.json"))
    .sort()
    .flatMap((f) => {
      try {
        const p = JSON.parse(readFileSync(join(dir, f), "utf8"));
        if (!p.process) return [];
        const name = f.slice(0, -5);
        const tf = join(work, "logs", "check", `${name}.trace.json`);
        let entered;
        // v1.1: the state:event pairs the path takes, from its route and its last trace (decision branches).
        const taken = new Set(
          (p.route ?? [])
            .filter((r) => typeof r === "string" && !r.startsWith("!"))
            .map((r) => r.split("/").at(-1)),
        );
        if (existsSync(tf))
          try {
            const t = JSON.parse(readFileSync(tf, "utf8"));
            for (const steps of [t.steps ?? [], ...Object.values(t.instances ?? {})])
              for (const st of steps)
                if (st?.event && st?.from?.length) taken.add(`${st.from.at(-1)}:${st.event}`);
            entered = new Set();
            for (const st of t.steps ?? [])
              for (const e of st.entered ?? []) entered.add(`${t.steps[0]?.entered?.[0]}/${e}`);
            for (const steps of Object.values(t.instances ?? {}))
              for (const st of steps)
                for (const e of st.entered ?? []) entered.add(`${steps[0]?.entered?.[0]}/${e}`);
          } catch {}
        return [{ name, ...p, entered, taken }];
      } catch {
        return [];
      }
    });
}

/** The crossings of a library, each with the paths that cover it, and the paths to keep. */
export function pathsNeeded(work, loaded, routes) {
  const procs = Object.fromEntries(
    Object.entries(loaded.lib).map(([n, p]) => [
      n,
      { leaves: leavesOf(p.chart), manifest: p.manifest },
    ]),
  );
  const paths = readPaths(work);
  const crossings = [];
  // a writer can come before a reader on some route of the process (the covering routes of layer 1)
  const before = (proc, a, b) => {
    const rs = routes.processes[proc]?.routes ?? [];
    if (!rs.length) return true;
    return rs.some((r) => {
      const ks = r.route.map((p) => p.slice(0, p.lastIndexOf(":")).split("/").at(-1));
      const i = ks.indexOf(a);
      return i >= 0 && ks.slice(i + 1).includes(b);
    });
  };
  for (const [proc, { leaves }] of Object.entries(procs)) {
    for (const kind of ["var", "file"]) {
      const set = kind === "var" ? "vars" : "files";
      const names = new Set(leaves.flatMap((l) => [...l.writes[set]]));
      for (const name of names) {
        const writers = leaves.filter((l) => l.writes[set].has(name));
        const readers = leaves.filter(
          (l) =>
            l.reads[set].has(name) &&
            writers.some((w) => w.key !== l.key && before(proc, w.key, l.key)),
        );
        if (!readers.length) continue;
        crossings.push({
          proc,
          kind,
          name,
          writers: writers.map((w) => w.key),
          readers: readers.map((r) => r.key),
          _readers: readers,
        });
      }
    }
    for (const l of leaves)
      for (const sp of l.spawns) {
        const child = procs[sp.process];
        if (!child) continue;
        const declared = Object.keys(child.manifest.parameters?.properties ?? {});
        const given = sp.parameters.length ? sp.parameters : declared;
        for (const p of given) {
          const childReaders = child.leaves.filter((c) => c.reads.params.has(p));
          if (!childReaders.length) continue;
          crossings.push({
            proc,
            kind: "param",
            name: p,
            child: sp.process,
            writers: [l.key],
            readers: childReaders.map((c) => `${sp.process}/${c.key}`),
            _readers: childReaders,
          });
        }
      }
  }
  const given = Object.fromEntries(
    Object.keys(procs).map((n) => {
      try {
        return [
          n,
          JSON.parse(
            readFileSync(join(work, "processes", n, "scripted", "standins.gen.json"), "utf8"),
          ).$given ?? {},
        ];
      } catch {
        return [n, {}];
      }
    }),
  );
  const compared = (path, c) => {
    const name = c.kind === "file" ? `file:${c.name}` : c.name;
    const states = new Set(c._readers.map((r) => r.key));
    return Object.entries(given[c.child ?? c.proc]?.[path.name] ?? {}).some(
      ([k, v]) => states.has(k.slice(k.indexOf("/") + 1, k.lastIndexOf("#"))) && name in v,
    );
  };
  const spawnsOf = (proc) =>
    new Set((procs[proc]?.leaves ?? []).flatMap((l) => l.spawns.map((x) => x.process)));
  const covers = (path, c) => {
    if (compared(path, c)) return true;
    let vars = Object.keys(path.vars ?? {});
    let files = Object.keys(path.files ?? {}).filter((k) => !k.startsWith("!"));
    let forms = Object.keys(path.forms ?? {});
    let entered = (k) => !path.entered || path.entered.has(`${c.proc}/${k}`);
    if (path.process !== c.proc) {
      // a crossing inside a child: the parent's path checks it in the child (root.N/…; a file under shared/)
      if (!spawnsOf(path.process).has(c.proc) || c.kind === "param") return false;
      const strip = (ks) =>
        ks.filter((k) => /^root\.\d+\//.test(k)).map((k) => k.replace(/^root\.\d+\//, ""));
      vars = strip(vars);
      forms = strip(forms);
      files = [...strip(files), ...files.filter((f) => f.startsWith("shared/"))];
      entered = () => true;
    }
    if (c.kind !== "param") {
      if (!c.writers.some(entered)) return false;
      const rs = c._readers.filter((r) => entered(r.key));
      if (!rs.length) return false;
      if (c.kind === "var" && vars.some((v) => v === c.name || v.startsWith(`${c.name}.`)))
        return true;
      if (c.kind === "file" && files.includes(c.name)) return true;
      for (const r of rs) {
        if (files.some((f) => r.outFiles.has(f))) return true;
        if (vars.some((v) => r.writes.vars.has(v.split(".")[0]))) return true;
        if (files.some((f) => f.startsWith("shared/") && r.templateWrites)) return true;
        if (
          forms.some(
            (f) =>
              r.asks[f.split("#")[0]] !== undefined &&
              mentions(r.asks[f.split("#")[0]], c.kind, c.name),
          )
        )
          return true;
      }
      return false;
    }
    // a parameter: a check in the child on what a child state reading it shows or writes
    const childForms = forms
      .filter((f) => /^root\.\d+\//.test(f))
      .map((f) => f.split("/").pop().split("#")[0]);
    const childFiles = files
      .filter((f) => /^(root\.\d+|shared)\//.test(f))
      .map((f) => f.replace(/^root\.\d+\//, ""));
    const childVars = vars.filter((v) => /^root\.\d+\//.test(v));
    for (const r of c._readers) {
      if (childForms.some((f) => r.asks[f] !== undefined)) return true;
      if (
        childFiles.some((f) =>
          [...r.outFiles].some(
            (o) => f === o || f.endsWith(`/${o}`) || o.includes(f.split("/").pop()),
          ),
        )
      )
        return true;
      if (
        childVars.length &&
        [...r.writes.vars].some((w) =>
          childVars.some((v) => v.endsWith(`/${w}`) || v.includes(`/${w}.`)),
        )
      )
        return true;
      // a shared file written by a template path: the child writes shared/<…> and the path checks one under shared/
      if (childFiles.some((f) => f.startsWith("shared/")) && r.templateWrites) return true;
    }
    return false;
  };
  for (const c of crossings) c.coveredBy = paths.filter((p) => covers(p, c)).map((p) => p.name);
  // the paths to keep: real-* always, one happy path per process, then the fewest covering every covered crossing
  const keep = new Set(paths.filter((p) => p.name.startsWith("real-")).map((p) => p.name));
  const happy = {};
  for (const proc of Object.keys(procs)) {
    const ps = paths.filter(
      (p) =>
        p.process === proc &&
        !p.name.startsWith("real-") &&
        p.expect &&
        !UNHAPPY.test(String(p.expect)),
    );
    if (!ps.length) continue;
    const best = ps.sort(
      (a, b) =>
        crossings.filter((c) => c.coveredBy.includes(b.name)).length -
          crossings.filter((c) => c.coveredBy.includes(a.name)).length ||
        (b.route?.length ?? 0) - (a.route?.length ?? 0),
    )[0];
    happy[proc] = best.name;
    keep.add(best.name);
  }
  const need = new Set(
    crossings
      .map((c, i) => (c.coveredBy.length && !c.coveredBy.some((n) => keep.has(n)) ? i : -1))
      .filter((i) => i >= 0),
  );
  while (need.size) {
    let best;
    let bs = 0;
    for (const p of paths) {
      const n = [...need].filter((i) => crossings[i].coveredBy.includes(p.name)).length;
      if (n > bs) [bs, best] = [n, p.name];
    }
    keep.add(best);
    for (const i of [...need]) if (crossings[i].coveredBy.includes(best)) need.delete(i);
  }
  const clean = crossings.map(({ _readers, ...c }) => c);
  // v1.1 (v1/s2: the SEV3 branch untaken while every crossing was covered): each branch of a decision (an event of a
  // table leaf with no form, no agent and no spawn, among two or more of its own) and the paths taking it. Layer 1
  // proves each on a covering route; one no path takes is listed (BRANCH), for a path or a reason in model/paths.json.
  const ENGINE = new Set(["failed", "childFailed", "timedOut", "checkFailed", "revise", "reask"]);
  const branches = [];
  for (const [proc, p] of Object.entries(loaded.lib)) {
    const walk = (st, top) => {
      const kids = Array.isArray(st?.states) ? st.states : [];
      if (!top && !kids.length && Array.isArray(st?.events) && !st.asks && !st.agent && !st.spawn) {
        const evs = [
          ...new Set(st.events.map((r) => String(r?.event)).filter((e) => !ENGINE.has(e))),
        ];
        if (evs.length >= 2)
          for (const e of evs)
            branches.push({
              proc,
              state: String(st.key),
              event: e,
              takenBy: paths
                .filter(
                  (x) =>
                    (x.process === proc || spawnsOf(x.process).has(proc)) &&
                    x.taken?.has(`${st.key}:${e}`),
                )
                .map((x) => x.name),
            });
      }
      kids.forEach((k) => walk(k, false));
    };
    walk(p.raw ?? p.chart, true);
  }
  return {
    crossings: clean,
    paths: paths.map((p) => p.name),
    keep: [...keep].sort(),
    happy,
    needed: clean.filter((c) => !c.coveredBy.length),
    branches,
    untakenBranches: branches.filter((b) => !b.takenBy.length),
  };
}

export const branchLine = (b) =>
  `BRANCH      ${b.proc}/${b.state}:${b.event}: no path takes this decision branch (layer 1 proves its route; take it in a path, or give the reason in model/paths.json's untaken)`;
export const crossingLine = (c) => {
  const what = c.kind === "param" ? `parameter ${c.name} of ${c.child}` : `${c.kind} ${c.name}`;
  const from = `${c.writers.join(", ")} → ${c.readers.join(", ")}`;
  return c.coveredBy.length
    ? `  covered   ${c.proc}: ${what} (${from}) by ${c.coveredBy.slice(0, 3).join(", ")}${c.coveredBy.length > 3 ? ` +${c.coveredBy.length - 3}` : ""}`
    : `NEEDED      ${c.proc}: ${what} (${from}): no path checks it where it is used`;
};

async function main() {
  const argv = process.argv.slice(2);
  const work = resolve(argv[0] ?? ".");
  const jsonOut = argv.includes("--json") ? argv[argv.indexOf("--json") + 1] : undefined;
  const loaded = await loadLibrary(work);
  const routes = routesOf(work, loaded);
  const r = pathsNeeded(work, loaded, routes);
  for (const c of [...r.needed, ...r.crossings.filter((c) => c.coveredBy.length)])
    if (!c.coveredBy.length || argv.includes("--all")) console.log(crossingLine(c));
  for (const b of r.untakenBranches) console.log(branchLine(b));
  console.log(
    `branches: ${r.branches.length} decision branches, ${r.branches.length - r.untakenBranches.length} taken by a path`,
  );
  console.log(
    `paths-needed: ${r.crossings.length} crossings, ${r.crossings.length - r.needed.length} covered, ${r.needed.length} need a path; keep ${r.keep.length} of ${r.paths.length} paths: ${r.keep.join(", ")}`,
  );
  if (jsonOut) writeFileSync(jsonOut, `${JSON.stringify({ work, ...r }, null, 1)}\n`);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();

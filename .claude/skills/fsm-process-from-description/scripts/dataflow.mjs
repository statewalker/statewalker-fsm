// Static layer 3, data flow along routes: a must-define analysis over each process's configuration graph (witness.mjs,
// routes.mjs's walk: composites flattened into leaf stacks, loops by fixpoint), no code run. Reads and writes come from
// the engine's data-scope analysis (analyzeLibrary, docs/data-scopes.md: tables, forms, writes, spawns, triggers,
// handlers) and, per event, from the chart (a rule's `set` is written only on its own event).
// A cell is defined on entry to the start when it is a parameter, an import (`imports.files`, a declared import) or
// declared with a `default`. A transition taken from leaf L by event e writes:
//   - a rule's `set` keys on its event (on every rule of that event: must; on some: may);
//   - L's required declared outputs, its agent's outputs, its unconditional `write`s, its spawn's `into` and its
//     children's shared exports (the join leaves), and what its code writes (handlers, trigger assigns): must;
//   - its `required: false` outputs and conditional `write`s: may;
//   - nothing on an engine failure (failed, timedOut, childFailed) or a send-back (revise, reask, checkFailed).
// Findings (one line each, with a witness route):
//   READ BEFORE WRITE  error    a cell a leaf reads that no route into it writes first (unless the read is guarded:
//                               a `required: false` input, `has(vars.x)`, `"p" in files`; then a warning)
//   READ BEFORE WRITE  warning  a cell some routes into a leaf write first and some do not, read unguarded
//   UNCHANGED OUTPUT   error    an agent leaf whose required `event` output must change on its first visit, entered
//                               on a route where the event it must claim for a transition is already the value an
//                               earlier agent left (the engine fails: declared outputs did not change)
//   UNCHANGED OUTPUT   warning  another required output an earlier state may already have written on the way in
//   MISSING OUTPUT     error    a table leaf (no agent, no code: a handler beside a table writes before it) leaving by an event without writing a required output
//   COMPOSITE OUTPUT   warning  a composite left by a route on which one of its required outputs is never written
//   SCHEMA CONFLICT    warning  two states declaring one cell they write with different schemas
import { witnessText } from "./witness.mjs";

/** The top-level `&&` conjuncts of a CEL expression (parentheses, brackets and strings respected). */
function conjuncts(e) {
  const out = [];
  let depth = 0;
  let start = 0;
  let str = null;
  for (let i = 0; i < e.length; i++) {
    const ch = e[i];
    if (str) {
      if (ch === "\\") i++;
      else if (ch === str) str = null;
      continue;
    }
    if (ch === '"' || ch === "'") str = ch;
    else if ("([{".includes(ch)) depth++;
    else if (")]}".includes(ch)) depth--;
    else if (depth === 0 && ch === "&" && e[i + 1] === "&") {
      out.push(e.slice(start, i));
      start = i + 2;
      i++;
    }
  }
  out.push(e.slice(start));
  // an expression wholly in parentheses is one conjunct of its own `&&`s
  return out.length === 1 && /^\s*\(.*\)\s*$/s.test(out[0]) && depth === 0
    ? conjuncts(out[0].trim().slice(1, -1)).filter(Boolean)
    : out;
}

const ENGINE_FAILURES = new Set(["failed", "timedOut", "childFailed"]);
const SEND_BACKS = new Set(["revise", "reask", "checkFailed"]);
const isEnd = (k) => k.startsWith("END:");
const stackOf = (k) => k.split("#")[0];
const leafOf = (k) => stackOf(k).split("/").at(-1);
const varCell = (n) => `var:${n}`;
const fileCell = (p) => `file:/${String(p).replace(/^\.?\/+/, "")}`;
const lit = (expr) => {
  try {
    const v = JSON.parse(expr);
    return typeof v === "string" ? v : undefined;
  } catch {
    return undefined;
  }
};
const globRe = (p) =>
  new RegExp(`^${p.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*")}$`);
/** Whether a written cell (a literal or a pattern) can be the cell a read names (a literal or a pattern). */
const sameCell = (w, r) =>
  w === r ||
  (w.includes("*") && globRe(w).test(r)) ||
  (r.includes("*") && globRe(r).test(w)) ||
  (w.includes("*") && r.includes("*") && w.replace(/\*/g, "") === r.replace(/\*/g, ""));
const has = (set, c) => {
  if (set.has(c)) return true;
  for (const w of set) if (sameCell(w, c)) return true;
  return false;
};
const claimOf = (rule) => /outputs\.event\s*==\s*"([^"]+)"/.exec(String(rule?.when ?? ""))?.[1];
const canonSchema = (s) =>
  s
    ? JSON.stringify({
        type: s.type ?? (s.enum ? "string" : undefined),
        enum: s.enum ? [...s.enum].map(String).sort() : undefined,
        items: s.items?.type,
      })
    : undefined;

/** Per-process leaf facts: the cells each leaf writes on each event, reads, and how. */
function leafFacts(name, p, scopes, libScopes) {
  const { chart, manifest, prompts } = p;
  const byKey = {};
  const parentOf = {};
  const index = (s, parent) => {
    byKey[s.key] = s;
    parentOf[s.key] = parent;
    for (const c of s.states ?? []) index(c, s);
  };
  index(chart, undefined);
  const access = {};
  for (const st of scopes.states) access[st.key] = st;
  const engine = new Set(scopes.cells.filter((c) => c.engine).map((c) => c.id));
  const facts = {};
  for (const [key, s] of Object.entries(byKey)) {
    if (s.states?.length || s === chart) continue;
    const a = access[key] ?? {
      reads: [],
      writes: [],
      sharedReads: [],
      sharedWrites: [],
      roles: [],
    };
    const agent = prompts.includes(key) || (!!s.agent && !s.asks);
    const code = a.roles.includes("code");
    const outVars = s.outputs?.variables ?? [];
    const outFiles = s.outputs?.files ?? [];
    const mustAll = new Set();
    const mayAll = new Set();
    const accounted = new Set();
    for (const v of outVars) {
      accounted.add(varCell(v.name));
      // an agent returns its declared outputs (a required one always); a table leaf only through its rules' sets
      // code (a trigger's assign, a handler) is read leniently: its declared outputs count as written on its exits
      // (a table leaf's handler too: it runs before the table, so what it declares is there on every exit)
      if (agent) (v.required === false ? mayAll : mustAll).add(varCell(v.name));
      else if (code) mustAll.add(varCell(v.name));
      else mayAll.add(varCell(v.name));
    }
    for (const f of outFiles) {
      accounted.add(fileCell(f.path));
      ((agent || code) && f.required !== false ? mustAll : mayAll).add(fileCell(f.path));
    }
    const writeCells = [];
    for (const w of s.write ?? []) {
      const path = lit(w.path);
      if (path === undefined) continue;
      const c = w.shared ? `shared:${path}` : fileCell(path);
      accounted.add(c);
      writeCells.push(c);
      (w.when ? mayAll : mustAll).add(c);
    }
    // a computed write path: the scope analysis gives its pattern
    for (const sw of a.sharedWrites ?? []) {
      const c = `shared:${sw.path}`;
      if (!accounted.has(c)) accounted.add(c), mustAll.add(c);
    }
    if (s.spawn?.into) accounted.add(varCell(s.spawn.into)), mustAll.add(varCell(s.spawn.into));
    // a spawning state's children export shared paths (and their children's), written when the join leaves
    const childShared = new Set();
    const addChild = (proc, seen = new Set()) => {
      if (seen.has(proc) || !libScopes.get(proc)) return;
      seen.add(proc);
      for (const x of libScopes.get(proc).interface.exports.shared)
        childShared.add(`shared:${x.path}`);
      for (const st of libScopes.get(proc).states)
        for (const q of st.spawn?.processes ?? []) addChild(q, seen);
    };
    for (const q of a.spawn?.processes ?? []) addChild(q);
    for (const c of childShared) mustAll.add(c);
    const setOn = {};
    for (const r of s.table ?? []) {
      const keys = new Set(Object.keys(r.set ?? {}).map(varCell));
      for (const k of keys) accounted.add(k);
      setOn[r.event] = setOn[r.event]
        ? {
            must: new Set([...setOn[r.event].must].filter((x) => keys.has(x))),
            may: new Set([...setOn[r.event].may, ...keys]),
          }
        : { must: keys, may: new Set(keys) };
    }
    // what else the scope analysis says it writes: code (a handler, a trigger's assign), a computed file write
    const codeWrites = new Set(a.writes.filter((c) => !accounted.has(c) && !engine.has(c)));
    for (const c of codeWrites) mustAll.add(c);
    const ownWrites = new Set(
      [...mustAll, ...mayAll].filter(
        (c) =>
          !Object.values(setOn).some((o) => o.may.has(c)) ||
          codeWrites.has(c) ||
          writeCells.includes(c),
      ),
    );
    // required declared outputs: must on every event they are checked on
    const required = [
      ...outVars.filter((v) => v.required !== false).map((v) => varCell(v.name)),
      ...outFiles.filter((f) => f.required !== false).map((f) => fileCell(f.path)),
    ];
    // an optional output the event's rule requires (a top-level conjunct `size(outputs.tickets) > 0`,
    // `has(outputs.sourceIssue)`, `"notes.md" in files`): written whenever the event is taken (v1.3, B2/s6)
    const optionalOut = new Set([
      ...outVars.filter((v) => v.required === false).map((v) => v.name),
    ]);
    const optionalFiles = new Set(
      outFiles.filter((f) => f.required === false).map((f) => f.path.replace(/^\/+/, "")),
    );
    const requiredBy = {};
    for (const r of s.table ?? []) {
      const got = new Set();
      for (const part of conjuncts(String(r.when ?? ""))) {
        if (/\|\||!\s*has\(|\?/.test(part)) continue;
        for (const m of part.matchAll(/\boutputs\.([A-Za-z_]\w*)/g))
          if (optionalOut.has(m[1])) got.add(varCell(m[1]));
        for (const m of part.matchAll(/"([^"]+)"\s+in\s+files\b|files\["([^"]+)"\]/g)) {
          const f = (m[1] ?? m[2]).replace(/^\/+/, "");
          if (optionalFiles.has(f)) got.add(fileCell(f));
        }
      }
      requiredBy[r.event] = requiredBy[r.event]
        ? new Set([...requiredBy[r.event]].filter((x) => got.has(x)))
        : got;
    }
    const writesOn = (ev) => {
      if (ENGINE_FAILURES.has(ev) || SEND_BACKS.has(ev) || ev === s.rounds?.onExhausted)
        return { must: new Set(), may: new Set([...mustAll, ...mayAll]) };
      const o = setOn[ev] ?? { must: new Set(), may: new Set() };
      const must = new Set([
        ...mustAll,
        ...o.must,
        ...required,
        ...(agent ? (requiredBy[ev] ?? []) : []),
      ]);
      return { must, may: new Set([...must, ...mayAll, ...o.may]) };
    };
    // guards: the reads that hold when the cell is absent
    const text = [
      ...(s.table ?? []).flatMap((r) => [r.when, ...Object.values(r.set ?? {}), r.reason ?? ""]),
      JSON.stringify(s.asks ?? {}),
      JSON.stringify(s.write ?? []),
      JSON.stringify(s.spawn ?? {}),
    ].join("\n");
    const optional = new Set([
      ...(s.inputs?.variables ?? [])
        .filter((v) => v.required === false)
        .map((v) => varCell(v.name)),
      ...(s.inputs?.files ?? []).filter((f) => f.required === false).map((f) => fileCell(f.path)),
    ]);
    const guarded = (c) => {
      if (optional.has(c)) return true;
      const n = c.replace(/^(var:|file:\/|shared:)/, "");
      const e = n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (c.startsWith("var:"))
        return new RegExp(`has\\(\\s*vars\\.${e}\\b|"${e}"\\s+in\\s+vars`).test(text);
      if (c.startsWith("file:"))
        return new RegExp(`"${e}"\\s+in\\s+files|has\\(\\s*files\\["${e}"\\]`).test(text);
      return new RegExp(`"${e}"\\s+in\\s+shared`).test(text);
    };
    const reads = [
      ...a.reads.filter((c) => !engine.has(c)),
      ...(a.sharedReads ?? []).map((x) => `shared:${x}`),
    ].filter((c) => !ownWrites.has(c));
    facts[key] = {
      s,
      parent: parentOf[key],
      agent,
      code,
      table: !!s.table,
      writesOn,
      reads: [...new Set(reads)],
      guarded,
      required,
      setOn,
      outVars,
      codeWrites,
    };
  }
  const imports = new Set([
    ...Object.keys(manifest.parameters?.properties ?? {}).map(varCell),
    ...scopes.cells.filter((c) => c.imported).map((c) => c.id),
    ...(manifest.imports?.files ?? []).map((f) => fileCell(typeof f === "string" ? f : f.path)),
    ...(manifest.imports?.shared ?? []).map((f) => `shared:${typeof f === "string" ? f : f.path}`),
  ]);
  const withDefaults = (s) => {
    for (const side of [s.cells, s.inputs, s.outputs])
      for (const v of side?.variables ?? [])
        if (v.default !== undefined) imports.add(varCell(v.name));
    for (const c of s.states ?? []) withDefaults(c);
  };
  withDefaults(chart);
  return { facts, imports, engine, byKey };
}

/** Fixpoints over a configuration graph: must (intersection) and may (union) sets of defined cells on entry. */
function fixpoints(g, facts, imports, skipFrom) {
  const must = new Map([[g.init, new Set(imports)]]);
  const may = new Map([[g.init, new Set(imports)]]);
  const q = [g.init];
  const queued = new Set(q);
  while (q.length) {
    const k = q.shift();
    queued.delete(k);
    if (isEnd(k) || (skipFrom && skipFrom(k))) continue;
    const f = facts[leafOf(k)];
    for (const e of g.edges.get(k) ?? []) {
      const w = f ? f.writesOn(e.ev) : { must: new Set(), may: new Set() };
      const outMust = new Set([...must.get(k), ...w.must]);
      const outMay = new Set([...may.get(k), ...w.may]);
      let changed = false;
      const old = must.get(e.to);
      if (!old) {
        must.set(e.to, outMust);
        may.set(e.to, outMay);
        changed = true;
      } else {
        const inter = new Set([...old].filter((x) => outMust.has(x)));
        if (inter.size !== old.size) must.set(e.to, inter), (changed = true);
        const um = may.get(e.to);
        const before = um.size;
        for (const x of outMay) um.add(x);
        if (um.size !== before) changed = true;
      }
      if (changed && !queued.has(e.to)) queued.add(e.to), q.push(e.to);
    }
  }
  return { must, may };
}

/** A shortest route from the start to a node of `leaf` on which no edge writes `cell` (or may: `strict`). */
function routeWithout(g, facts, leaf, cell, strict) {
  const prev = new Map([[g.init, null]]);
  const q = [g.init];
  while (q.length) {
    const k = q.shift();
    if (!isEnd(k) && leafOf(k) === leaf && k !== g.init) return path(prev, k);
    if (!isEnd(k) && leafOf(k) === leaf) return [];
    if (isEnd(k)) continue;
    const f = facts[leafOf(k)];
    for (const e of g.edges.get(k) ?? []) {
      const w = f ? f.writesOn(e.ev) : { must: new Set(), may: new Set() };
      if (has(strict ? w.may : w.must, cell) || prev.has(e.to)) continue;
      prev.set(e.to, { from: k, edge: e });
      q.push(e.to);
    }
  }
  return undefined;
}
const path = (prev, k) => {
  const r = [];
  for (let x = k; prev.get(x); x = prev.get(x).from) r.unshift(prev.get(x).edge);
  return r;
};

/** The values of `event` an agent's transitions leave, entering `leaf` before its first exit: a BFS over (node, value). */
function eventValueRoute(g, facts, leaf, wanted) {
  const valueAfter = (k, e, v) => {
    const f = facts[leafOf(k)];
    if (!f?.agent || !f.outVars.some((o) => o.name === "event")) return v;
    if (ENGINE_FAILURES.has(e.ev) || SEND_BACKS.has(e.ev)) return `?@${leafOf(k)}`;
    const rule = (f.s.table ?? []).find((r) => r.event === e.ev);
    return `${claimOf(rule) ?? "?"}@${leafOf(k)}`;
  };
  const start = `${g.init}|∅`;
  const prev = new Map([[start, null]]);
  const q = [[g.init, "∅"]];
  while (q.length) {
    const [k, v] = q.shift();
    if (isEnd(k)) continue;
    if (leafOf(k) === leaf) {
      if (v.split("@")[0] === wanted)
        return { route: path(prev, `${k}|${v}`), by: v.split("@")[1] };
      continue; // the leaf's own exits are later visits
    }
    for (const e of g.edges.get(k) ?? []) {
      const nv = valueAfter(k, e, v);
      const id = `${e.to}|${nv}`;
      if (prev.has(id)) continue;
      prev.set(id, { from: `${k}|${v}`, edge: e });
      q.push([e.to, nv]);
    }
  }
  return undefined;
}

/** Layer 3 over a loaded library (with witness.mjs's graphs and the engine's analyzeLibrary). */
export function dataflowOf(loaded, scopesByProcess, graphs) {
  const findings = [];
  const add = (severity, kind, where, reason) =>
    findings.push({ layer: "DATA", severity, kind, where, reason });
  const totals = { reads: 0, cells: 0 };
  const schemas = {};
  for (const [name, p] of Object.entries(loaded.lib)) {
    const scopes = scopesByProcess.get(name);
    const gr = graphs[name];
    if (!scopes || !gr) continue;
    const { g } = gr;
    const { facts, imports, byKey } = leafFacts(name, p, scopes, scopesByProcess);
    const { must, may } = fixpoints(g, facts, imports);
    const nodesOf = {};
    for (const k of must.keys()) if (!isEnd(k)) (nodesOf[leafOf(k)] ??= []).push(k);
    // reads before writes
    for (const [key, f] of Object.entries(facts)) {
      const nodes = nodesOf[key] ?? [];
      if (!nodes.length) continue; // unreachable: layer 1 reports it
      for (const c of f.reads) {
        if (imports.has(c) || [...imports].some((i) => sameCell(i, c))) continue;
        totals.reads++;
        const missing = nodes.filter((n) => !has(must.get(n), c));
        if (!missing.length) continue;
        const never = nodes.every((n) => !has(may.get(n), c));
        const g1 = f.guarded(c);
        const w = routeWithout(g, facts, key, c, true) ?? routeWithout(g, facts, key, c, false);
        const where = `${name}/${key} ${c.replace(/^var:/, "")}`;
        const route = `(route: ${witnessText(w)})`;
        if (never && !g1 && !f.code)
          add(
            "error",
            "READ BEFORE WRITE",
            where,
            `no state writes it before this one on any route, and it is no parameter, import or default ${route}`,
          );
        else if (never)
          add(
            "warning",
            "READ BEFORE WRITE",
            where,
            `never written before this state on any route${g1 ? " (the read is guarded)" : " (read by code)"} ${route}`,
          );
        else if (!g1)
          add(
            "warning",
            "READ BEFORE WRITE",
            where,
            `${nodes.some((n) => has(must.get(n), c)) ? "some routes in write it first, this one does not" : "only conditional writes (a required: false output, another event's rule) come before it"}, and the read is unguarded ${route}`,
          );
      }
    }
    // required outputs: written by the state itself on every exit
    for (const [key, f] of Object.entries(facts)) {
      if (!(nodesOf[key] ?? []).length || f.agent || f.code || f.codeWrites.size) continue;
      const parent = f.parent;
      const events = new Set([
        ...(parent?.transitions ?? []).filter((t) => t[0] === key).map((t) => t[1]),
        ...(f.s.table ?? []).map((r) => r.event),
      ]);
      for (const ev of events) {
        if (
          ev === "*" ||
          ENGINE_FAILURES.has(ev) ||
          SEND_BACKS.has(ev) ||
          ev === f.s.rounds?.onExhausted
        )
          continue;
        const own = f.setOn[ev]?.must ?? new Set();
        const wr = new Set([
          ...(f.s.write ?? [])
            .filter((x) => !x.when && lit(x.path))
            .map((x) => fileCell(lit(x.path))),
          ...(f.s.spawn?.into ? [varCell(f.s.spawn.into)] : []),
        ]);
        for (const c of f.required)
          if (c !== "var:event" && !own.has(c) && !wr.has(c))
            add(
              "error",
              "MISSING OUTPUT",
              `${name}/${key} ${c.replace(/^var:/, "")}`,
              `a required output that ${ev} leaves without writing (no rule of ${ev} sets it, no write makes it): the engine fails the visit; set it in ${ev}'s rule or mark it "required": false`,
            );
      }
    }
    // required outputs an earlier state may already have written: the first visit must change them
    for (const [key, f] of Object.entries(facts)) {
      const nodes = nodesOf[key] ?? [];
      if (!nodes.length || !f.required.length) continue;
      const first = fixpoints(g, facts, imports, (k) => leafOf(k) === key);
      for (const c of f.required) {
        if (c === "var:event" && f.agent) {
          const events = new Set(
            (f.parent?.transitions ?? [])
              .filter((t) => t[0] === key && !ENGINE_FAILURES.has(t[1]) && !SEND_BACKS.has(t[1]))
              .map((t) => t[1]),
          );
          for (const ev of events) {
            const claim = claimOf((f.s.table ?? []).find((r) => r.event === ev));
            if (!claim) continue;
            const w = eventValueRoute(g, facts, key, claim);
            if (w)
              add(
                "error",
                "UNCHANGED OUTPUT",
                `${name}/${key} event`,
                `to take ${ev} on its first visit its agent must return event "${claim}", the value ${w.by}'s agent left on the way in, so the engine fails the visit (declared outputs did not change: event); mark the output "required": false (route: ${witnessText(w.route)} → ${key}:${ev})`,
              );
          }
          continue;
        }
        if (
          f.setOn &&
          Object.values(f.setOn).length &&
          Object.values(f.setOn).every((o) => o.must.has(c))
        )
          continue; // every rule assigns it
        const hit = nodes.find((n) => first.may.get(n) && has(first.may.get(n), c));
        if (!hit) continue;
        const writers = Object.entries(facts)
          .filter(
            ([k2, f2]) =>
              k2 !== key &&
              [...(f2.s.table ?? []).map((r) => r.event), "*"].some((ev) =>
                has(f2.writesOn(ev).may, c),
              ),
          )
          .map(([k2]) => k2);
        add(
          "warning",
          "UNCHANGED OUTPUT",
          `${name}/${key} ${c.replace(/^var:/, "")}`,
          `a required output ${writers.join(", ") || "an earlier state"} may already have written on the way in: on its first visit it must change, or the engine fails (declared outputs did not change)`,
        );
      }
    }
    // composites' required outputs, on the routes that leave them
    for (const [k, es] of g.edges) {
      if (isEnd(k)) continue;
      if (!must.has(k)) continue; // a configuration the fixpoint never reached (pruned away): nothing is defined there
      const stack = stackOf(k).split("/");
      for (const e of es) {
        if (ENGINE_FAILURES.has(e.ev) || SEND_BACKS.has(e.ev)) continue;
        const to = isEnd(e.to) ? [] : stackOf(e.to).split("/");
        for (let i = 1; i < stack.length - 1; i++) {
          if (to[i] === stack[i] && to.slice(0, i).join("/") === stack.slice(0, i).join("/"))
            continue;
          const comp = byKey[stack[i]];
          const req = [
            ...(comp?.outputs?.variables ?? [])
              .filter((v) => v.required !== false)
              .map((v) => varCell(v.name)),
            ...(comp?.outputs?.files ?? [])
              .filter((x) => x.required !== false)
              .map((x) => fileCell(x.path)),
          ];
          const f = facts[leafOf(k)];
          const defined = new Set([...must.get(k), ...(f ? f.writesOn(e.ev).must : [])]);
          for (const c of req)
            if (!has(defined, c))
              add(
                "warning",
                "COMPOSITE OUTPUT",
                `${name}/${stack.slice(0, i + 1).join("/")} ${c.replace(/^var:/, "")}`,
                `left by ${leafOf(k)}:${e.ev} on a route that may not write this required output`,
              );
        }
      }
    }
    // schemas of written cells
    for (const [key, f] of Object.entries(facts))
      for (const v of f.outVars) {
        if (v.name === "event" || !v.schema) continue;
        (schemas[`${name}:${v.name}`] ??= []).push({ key, schema: canonSchema(v.schema) });
      }
    totals.cells += scopes.cells.length;
  }
  const seenConf = new Set();
  for (const [cell, ws] of Object.entries(schemas)) {
    const kinds = [...new Set(ws.map((w) => w.schema))];
    if (kinds.length < 2 || seenConf.has(cell)) continue;
    seenConf.add(cell);
    add(
      "warning",
      "SCHEMA CONFLICT",
      cell.replace(":", " "),
      `written with different schemas: ${ws.map((w) => `${w.key} ${w.schema}`).join("; ")}`,
    );
  }
  const dedup = new Map();
  for (const f of findings) dedup.set(`${f.kind}|${f.where}|${f.severity}|${f.reason}`, f);
  return { findings: [...dedup.values()], totals };
}

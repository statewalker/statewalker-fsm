// F1 (fractal): the pure functions of the fractal loop. Contracts, stubs, the coarse skeleton, a part's check against
// its contract, inlining refined sub-parts, flattening composites that hide no data, and contract diffs.
// No I/O: handlers, triggers and the host tools (tools/*.mjs, run by node, which strips the types) all import it.
import { declareSharedCells, exitsOf, contractOf, routeSeams, wouldFailD5, leafAccess } from "./merge.ts";

export type Contract = {
  id: string;
  purpose?: string;
  outcome?: string;
  sourceLines?: any[];
  roles?: string[];
  inputs?: string[];
  outputs?: string[];
  exits?: { event: string; meaning?: string; to?: string }[];
};
export const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
export const norm = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
export const parse = (t: unknown): any => {
  if (t && typeof t === "object" && !("content" in (t as any))) return t;
  const s = t && typeof t === "object" ? String((t as any).content ?? "") : String(t ?? "");
  if (!s.trim()) return undefined;
  try {
    return JSON.parse(s);
  } catch {
    return undefined;
  }
};
export const ENGINE = ["failed", "checkFailed", "timedOut", "childFailed", "revise"];
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const CAMEL = /^[a-z][A-Za-z0-9]*$/;

/** The rough plan as merge.ts reads it (its parts are merge's phases). */
export const asPlan = (rough: any) => ({ ...(rough ?? {}), phases: list(rough?.parts ?? rough?.phases) });
export const partsOf = (rough: any): Contract[] => list(rough?.parts ?? rough?.phases).map((p) => ({ ...p, id: String(p?.id ?? p?.key ?? "") }));
const varsOf = (rough: any): any[] => list(rough?.contracts?.variables ?? rough?.variables);
const paramsOf = (rough: any): any[] => list(rough?.contracts?.parameters ?? rough?.parameters);

/** The contract as a stable string: what a change of it is measured by. */
export function contractKey(c: any): string {
  const s = (v: unknown) => list(v).map(String).sort();
  return JSON.stringify({ i: s(c?.inputs), o: s(c?.outputs), x: list(c?.exits).map((e) => String(e?.event)).sort() });
}
/** Which parts' contracts differ between two plans (added and removed parts too). */
export function changedParts(before: any, after: any): string[] {
  const a = new Map(partsOf(before).map((p) => [p.id, contractKey(p)]));
  const b = new Map(partsOf(after).map((p) => [p.id, contractKey(p)]));
  return [...new Set([...a.keys(), ...b.keys()])].filter((id) => a.get(id) !== b.get(id));
}

/** A part as one coarse leaf: an agent stub with the part's contract (inputs, outputs, one event per exit). */
export function stubOf(c: Contract, variables: any[] = []): any {
  const schemaOf = (n: string) => variables.find((v) => String(v?.name) === n)?.schema;
  const exits = list(c.exits).map((e) => String(e?.event)).filter((e) => e && !ENGINE.includes(e));
  return {
    key: c.id,
    description: norm(c.purpose) || `Do the part ${c.id}.`,
    outcome: norm(c.outcome) || `The part ${c.id} is done.`,
    ...(list(c.roles).length ? { roles: list(c.roles).map(String) } : {}),
    agent: { tier: "small", effort: "low", tools: ["Read", "Write"] },
    ...(list(c.inputs).length ? { inputs: { variables: list(c.inputs).map((n) => ({ name: String(n) })) } } : {}),
    outputs: {
      variables: [
        { name: "event", schema: { type: "string", enum: exits.length ? exits : ["done"] } },
        ...list(c.outputs).map((n) => ({ name: String(n), required: false, ...(schemaOf(String(n)) ? { schema: schemaOf(String(n)) } : {}) })),
      ],
    },
    events: (exits.length ? exits : ["done"]).map((e) => ({ event: e, description: `The stub of ${c.id} claimed ${e}.`, when: `outputs.event == "${e}"` })),
  };
}

const allStates = (s: any, out: any[] = []): any[] => {
  if (!s || typeof s !== "object") return out;
  out.push(s);
  for (const x of list(s.states)) allStates(x, out);
  return out;
};
/** The keys of the placeholders (`{ key, part: true }`) a fragment leaves for its sub-parts. */
export const placeholdersOf = (s: any): string[] => allStates(s).filter((x) => x?.part === true).map((x) => String(x.key));

/** The state with every placeholder replaced: by `by[key]` when given, else by its stub. */
export function replacePlaceholders(s: any, subparts: any, by: Record<string, any> = {}): any {
  const contracts = new Map(partsOf(subparts).map((p) => [p.id, p]));
  const vars = varsOf(subparts);
  const walk = (x: any): any => {
    if (!x || typeof x !== "object") return x;
    if (x.part === true) {
      const k = String(x.key);
      if (by[k]) return by[k];
      return stubOf(contracts.get(k) ?? { id: k }, vars);
    }
    return list(x.states).length ? { ...x, states: list(x.states).map(walk) } : x;
  };
  return walk(s);
}
/** One-line prompts for the stubs (so a harness validates). */
export const stubPrompts = (subparts: any): Record<string, string> =>
  Object.fromEntries(partsOf(subparts).map((p) => [`prompts/${p.id}.md`, `Stub of the sub-part ${p.id}: ${norm(p.purpose)}\n`]));

/**
 * A part's fragment against its contract (code, no agent): a composite keyed by the part, entered, leaving on exactly
 * the contract's exits; reading from outside only its inputs and the parameters; writing every output. Its
 * sub-parts: each placeholder has a contract, routed out on its exits, reading only what the part reads or a sibling
 * writes; none at the depth limit. Lines starting "advisory:" may be contested.
 */
export function partProblems(frag: any, contract: Contract, subparts: any, o: { depth: number; maxDepth: number; params: string[] }): string[] {
  const c = frag?.state;
  if (!c || typeof c !== "object") return ['phase.json has no state: write { "state": <the part as one composite> }'];
  const out: string[] = [];
  if (c.key !== contract.id) out.push(`phase.json's state is keyed ${c.key}, not the part's id ${contract.id}`);
  if (!list(c.states).length) out.push(`${c.key} has no states: the part is a composite of its steps`);
  if (!list(c.transitions).some((t) => t?.[0] === "")) out.push(`${c.key} has no entry ["", "*", "<first>"]`);
  const exits = exitsOf(c);
  const planned = list(contract.exits).map((e) => String(e?.event));
  for (const e of planned) if (!exits.includes(e)) out.push(`the contract's exit ${e} leaves no state of ${c.key}: add [<leaf>, "${e}", ""], or propose the change`);
  for (const e of exits) if (!planned.includes(e) && !ENGINE.includes(e)) out.push(`${c.key} leaves on ${e}, not one of its contract's exits (${planned.join(", ") || "none"}): keep to them, or propose the change in proposal.json`);
  // Expand the placeholders to their stubs: their contracts are what the part's own leaves see of them.
  const whole = replacePlaceholders(c, subparts);
  const params = new Set(o.params);
  const { reads, writes } = contractOf(whole);
  const inputs = list(contract.inputs).map(String);
  for (const v of reads) if (!params.has(v) && !inputs.includes(v)) out.push(`${c.key} reads ${v}, which is not among its contract's inputs (${inputs.join(", ") || "none"}): read only those, or propose the input in proposal.json`);
  for (const v of list(contract.outputs).map(String)) if (!writes.includes(v)) out.push(`${c.key} hands on ${v} (its contract's output), which no state of it writes`);
  // Sub-parts.
  const holes = placeholdersOf(c);
  const subs = partsOf(subparts);
  if (holes.length && o.depth >= o.maxDepth) out.push(`depth ${o.depth} is the limit: detail ${holes.join(", ")} yourself, as leaves (no placeholders, no subparts.json)`);
  for (const h of holes) {
    const sc = subs.find((p) => p.id === h);
    if (!sc) { out.push(`placeholder ${h} has no contract in subparts.json`); continue; }
    if (!PASCAL.test(h)) out.push(`sub-part id ${h} is not PascalCase`);
    if (!norm(sc.purpose) || !norm(sc.outcome)) out.push(`sub-part ${h} needs a purpose and an outcome`);
    if (!list(sc.exits).length) out.push(`sub-part ${h} has no exits`);
    const parent = allStates(c).find((x) => list(x?.states).some((k: any) => String(k?.key) === h));
    const routed = list(parent?.transitions).filter((t) => t?.[0] === h).map((t) => String(t[1]));
    for (const e of list(sc.exits).map((x) => String(x?.event))) if (!routed.includes(e) && !routed.includes("*")) out.push(`sub-part ${h}'s exit ${e} is routed nowhere in ${parent?.key ?? c.key}`);
    for (const e of list(sc.exits).map((x) => String(x?.event))) if (!CAMEL.test(e)) out.push(`sub-part ${h}'s exit ${e} is not camelCase`);
  }
  for (const s of subs) if (!holes.includes(s.id)) out.push(`subparts.json lists ${s.id}, which no placeholder { "key": "${s.id}", "part": true } holds`);
  if (holes.length) {
    // Each sub-part's inputs: the part's inputs, a parameter, or written by a sibling leaf or sub-part.
    const leaves = allStates(whole).filter((x) => !list(x?.states).length);
    for (const s of subs) for (const v of list(s.inputs).map(String)) {
      if (params.has(v) || inputs.includes(v)) continue;
      if (!leaves.some((l) => String(l.key) !== s.id && leafAccess(l).writes.has(v))) out.push(`sub-part ${s.id} reads ${v}, which neither the part's inputs nor any state of it writes`);
    }
  }
  return out;
}

/** The rough plan's own problems (code): ids, purposes, exits routed, each input produced on every route. */
export function roughProblems(rough: any): string[] {
  if (!rough || typeof rough !== "object") return ["rough.json is missing or not JSON"];
  const out: string[] = [];
  if (!PASCAL.test(String(rough.process ?? ""))) out.push(`process "${rough.process ?? ""}" is not a PascalCase name`);
  for (const k of ["description", "outcome"]) if (!norm(rough[k])) out.push(`rough.json has no ${k}`);
  const parts = partsOf(rough);
  if (!parts.length) out.push("parts is empty");
  const ids = new Set<string>();
  const vars = new Set(varsOf(rough).map((v) => String(v?.name)));
  const params = new Set(paramsOf(rough).map((v) => String(v?.name)));
  for (const p of parts) {
    if (!PASCAL.test(p.id)) out.push(`part id "${p.id}" is not PascalCase`);
    if (ids.has(p.id)) out.push(`part ${p.id} is listed twice`);
    ids.add(p.id);
    if (!norm(p.purpose) || !norm(p.outcome)) out.push(`part ${p.id} needs a purpose and an outcome`);
    if (!list(p.exits).length) out.push(`part ${p.id} has no exits`);
    for (const e of list(p.exits)) if (!CAMEL.test(String(e?.event))) out.push(`part ${p.id}'s exit ${e?.event} is not camelCase`);
    for (const n of [...list(p.inputs), ...list(p.outputs)].map(String)) if (!vars.has(n) && !params.has(n)) out.push(`part ${p.id} names ${n}, which contracts.variables and contracts.parameters lack`);
    for (const e of list(p.exits).map((x) => String(x?.event)))
      if (!list(rough.transitions).some((t) => t?.[0] === p.id && (t?.[1] === e || t?.[1] === "*"))) out.push(`part ${p.id}'s exit ${e} has no transition in rough.json's transitions`);
  }
  if (!list(rough.transitions).some((t) => t?.[0] === "")) out.push('transitions has no entry ["", "*", "<first part>"]');
  for (const t of list(rough.transitions)) {
    if (t?.[0] && !ids.has(String(t[0]))) out.push(`transition ${JSON.stringify(t)} leaves ${t[0]}, not a part`);
    if (t?.[2] && !ids.has(String(t[2]))) out.push(`transition ${JSON.stringify(t)} enters ${t[2]}, not a part`);
  }
  // Each output one writer; each input written on every route reaching its reader (merge.ts's route seams).
  const writers = new Map<string, string[]>();
  for (const p of parts) for (const o of list(p.outputs).map(String)) writers.set(o, [...(writers.get(o) ?? []), p.id]);
  for (const v of vars) if (!writers.has(v)) out.push(`advisory: contract variable ${v} is written by no part`);
  const writes = Object.fromEntries(parts.map((p) => [p.id, new Set(list(p.outputs).map(String))]));
  for (const s of routeSeams(asPlan(rough), writes, params)) out.push(`${s.phase} ${s.detail}`);
  return out;
}

/** The coarse library of a rough plan: the root composite, one stub per part, with its manifest and prompts. */
export function skeletonFiles(rough: any): Record<string, string> {
  const name = String(rough?.process ?? "Process");
  const vars = varsOf(rough);
  const parts = partsOf(rough);
  const params: Record<string, any> = {};
  for (const x of paramsOf(rough)) params[String(x.name)] = { ...(x.schema ?? {}), description: x.description ?? String(x.name), ...(x.default !== undefined ? { default: x.default } : {}) };
  const transitions = list(rough?.transitions).map((t) => [...t]);
  for (const p of parts) if (!transitions.some((t) => t[0] === p.id && t[1] === "failed")) transitions.push([p.id, "failed", ""]);
  const root: any = { key: name, description: norm(rough?.description) || "Run the process.", outcome: norm(rough?.outcome) || "The process ended.", ...(list(rough?.roles).length ? { roles: list(rough.roles) } : {}), transitions, states: parts.map((p) => stubOf(p, vars)) };
  declareSharedCells(root, new Set(Object.keys(params)), new Map(vars.map((v) => [String(v?.name), v])));
  const files: Record<string, string> = {
    [`processes/${name}/process.fsm.json`]: `${JSON.stringify(root, null, 2)}\n`,
    [`processes/${name}/process.json`]: `${JSON.stringify({ name, version: 1, description: root.description, parameters: { type: "object", properties: params } }, null, 2)}\n`,
  };
  for (const p of parts) files[`processes/${name}/prompts/${p.id}.md`] = `Stub of the part ${p.id}: ${norm(p.purpose)}\n`;
  return files;
}

/** Replaces each placeholder of a fragment's state by its refined sub-part's composite. */
export function inline(state: any, subStates: Record<string, any>): any {
  const walk = (x: any): any => {
    if (!x || typeof x !== "object") return x;
    if (x.part === true && subStates[String(x.key)]) return subStates[String(x.key)];
    return list(x.states).length ? { ...x, states: list(x.states).map(walk) } : x;
  };
  return walk(state);
}

/**
 * Lifts the states of every composite (below the root) that hides no data (the validator's D5, merge.ts's
 * wouldFailD5) into its parent, bottom-up, rewriting the transitions: an entry into it goes to its first state, an
 * exit from it leaves from each inner state that sent that event out. A composite with a wildcard inner source or
 * entry events other than "*" is kept. Returns the lifted keys; changes `root` in place.
 */
export function flattenD5(root: any, params: Set<string>): string[] {
  const lifted: string[] = [];
  const leavesOf = (s: any, path: string[] = []): any[] => {
    const here = [...path, String(s?.key)];
    return list(s?.states).length ? list(s.states).flatMap((c: any) => leavesOf(c, here)) : [{ path: here, ...leafAccess(s) }];
  };
  const visit = (parent: any) => {
    for (const c of list(parent?.states)) if (list(c?.states).length) visit(c);
    const all = leavesOf(root);
    for (const c of [...list(parent?.states)]) {
      if (!list(c?.states).length) continue;
      const ts = list(c.transitions);
      if (ts.some((t) => t?.[0] === "*")) continue;
      const entries = ts.filter((t) => t?.[0] === "");
      if (entries.length !== 1 || entries[0][1] !== "*") continue;
      const inside = all.filter((l) => l.path.includes(String(c.key)));
      if (!wouldFailD5(inside, all, params).fails) continue;
      const first = String(entries[0][2]);
      const exits = ts.filter((t) => t?.[0] !== "" && t?.[2] === "");
      const inner = ts.filter((t) => t?.[0] !== "" && t?.[2] !== "");
      const pts: any[] = [];
      for (const t of list(parent.transitions)) {
        if (t?.[0] === c.key) {
          const ev = String(t[1]);
          const from = exits.filter((x) => ev === "*" || String(x[1]) === ev);
          for (const x of from) pts.push([x[0], x[1], t[2] === c.key ? first : t[2]]);
          continue;
        }
        pts.push(t?.[2] === c.key ? [t[0], t[1], first] : t);
      }
      // An inner exit the parent routes nowhere bubbles further up: keep it leaving the parent.
      for (const x of exits) if (!pts.some((t) => t[0] === x[0] && t[1] === x[1])) pts.push([x[0], x[1], ""]);
      parent.transitions = [...pts, ...inner];
      const at = list(parent.states).indexOf(c);
      // The lifted states keep what they inherited from the composite: its agent block (tools, tier, effort) under
      // their own (F1i3r/s3: Publish lost its tools).
      const kids = list(c.states).map((k: any) => (c.agent ? { ...k, agent: { ...c.agent, ...(k.agent ?? {}), tools: k.agent?.tools ?? c.agent.tools } } : k));
      for (const k of kids) if (k.agent && !k.agent.tools) delete k.agent.tools;
      parent.states.splice(at, 1, ...kids);
      lifted.push(String(c.key));
    }
  };
  visit(root);
  // Cells declared at a lifted composite are gone with it: declare again where the users now meet.
  declareSharedCells(root, params);
  declareSharedFiles(root);
  return lifted;
}

/** The files one leaf uses: declared inputs and outputs, a write's path, and every files["p"] / "p" in files it names. */
function leafFiles(s: any): Set<string> {
  const out = new Set<string>();
  for (const side of ["inputs", "outputs"]) for (const f of list(s?.[side]?.files)) if (f?.path) out.add(String(f.path));
  for (const w of list(s?.write)) if (w?.path && !w?.shared) out.add(String(w.path));
  const text = JSON.stringify(Object.fromEntries(Object.entries(s ?? {}).filter(([k]) => !["description", "outcome"].includes(k))));
  for (const m of text.matchAll(/files\[\\"([^"\\]+)\\"\]/g)) out.add(m[1]);
  return out;
}
/**
 * Declares in a composite's cells every file two or more of its leaves use and nothing on the way up declares (D1 for
 * files: merge.ts's declareSharedCells covers variables only). Changes `root` in place; returns what it declared.
 */
export function declareSharedFiles(root: any): string[] {
  const users = new Map<string, string[][]>();
  const walk = (s: any, path: string[]) => {
    const here = [...path, String(s?.key)];
    if (list(s?.states).length) for (const c of list(s.states)) walk(c, here);
    else for (const f of leafFiles(s)) users.set(f, [...(users.get(f) ?? []), here]);
  };
  walk(root, []);
  const added: string[] = [];
  const byPath = (path: string[]) => {
    let s = root;
    for (const k of path.slice(1)) s = list(s?.states).find((x: any) => String(x?.key) === k);
    return s;
  };
  const declares = (s: any, p: string) => ["cells", "inputs", "outputs"].some((side) => list(s?.[side]?.files).some((x: any) => String(x?.path) === p));
  for (const [f, ps] of [...users].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (ps.length < 2) continue;
    const parents = ps.map((p) => p.slice(0, -1));
    const scope: string[] = [];
    for (let i = 0; parents.every((p) => p[i] !== undefined && p[i] === parents[0][i]); i++) scope.push(parents[0][i]);
    const chain = scope.map((_, i) => byPath(scope.slice(0, i + 1)));
    const at = chain[chain.length - 1];
    if (!at || !list(at.states).length || chain.some((s) => declares(s, f))) continue;
    at.cells = { ...(at.cells ?? {}), files: [...list(at.cells?.files), { path: f, description: `Shared by ${[...new Set(ps.map((p) => p[p.length - 1]))].join(", ")}.` }] };
    added.push(`${scope.join("/")}: ${f}`);
  }
  return added;
}

/**
 * The final check's findings (out/logs/check/summary.txt: the static output, then "## default check"). errors: the
 * static check's errors, failing generated paths, validator errors, and the strict data-scope errors when they stopped
 * the paths; gaps: ends the generator could not reach (sent back once: the part can seed what the generator needs);
 * advisories: warnings, the default check's failures and lint lines, other "not generated" lines.
 */
export function staticFindings(summary: string): { errors: string[]; gaps: string[]; advisories: string[] } {
  const [stat, dflt = ""] = String(summary ?? "").split(/^## default check$/m);
  const lines = stat.split("\n");
  const blocked = /^paths: not generated \(validate --strict fails/m.test(stat);
  const errors = lines.filter((l) => /^\s*ERROR\s/.test(l) && (blocked || !/\(strict\)/.test(l))).map((l) => l.trim());
  for (const l of lines) if (/^\s+FAIL\s+paths\//.test(l) || /^error\s/.test(l)) errors.push(l.trim());
  const gaps = lines.filter((l) => /^\s+not generated end\s/.test(l)).map((l) => l.trim());
  const advisories = [
    ...lines.filter((l) => (/^\s*(warn|ERROR)\b/.test(l) || /not generated/.test(l)) && !errors.includes(l.trim()) && !gaps.includes(l.trim())).map((l) => l.trim()),
    ...dflt.split("\n").filter((l) => /^(FAIL|NOT ENDED|REFUSED|AMBIGUOUS|LAYERS FAILED)\b|^\s*(ERROR|lint|NEEDED)\b|lacks:/.test(l)).map((l) => `default check: ${l.trim()}`),
  ];
  return { errors: [...new Set(errors)], gaps: [...new Set(gaps)], advisories: [...new Set(advisories)] };
}

/**
 * Tidies a merged process (code, after F1i2/s3): drops prompts that name no agent state (a part renamed a state and its
 * last round's prompt stayed: validator P3, an error) and, on each agent leaf, the declared outputs its own rules `set`
 * (validator A2: the agent could write them). Returns what it removed; changes `files` and `root` in place.
 */
export function tidyProcess(name: string, root: any, files: Record<string, string>): string[] {
  const removed: string[] = [];
  // A prompt is stale only when no state has its key (F1i2/s7: a leaf inherits its agent block from an ancestor, so
  // "has its own agent" is no test of an agent state).
  const keys = new Set(allStates(root).map((s) => String(s?.key)));
  const prompted = (k: string) => `out/processes/${name}/prompts/${k}.md` in files;
  for (const p of Object.keys(files)) {
    const m = new RegExp(`^out/processes/${name}/prompts/([^/]+)\\.md$`).exec(p);
    if (m && !keys.has(m[1])) { delete files[p]; removed.push(`prompt ${m[1]}`); }
  }
  for (const s of allStates(root)) {
    if (list(s?.states).length || !(s?.agent || prompted(String(s?.key))) || !Array.isArray(s.events) || !s.outputs?.variables) continue;
    const set = new Set(s.events.flatMap((r: any) => Object.keys(r?.set ?? {})));
    const keep = list(s.outputs.variables).filter((v: any) => !set.has(String(v?.name)) || String(v?.name) === "event");
    if (keep.length !== s.outputs.variables.length) { removed.push(...list(s.outputs.variables).filter((v: any) => !keep.includes(v)).map((v: any) => `${s.key} output ${v.name}`)); s.outputs.variables = keep; }
  }
  // The root's outputs: an early end leaves them unwritten (F1i2/s7: required root outputs failed every early end).
  for (const side of ["variables", "files"]) for (const o of list(root?.outputs?.[side])) if (o.required !== false) { o.required = false; removed.push(`root output ${o.name ?? o.path} required`); }
  // A form can always be declined: its leaf's outputs are optional (F1i2/s3: a decline failed the run).
  for (const s of allStates(root)) {
    if (!s?.asks || list(s?.states).length) continue;
    for (const side of ["variables", "files"]) for (const o of list(s.outputs?.[side])) if (o.required !== false) { o.required = false; removed.push(`${s.key} output ${o.name ?? o.path} required`); }
  }
  return removed;
}

// smt.ts <process dir> --agree [n]: the translation held against the engine's own tables (see `compare`).
// smt.ts <process dir> <criteria.json>: the cheaper alternative, for comparison. The same steps (ir.ts) as constrained
// Horn clauses for Z3 (its Spacer engine, `z3-solver` from npm, WebAssembly). A criterion is written in CEL over
// the cells at an end: { name, end, when?, holds }, where `seen.<Step>_<event>.<cell>` is the cell as it stood when
// that step last sent that event. Z3 finds the invariant itself, or the criterion fails and a shortest run is printed.
//
// Strings are numbers that can only be compared; what CEL function Z3 is not told of (`trim`, dates) gives any value.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { parseExpression } from "../../../src/definitions/event-tables.ts";
import { type Ast, isNode, type Leaf, load, pathOf, type Step, type Type } from "./ir.ts";

const require = createRequire(process.env.Z3_FROM ?? import.meta.url);
const { init, killThreads } = require("z3-solver");
const dir = process.argv[2];
const p = load(dir);
/** `end`: an end's event, or the step the run stands in. */
type Criterion = { name: string; end: string; when?: string; holds: string };
/** What the children a leaf starts promise, from their contract alone: the shared file each end leaves, not blank. A
 * child is started for each item whose `skip` file is not there; another end leaves that file as it was. */
type Promise_ = { leaf: string; skip: string; confirmed: string };
const agree = process.argv[3] === "--agree";
const spec: { children?: Promise_; criteria: Criterion[] } = agree
  ? { criteria: [] }
  : JSON.parse(readFileSync(process.argv[3], "utf8"));
const { criteria, children } = spec;
const kidsOf = p.leaves.find((l) => l.key === children?.leaf)?.spawn?.items ?? [];
/** The shared files a condition or a promise names, each a cell that holds the trimmed text. */
const files = kidsOf.map((k) => children!.confirmed.replace("{item}", k));

const ids = new Map<string, number>();
const id = (s: string) => ids.get(s) ?? (ids.set(s, ids.size), ids.size - 1);
const sort = (t?: Type) => (t === "Rat" ? "Real" : t === "Bool" ? "Bool" : "Int");
type V = { d: string; v: string; type?: Type };
const and = (xs: string[]) => (xs.length ? `(and ${xs.join(" ")})` : "true");

/** The translation of expressions over one state (`pre`), its unknowns collected in `fresh` with their sorts. */
class Tr {
  fresh = new Map<string, string>();
  memo = new Map<string, V>();
  constructor(
    readonly state: Map<string, V>,
    readonly tag: string,
  ) {}
  any(key: string, type: Type | undefined, d?: string): V {
    let x = this.memo.get(key);
    if (!x) {
      const n = `${this.tag}_${this.memo.size}`;
      x = { d: d ?? `d${n}`, v: `x${n}`, type };
      if (!d) this.fresh.set(x.d, "Bool");
      this.fresh.set(x.v, sort(type));
      this.memo.set(key, x);
    }
    return x;
  }
  text = (n: any): string =>
    JSON.stringify(n, (k, v) =>
      typeof v === "bigint" ? String(v) : isNode(v) ? { op: v.op, args: v.args } : v,
    );
  val(n: Ast, want?: Type): V {
    const path = pathOf(n);
    if (path) {
      const [root, a, b, c] = path;
      const at = this.state.get(path.join("."));
      if (at) return at;
      if (root === "forms" && b === "status")
        return { ...this.any(`${a}.status`, "String", "true"), type: "String" };
      if (root === "forms" && c)
        return this.any(
          `${a}.${c}`,
          p.forms.find((f) => f.id === a)?.fields.find((f) => f.name === c)?.type,
        );
    }
    const as = n.args;
    if (n.op === "call" && as[0] === "trim" && as[1][0].op === "[]") {
      const f = this.state.get(`shared.${as[1][0].args[1].args}`);
      if (f) return f;
    }
    if (n.op === "value") {
      if (typeof as === "string") return { d: "true", v: String(id(as)), type: "String" };
      if (typeof as === "boolean") return { d: "true", v: String(as), type: "Bool" };
      const type = want ?? (typeof as === "bigint" ? "Int" : "Rat");
      return {
        d: "true",
        v: type === "Rat" && Number.isInteger(Number(as)) ? `${as}.0` : String(as),
        type,
      };
    }
    if (n.op === "call" && as[0] === "trim")
      return this.any(this.text(n), "String", this.val(as[1][0]).d);
    if (n.op === "call" && (as[0] === "int" || as[0] === "string")) {
      const x = this.val(as[1][0]);
      if (x.type === (as[0] === "int" ? "Int" : "String")) return x;
    }
    if (n.op === "?:") {
      const [c, a, b] = as.map((x: Ast, i: number) => (i ? this.val(x, want) : x));
      const [t, f] = [this.T(c), this.F(c)];
      return {
        d: `(ite ${t} ${a.d} (and ${f} ${b.d}))`,
        v: `(ite ${t} ${a.v} ${b.v})`,
        type: a.type,
      };
    }
    if (n.op === "+" || n.op === "-" || n.op === "*") {
      const x = this.val(as[0], want);
      const y = this.val(as[1], x.type);
      if (x.type === y.type && (x.type === "Int" || x.type === "Rat"))
        return { d: `(and ${x.d} ${y.d})`, v: `(${n.op} ${x.v} ${y.v})`, type: x.type };
      // lists and texts joined: some value, there when both are
      if (x.type === y.type && n.op === "+")
        return this.any(this.text(n), x.type, `(and ${x.d} ${y.d})`);
    }
    if (n.op === "list") return this.any(this.text(n), "List String", "true");
    return this.any(this.text(n), want ?? "String");
  }
  bool = (n: Ast, side: string) => {
    this.fresh.set(this.any(`${side} ${this.text(n)}`, "Bool", "true").v, "Bool");
    return this.any(`${side} ${this.text(n)}`, "Bool", "true").v;
  };
  T(n: Ast): string {
    const as = n.args;
    if (n.op === "value" && typeof as === "boolean") return String(as);
    if (n.op === "&&") return `(and ${this.T(as[0])} ${this.T(as[1])})`;
    if (n.op === "||") return `(or ${this.T(as[0])} ${this.T(as[1])})`;
    if (n.op === "!_") return this.F(isNode(as) ? as : as[0]);
    if (n.op === "call" && as[0] === "has") return this.val(as[1][0]).d;
    if (
      n.op === "in" &&
      pathOf(as[1])?.[0] === "shared" &&
      as[0].op === "value" &&
      this.state.has(`shared.${as[0].args}`)
    )
      return this.state.get(`shared.${as[0].args}`)!.d;
    if (n.op === "rcall" && pathOf(as[1])?.[0] === "children" && kidsOf.length) {
      const [c, body] = as[2] as Ast[];
      const each = kidsOf.map((k) => {
        for (const x of ["status", "end"])
          this.state.set(`${c.args}.${x}`, this.state.get(`kid.${k}.${x}`)!);
        const t = this.T(body);
        const on = this.state.get(`kid.${k}.status`)!.d;
        return as[0] === "all" ? `(=> ${on} ${t})` : `(and ${on} ${t})`;
      });
      return `(${as[0] === "all" ? "and" : "or"} ${each.join(" ")})`;
    }
    if (n.op === "in" && as[1].op === "list")
      return this.T(
        as[1].args
          .map((x: Ast) => ({ op: "==", args: [as[0], x] }))
          .reduce((a: Ast, b: Ast) => ({ op: "||", args: [a, b] })),
      );
    if (["==", "!=", ">", ">=", "<", "<="].includes(n.op)) {
      const x = this.val(as[0], as[0].op === "value" ? this.val(as[1]).type : undefined);
      const y = this.val(as[1], x.type);
      if (x.type === y.type) {
        const c =
          n.op === "=="
            ? `(= ${x.v} ${y.v})`
            : n.op === "!="
              ? `(not (= ${x.v} ${y.v}))`
              : `(${n.op} ${x.v} ${y.v})`;
        return `(and ${x.d} ${y.d} ${c})`;
      }
    }
    return this.bool(n, "T");
  }
  F(n: Ast): string {
    const as = n.args;
    const not: Record<string, string> = {
      "==": "!=",
      "!=": "==",
      ">": "<=",
      "<=": ">",
      "<": ">=",
      ">=": "<",
    };
    if (n.op === "value" && typeof as === "boolean") return String(!as);
    if (n.op === "&&") return `(or ${this.F(as[0])} ${this.F(as[1])})`;
    if (n.op === "||") return `(and ${this.F(as[0])} ${this.F(as[1])})`;
    if (n.op === "!_") return this.T(isNode(as) ? as : as[0]);
    if ((n.op === "call" && as[0] === "has") || n.op === "in") return `(not ${this.T(n)})`;
    if (not[n.op]) return this.T({ op: not[n.op], args: as });
    return this.bool(n, "F");
  }
}

const parse = (s: string) => parseExpression(s) as unknown as Ast;
/** The slots of a state: the parameters, the cells, and the snapshots the criterion speaks of. */
function slotsOf(c: Criterion) {
  const seen = [...`${c.when ?? ""} ${c.holds}`.matchAll(/seen\.(\w+)/g)].map((m) => m[1]);
  const out: { key: string; type: Type }[] = p.params.map((x) => ({
    key: `params.${x.name}`,
    type: x.type,
  }));
  for (const x of p.cells) out.push({ key: `vars.${x.name}`, type: x.type });
  for (const f of files) out.push({ key: `shared.${f}`, type: "String" });
  for (const g of new Set(seen))
    for (const x of p.cells) out.push({ key: `seen.${g}.${x.name}`, type: x.type });
  return { slots: out, seen: [...new Set(seen)] };
}
const stateAt = (slots: { key: string; type: Type }[], tag: string) =>
  new Map(
    slots.map(
      ({ key, type }, i) =>
        [
          key,
          { d: key.startsWith("params.") ? "true" : `d_${tag}_${i}`, v: `v_${tag}_${i}`, type },
        ] as [string, V],
    ),
  );
const declsOf = (s: Map<string, V>) =>
  [...s.values()].flatMap((x) => [...(x.d === "true" ? [] : [[x.d, "Bool"]]), [x.v, sort(x.type)]]);
const argsOf = (s: Map<string, V>) =>
  [...s.values()].flatMap((x) => (x.d === "true" ? [x.v] : [x.d, x.v])).join(" ");

/** One step from `pre`: its condition, the state after it, and its unknowns. */
function stepOf(s: Step, pre: Map<string, V>, seen: string[], tag: string) {
  const leaf = p.leaves.find((l) => l.key === s.from) as Leaf;
  const post = new Map(pre);
  const conds: string[] = [];
  const now = new Map(pre);
  const kidFresh: [string, string][] = [];
  if (children && leaf.key === children.leaf) {
    // the children worked: what they left is what their contract says
    kidsOf.forEach((k, i) => {
      const n = `${tag}_kid${i}`;
      kidFresh.push([`st${n}`, "Int"], [`en${n}`, "Int"], [`d${n}`, "Bool"], [`x${n}`, "Int"]);
      const before = pre.get(`shared.${children.skip.replace("{item}", k)}`)!;
      const old = pre.get(`shared.${files[i]}`)!;
      const on = `(not ${before.d})`;
      now.set(`kid.${k}.status`, { d: on, v: `st${n}`, type: "String" });
      now.set(`kid.${k}.end`, { d: on, v: `en${n}`, type: "String" });
      const same = `(and (= d${n} ${old.d}) (= x${n} ${old.v}))`;
      const held = `(and d${n} (not (= x${n} ${id("")})))`;
      const done = `(and ${on} (= st${n} ${id("done")}))`;
      conds.push(
        `(=> (not ${on}) ${same})`,
        `(=> (and ${done} (= en${n} ${id("confirmed")})) ${held})`,
      );
      conds.push(
        `(=> (and ${done} (not (= en${n} ${id("confirmed")}))) ${same})`,
        `(or ${same} ${held})`,
      );
      const file = { d: `d${n}`, v: `x${n}`, type: "String" as Type };
      now.set(`shared.${files[i]}`, file);
      post.set(`shared.${files[i]}`, file);
    });
  }
  const tr = new Tr(now, tag);
  for (const [n, sort] of kidFresh) tr.fresh.set(n, sort);
  if (s.rule !== undefined) {
    const fires = leaf.rules.slice(0, s.rule + 1).map((r) => {
      const sets = r.set.map(
        ([k, e]) => [k, tr.val(e, p.cells.find((c) => c.name === k)?.type)] as const,
      );
      return { sets, c: and([tr.T(r.when), ...sets.map(([, x]) => x.d)]) };
    });
    const mine = fires.pop()!;
    conds.push(mine.c, ...fires.map((f) => `(not ${f.c})`));
    for (const [k, x] of mine.sets) post.set(`vars.${k}`, x);
  }
  // what the forms' schemas promise
  for (const f of p.forms)
    for (const x of f.fields) {
      const at = tr.memo.get(`${f.id}.${x.name}`);
      const st = tr.memo.get(`${f.id}.status`);
      if (!at) continue;
      if (x.required && st) conds.push(`(=> (= ${st.v} ${id("answered")}) ${at.d})`);
      if (x.min !== undefined)
        conds.push(
          `(=> ${at.d} (>= ${at.v} ${x.type === "Rat" ? Number(x.min).toFixed(4) : x.min}))`,
        );
    }
  for (const g of seen)
    if (g === `${s.from}_${s.event}` || g === s.from)
      for (const x of p.cells) post.set(`seen.${g}.${x.name}`, post.get(`vars.${x.name}`)!);
  return { cond: and(conds), post, tr };
}
const goal = (c: Criterion) => (p.ends.includes(`end_${c.end}`) ? `end_${c.end}` : c.end);
const startOf = (slots: { key: string }[], pre: Map<string, V>) =>
  and(slots.filter((x) => !x.key.startsWith("params.")).map((x) => `(not ${pre.get(x.key)!.d})`));
function badOf(c: Criterion, s: Map<string, V>, tag: string) {
  const tr = new Tr(s, tag);
  return {
    cond: and([...(c.when ? [tr.T(parse(c.when))] : []), `(not ${tr.T(parse(c.holds))})`]),
    tr,
  };
}

const { Z3, em } = await init();
/** `sat` or `unsat`, with the model; anything else stops the program. The text is parsed by a synchronous call:
 * `eval_smtlib2_string`, the obvious one, hands its text to another thread, which now and then reads another text. */
const run = async (text: string, logic = "ALL"): Promise<{ sat: boolean; model: string }> => {
  const ctx = Z3.mk_context(Z3.mk_config());
  const solver = Z3.mk_solver_for_logic(ctx, Z3.mk_string_symbol(ctx, logic));
  Z3.solver_inc_ref(ctx, solver);
  Z3.solver_from_string(ctx, solver, text);
  if (Z3.get_error_code(ctx) !== 0)
    throw new Error(`Z3: ${Z3.get_error_msg(ctx, Z3.get_error_code(ctx))}`);
  const asserted = Z3.ast_vector_size(ctx, Z3.solver_get_assertions(ctx, solver));
  if (!asserted) throw new Error("Z3 read no assertion");
  const got = await Z3.solver_check(ctx, solver);
  if (got === 0) throw new Error(`Z3 cannot tell: ${Z3.solver_get_reason_unknown(ctx, solver)}`);
  const sat = got === 1;
  const model =
    sat && logic === "ALL" ? Z3.model_to_string(ctx, Z3.solver_get_model(ctx, solver)) : "";
  Z3.solver_dec_ref(ctx, solver);
  Z3.del_context(ctx);
  return { sat, model };
};

/** Whether a run can end so that the criterion fails: Horn clauses, any number of steps. */
function clauses(c: Criterion) {
  const { slots, seen } = slotsOf(c);
  const pre = stateAt(slots, "a");
  const sorts = declsOf(pre)
    .map((x) => x[1])
    .join(" ");
  const locs = new Set([p.start, ...p.steps.flatMap((s) => [s.from, s.to])]);
  const all = (vars: string[][], body: string) =>
    `(assert (forall (${vars.map(([n, t]) => `(${n} ${t})`).join(" ")}) ${body}))`;
  const out = [...[...locs].map((l) => `(declare-fun ${l} (${sorts}) Bool)`)];
  out.push(all(declsOf(pre), `(=> ${startOf(slots, pre)} (${p.start} ${argsOf(pre)}))`));
  p.steps.forEach((s, i) => {
    const { cond, post, tr } = stepOf(s, pre, seen, `s${i}`);
    // a slot a step sets is `true` and the new value; the others go on
    const flat = [...pre]
      .flatMap(([k, x]) => (x.d === "true" ? [post.get(k)!.v] : [post.get(k)!.d, post.get(k)!.v]))
      .join(" ");
    out.push(
      all(
        [...declsOf(pre), ...tr.fresh],
        `(=> (and (${s.from} ${argsOf(pre)}) ${cond}) (${s.to} ${flat}))`,
      ),
    );
  });
  const bad = badOf(c, pre, "q");
  out.push(
    all(
      [...declsOf(pre), ...bad.tr.fresh],
      `(=> (and (${goal(c)} ${argsOf(pre)}) ${bad.cond}) false)`,
    ),
  );
  return out.join("\n");
}

/** The shortest run that breaks the criterion, up to `depth` steps: the parameters at their defaults, if it can. */
async function example(c: Criterion, depth = 9): Promise<string> {
  const { slots, seen } = slotsOf(c);
  const pre = stateAt(slots, "a");
  const near = new Map([[goal(c), 0]]);
  for (let k = 1; k <= depth; k++)
    for (const s of p.steps) if (near.get(s.to) === k - 1 && !near.has(s.from)) near.set(s.from, k);
  const usual = p.params
    .filter((x) => typeof x.default === "number")
    .map(
      (x) =>
        `(= ${pre.get(`params.${x.name}`)!.v} ${x.type === "Rat" ? Number(x.default).toFixed(4) : x.default})`,
    );
  type Path = {
    at: string;
    state: Map<string, V>;
    steps: Step[];
    conds: string[];
    decls: string[][];
    shown: [number, string, string][];
  };
  let front: Path[] = [
    {
      at: p.start,
      state: pre,
      steps: [],
      conds: [startOf(slots, pre), ...usual],
      decls: declsOf(pre),
      shown: [],
    },
  ];
  for (let k = 0; k < depth; k++) {
    const next: Path[] = [];
    for (const path of front)
      for (const s of p.steps) {
        if (s.from !== path.at || s.from === s.to || (near.get(s.to) ?? depth + 1) > depth - k - 1)
          continue;
        const { cond, post, tr } = stepOf(s, path.state, seen, `k${k}`);
        const set =
          s.rule === undefined ? [] : p.leaves.find((l) => l.key === s.from)!.rules[s.rule].set;
        const shown = set.flatMap(([n]): [number, string, string][] => {
          const x = post.get(`vars.${n}`)!;
          return x.type === "Rat" ? [[k, n, x.v]] : [];
        });
        const at: Path = {
          at: s.to,
          state: post,
          steps: [...path.steps, s],
          conds: [...path.conds, cond],
          decls: [...path.decls, ...tr.fresh],
          shown: [...path.shown, ...shown],
        };
        next.push(at);
        if (s.to !== goal(c)) continue;
        const bad = badOf(c, post, "q");
        const text = [...at.decls, ...bad.tr.fresh]
          .map(([n, t]) => `(declare-const ${n} ${t})`)
          .join("\n");
        // a value is told by a constant equal to it
        const equal = at.shown.map(
          (x, m) => `(declare-const show${m} Real)\n(assert (= show${m} ${x[2]}))`,
        );
        const got = await run(
          `${text}\n${equal.join("\n")}\n(assert ${and([...at.conds, bad.cond])})`,
        );
        if (!got.sat) continue;
        const values = at.shown.map((_, m) => {
          const said = new RegExp(`show${m} -> (.*)`).exec(got.model)?.[1] ?? "?";
          const part = /^\(\/ (\S+) (\S+)\)$/.exec(said);
          return part ? Number(part[1]) / Number(part[2]) : Number(said);
        });
        return at.steps
          .map((x, i) => {
            const data = at.shown.flatMap(([j, n], m) => (j === i ? [`${n} = ${values[m]}`] : []));
            return `${x.from}.${x.event}${data.length ? ` (${data.join(", ")})` : ""}`;
          })
          .join(" -> ");
      }
    front = next.slice(0, 20000);
  }
  return `no example within ${depth} steps`;
}

/** Random data in every leaf: the event the engine's `evaluateTable` sends, with the values it sets, must be a step the
 * translation allows; and, where nothing in the leaf is left open, no other event may be. */
async function compare(n: number) {
  const { normalizeChart } = await import("../../../src/definitions/chart.ts");
  const { chartVariableSchemas, compileTable, evaluateTable } = await import(
    "../../../src/definitions/event-tables.ts"
  );
  const manifest = JSON.parse(readFileSync(join(dir, "process.json"), "utf8"));
  const { chart } = normalizeChart(
    JSON.parse(readFileSync(join(dir, "process.fsm.json"), "utf8")),
  ) as any;
  const states = new Map<string, any>();
  const walk = (s: any) => {
    states.set(s.key, s);
    (s.states ?? []).forEach(walk);
  };
  walk(chart);
  let seed = 7;
  const pick = <X>(xs: X[]): X => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return xs[seed % xs.length];
  };
  const words = [
    "",
    " ",
    "a",
    " a ",
    "approve",
    "reject",
    "ask",
    "Mac",
    "Linux",
    "2030-01-31",
    "it",
    "payroll",
    "confirmed",
  ];
  const some = (type: Type, among?: string[]) =>
    type === "String"
      ? pick(among ?? words)
      : type === "Bool"
        ? pick([true, false])
        : type === "List String"
          ? pick([[], ["it"]])
          : type === "Int"
            ? pick([0, 1, 2, 3, 5])
            : pick([0.01, 999.99, 1000, 1000.5, 1001]);
  const lit = (x: unknown, type: Type) =>
    type === "String" ? String(id(x as string)) : type === "Rat" ? Number(x).toFixed(4) : String(x);
  let same = 0,
    fired = 0,
    unique = 0;
  const wrong: string[] = [];
  for (const leaf of p.leaves) {
    if (!leaf.rules.length || leaf.spawn) continue;
    const { table } = compileTable({
      state: states.get(leaf.key),
      agent: false,
      parameters: manifest.parameters,
      variables: chartVariableSchemas(chart),
      constants: chart.constants,
    });
    for (let k = 0; k < n; k++) {
      const params: any = Object.fromEntries(p.params.map((x) => [x.name, some(x.type)]));
      const vars: any = { ...params };
      for (const c of p.cells) if (pick([true, true, false])) vars[c.name] = some(c.type);
      const forms: any = {};
      const mine = p.forms.filter((f) => states.get(leaf.key).asks?.[f.id]);
      for (const f of mine) {
        const status = pick(["answered", "answered", "answered", "declined", "open"]);
        const value: any = {};
        if (status === "answered")
          for (const x of f.fields)
            if (x.required || pick([true, false]))
              value[x.name] = some(
                x.type,
                x.enum ?? (x.minLength ? words.filter(Boolean) : undefined),
              );
        for (const x of f.fields)
          if (x.min !== undefined && value[x.name] < x.min) value[x.name] = x.min;
        forms[f.id] = { status, value, reason: "" };
      }
      const got = evaluateTable(table!, {
        vars,
        params,
        forms,
        files: {},
        children: [],
        shared: {},
        state: { visit: 1, enteredAt: 0, key: leaf.key, reason: "" },
      } as any).proposal;
      const slots = slotsOf({ name: "", end: "", holds: "true" }).slots;
      const pre = new Map(
        slots.map(({ key, type }) => {
          const [root, name] = key.split(".");
          const x = (root === "params" ? params : vars)[name];
          return [
            key,
            {
              d: String(x !== undefined),
              v:
                x === undefined
                  ? type === "Rat"
                    ? "0.0"
                    : type === "Bool"
                      ? "false"
                      : "0"
                  : lit(x, type),
              type,
            },
          ] as [string, V];
        }),
      );
      const allowed = async (s: Step, assign?: any) => {
        const { cond, post, tr } = stepOf(s, pre, [], "s");
        const eq: string[] = [];
        for (const f of mine) {
          const st = tr.memo.get(`${f.id}.status`);
          if (st) eq.push(`(= ${st.v} ${id(forms[f.id].status)})`);
          for (const x of f.fields) {
            const at = tr.memo.get(`${f.id}.${x.name}`);
            const v = forms[f.id].value[x.name];
            if (at)
              eq.push(
                v === undefined ? `(not ${at.d})` : `(and ${at.d} (= ${at.v} ${lit(v, x.type)}))`,
              );
          }
        }
        // the engine's own `trim`, so the comparison is exact
        for (const [key, x] of tr.memo) {
          const m = /^\{"op":"call","args":\["trim",\[(.*)\]\]\}$/.exec(key);
          const from = m && tr.val(JSON.parse(m[1]));
          if (from)
            for (const w of words)
              eq.push(`(=> (= ${from.v} ${id(w)}) (= ${x.v} ${id(w.trim())}))`);
        }
        if (assign)
          for (const [c, v] of Object.entries(assign)) {
            const x = post.get(`vars.${c}`);
            if (x)
              eq.push(
                `(and ${x.d} (= ${x.v} ${x.type === "List String" ? x.v : lit(v, x.type!)}))`,
              );
          }
        const text = `${[...tr.fresh].map(([a, b]) => `(declare-const ${a} ${b})`).join("\n")}\n(assert ${and([cond, ...eq])})`;
        return {
          yes: (await run(text)).sat,
          open: [...tr.memo.keys()].some(
            (x) => /^[TF] |^\{/.test(x) && !/^\{"op":"call","args":\["trim"/.test(x),
          ),
        };
      };
      same++;
      const outs = p.steps.filter((s) => s.from === leaf.key && s.rule !== undefined);
      const taken = got && outs.filter((s) => s.event === got.event);
      if (taken?.length) {
        fired++;
        let yes = false;
        for (const s of taken) yes ||= (await allowed(s, got!.assign)).yes;
        if (!yes)
          wrong.push(
            `${leaf.key} sends ${got!.event}: the translation refuses it; ${JSON.stringify({ vars, forms })}`,
          );
      }
      for (const s of outs)
        if (s.event !== got?.event) {
          const x = await allowed(s);
          if (x.open) continue;
          unique++;
          if (x.yes)
            wrong.push(
              `${leaf.key} sends ${got?.event}: the translation also allows ${s.event}; ${JSON.stringify({ vars, forms })}`,
            );
        }
    }
  }
  console.log(
    `${p.name}: ${same} random cases in ${p.leaves.length} leaves, ${fired} events sent and allowed, ${unique} other events checked as refused, ${wrong.length} disagreements`,
  );
  for (const w of wrong.slice(0, 5)) console.log(`  ${w}`);
  return wrong.length;
}

let failed = agree ? await compare(Number(process.argv[4] ?? 40)) : 0;
for (const c of criteria) {
  const t = performance.now();
  const { sat } = await run(clauses(c), "HORN");
  const ms = Math.round(performance.now() - t);
  if (sat) console.log(`holds   ${c.name} (${ms} ms)`);
  else {
    failed++;
    console.log(`BROKEN  ${c.name} (${ms} ms)\n        ${await example(c)}`);
  }
}
await killThreads(em);
process.exit(failed ? 1 : 0);

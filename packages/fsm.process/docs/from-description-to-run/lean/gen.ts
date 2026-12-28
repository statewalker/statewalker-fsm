// gen.ts <process dir> [namespace]: the compiled chart as Lean 4, on stdout. One constructor of `Step` per way out of a leaf,
// so a proof by cases on a step goes through the chart rule by rule.
//
// CEL is three-valued: an expression that fails (a cell not set) is neither true nor false, and a rule whose `when` or
// `set` fails does not fire. So a value is an `Option`, and a condition is translated twice: when it is surely true
// (`T`) and when it is surely false (`F`). What has no translation (dates, regular expressions) becomes an
// `opaque` function of the state and the answer: a proof can assume nothing of it, so it holds whatever it gives.
import { type Ast, isNode, load, type Process, pathOf, type Type } from "./ir.ts";

const q = (s: unknown) => JSON.stringify(s);
const p: Process = load(process.argv[2]);
const ns = process.argv[3] ?? p.name;
const opaques: string[] = [];
const sig = "Params → Vars → In → Shared";
const args = "p v i sh";
const cellType = new Map(p.cells.map((c) => [c.name, c.type]));
const paramType = new Map(p.params.map((c) => [c.name, c.type]));
const formType = new Map(
  p.forms.flatMap((f) => f.fields.map((x) => [`${f.id}_${x.name}`, x.type] as const)),
);
const known = new Map<string, string>();
/** The unknown an expression stands for: the same one wherever the same text is read. */
const unknown = (n: Ast, type: string) => {
  const key = `${type} ${JSON.stringify(n, (_, v) => (typeof v === "bigint" ? `${v}n` : isNode(v) ? { op: v.op, args: v.args } : v))}`;
  const got = known.get(key);
  if (got) return got;
  const name = `u${opaques.length}`;
  opaques.push(`opaque ${name} : ${sig} → ${type}`);
  known.set(key, `${name} ${args}`);
  return `${name} ${args}`;
};

type Val = { t: string; type?: Type };
/** An expression's value, an `Option`: `none` where CEL fails. */
function val(n: Ast, want?: Type): Val {
  const path = pathOf(n);
  if (path) {
    const [root, a, b, c] = path;
    if (root === "vars" && cellType.has(a)) return { t: `v.${a}`, type: cellType.get(a) };
    if (root === "vars" && paramType.has(a)) return { t: `(some p.${a})`, type: paramType.get(a) };
    if (root === "params") return { t: `(some p.${a})`, type: paramType.get(a) };
    if (root === "forms" && b === "status") return { t: `(some i.${a}_status)`, type: "String" };
    if (root === "forms" && b === "value" && c)
      return { t: `i.${a}_${c}`, type: formType.get(`${a}_${c}`) };
    if (path.length === 2 && (a === "status" || a === "end"))
      return { t: `(some ${root}.${a === "end" ? "ended" : a})`, type: "String" };
  }
  const as = n.args;
  if (n.op === "value") {
    if (typeof as === "string") return { t: `(some ${q(as)})`, type: "String" };
    if (typeof as === "boolean") return { t: `(some ${as})`, type: "Bool" };
    return { t: `(some ${as})`, type: want ?? (typeof as === "bigint" ? "Int" : "Rat") };
  }
  if (n.op === "list" && as.every((x: Ast) => x.op === "value" && typeof x.args === "string"))
    return { t: `(some [${as.map((x: Ast) => q(x.args)).join(", ")}])`, type: "List String" };
  if (n.op === "[]" && pathOf(as[0])?.[0] === "shared" && as[1].op === "value")
    return { t: `(sh ${q(as[1].args)})`, type: "String" };
  if (n.op === "call") {
    const [name, list] = as as [string, Ast[]];
    if (name === "trim") return { t: `(${val(list[0]).t}.map trim)`, type: "String" };
    if (name === "string" || name === "int") {
      const x = val(list[0]);
      if (x.type === (name === "int" ? "Int" : "String")) return x;
    }
  }
  if (n.op === "?:") {
    const [c, a, b] = as as Ast[];
    const x = val(a, want);
    const y = val(b, want ?? x.type);
    const otherwise = F(c) === `¬${T(c)}` ? y.t : `if ${F(c)} then ${y.t} else none`;
    return {
      t: `(open Classical in if ${T(c)} then ${x.t} else ${otherwise})`,
      type: x.type ?? y.type,
    };
  }
  if (n.op === "+") {
    const x = val(as[0], want);
    const y = val(as[1], x.type);
    if (x.type && x.type === y.type)
      return {
        t: `(${x.type === "Rat" || x.type === "Int" ? "add" : "cat"} ${x.t} ${y.t})`,
        type: x.type,
      };
  }
  const type = want ?? "String";
  return { t: `(${unknown(n, `Option (${type})`)})`, type };
}

const not = { "==": "!=", "!=": "==", ">": "<=", "<=": ">", "<": ">=", ">=": "<" } as Record<
  string,
  string
>;
/** When a condition is surely true. */
function T(n: Ast): string {
  const as = n.args;
  if (n.op === "value" && typeof as === "boolean") return as ? "True" : "False";
  if (n.op === "&&") return `(${T(as[0])} ∧ ${T(as[1])})`;
  if (n.op === "||") return `(${T(as[0])} ∨ ${T(as[1])})`;
  if (n.op === "!_") return F(isNode(as) ? as : as[0]);
  if (n.op === "call" && as[0] === "has") return `(${val(as[1][0]).t} ≠ none)`;
  if (n.op === "in" && pathOf(as[1])?.[0] === "shared" && as[0].op === "value")
    return `(sh ${q(as[0].args)} ≠ none)`;
  if (n.op === "in" && as[1].op === "list")
    return `(${as[1].args.map((x: Ast) => `${val(as[0]).t} = ${val(x).t}`).join(" ∨ ") || "False"})`;
  if (n.op === "rcall" && pathOf(as[1])?.[0] === "children") {
    const [c, body] = as[2] as Ast[];
    if (as[0] === "all") return `(∀ ${c.args} ∈ kids, ${T(body)})`;
    if (as[0] === "exists") return `(∃ ${c.args} ∈ kids, ${T(body)})`;
  }
  if (n.op in not) {
    const x = val(as[0], as[0].op === "value" ? val(as[1]).type : undefined);
    const y = val(as[1], x.type);
    if (x.type !== y.type) return `(${unknown(n, "Prop")})`;
    const lit = [as[0], as[1]].some((z) => z.op === "value");
    if (n.op === "==") return lit ? `(${x.t} = ${y.t})` : `(same ${x.t} ${y.t})`;
    if (n.op === "!=") return `(differ ${x.t} ${y.t})`;
    if (n.op === ">" || n.op === ">=") return `(${n.op === ">" ? "lt" : "le"} ${y.t} ${x.t})`;
    return `(${n.op === "<" ? "lt" : "le"} ${x.t} ${y.t})`;
  }
  return `(${unknown(n, "Prop")})`;
}
/** When a condition is surely false. */
function F(n: Ast): string {
  const as = n.args;
  if (n.op === "value" && typeof as === "boolean") return as ? "False" : "True";
  if (n.op === "&&") return `(${F(as[0])} ∨ ${F(as[1])})`;
  if (n.op === "||") return `(${F(as[0])} ∧ ${F(as[1])})`;
  if (n.op === "!_") return T(isNode(as) ? as : as[0]);
  if (n.op === "in" || (n.op === "call" && as[0] === "has")) return `¬${T(n)}`;
  if (n.op in not) return T({ op: not[n.op], args: as });
  return `(${unknown(n, "Prop")})`;
}

const used = (s: string, name: string) => new RegExp(`\\b${name}\\b`).test(s);
const names = new Set<string>();
const ghosts = p.proofs.map((b) => ({
  field: b.replace(".", "_"),
  step: b.split(".")[0],
  event: b.split(".")[1],
}));
const leafOf = new Map(p.leaves.map((l) => [l.key, l]));
const rows = p.steps.map((s) => {
  const leaf = leafOf.get(s.from)!;
  let name = `${s.from}_${s.event}`;
  while (names.has(name)) name += "'";
  names.add(name);
  const hyps: string[] = [];
  let vars = "v";
  if (s.rule !== undefined) {
    const fires = leaf.rules.slice(0, s.rule + 1).map((r) => {
      const sets = r.set.map(([k, e]) => [k, val(e, cellType.get(k)).t] as const);
      const fail = sets.map(([, t]) => t).filter((t) => !/^\((some|\(?open)/.test(t));
      return {
        when: T(r.when),
        sets,
        all: [T(r.when), ...fail.map((t) => `${t} ≠ none`)].join(" ∧ "),
      };
    });
    const mine = fires.pop()!;
    hyps.push(`(${mine.all})`, ...fires.filter((f) => f.all !== "True").map((f) => `¬(${f.all})`));
    if (mine.sets.length)
      vars = `{ v with ${mine.sets.map(([k, t]) => `${k} := ${t}`).join(", ")} }`;
  }
  let shared = "sh";
  if (leaf.spawn) {
    hyps.unshift(`Children p v sh0 kids sh`);
  } else
    for (const w of leaf.writes) shared = `(put ${shared} ${val(w.path).t} ${val(w.content).t})`;
  const g = ghosts
    .filter((x) => x.step === s.from && (!x.event || x.event === s.event))
    .map((x) => `${x.field} := some ${vars === "v" ? "v" : vars}`);
  const ghost = g.length ? `{ g with ${g.join(", ")} }` : "g";
  if (hyps.some((h) => used(h, "i")) || used(vars, "i")) hyps.unshift("i.Ok");
  const binders = [
    "v : Vars",
    "g : Seen",
    "sh : Shared",
    ...(hyps.includes("i.Ok") ? ["i : In"] : []),
    ...(leaf.spawn ? ["sh0 : Shared", "kids : List Kid"] : []),
  ];
  return `  | ${name} ${binders.map((b) => `(${b})`).join(" ")} :
      ${hyps
        .filter((h) => h !== "(True)")
        .map((h) => `${h} → `)
        .join("\n      ")}
      Step p ⟨.${s.from}, v, g, ${leaf.spawn ? "sh0" : "sh"}⟩ ⟨.${s.to}, ${vars}, ${ghost}, ${shared}⟩`;
});
const spawns = p.leaves.some((l) => l.spawn);
const ok = p.forms.flatMap((f) =>
  f.fields.flatMap((x) => {
    const at = `i.${f.id}_${x.name}`;
    const out: string[] = [];
    if (x.required) out.push(`(i.${f.id}_status = "answered" → ${at} ≠ none)`);
    if (x.min !== undefined) out.push(`(∀ x, ${at} = some x → ${x.min} ≤ x)`);
    if (x.minLength) out.push(`(${at} ≠ some "")`);
    if (x.enum) out.push(`(∀ x, ${at} = some x → x ∈ [${x.enum.map(q).join(", ")}])`);
    return out;
  }),
);
const fields = (xs: string[]) => (xs.length ? xs.map((x) => `  ${x}`).join("\n") : "");
console.log(`-- Generated by gen.ts from ${p.name}'s process.fsm.json: do not edit.
import Fsm
open Fsm
namespace ${ns}

inductive Loc
${[...p.leaves.map((l) => l.key), ...p.ends].map((k) => `  | ${k}`).join("\n")}
  deriving DecidableEq

structure Params where
${fields(p.params.map((x) => `${x.name} : ${x.type}`))}

/-- The data cells; \`none\` until a step sets them. -/
structure Vars where
${fields(p.cells.map((x) => `${x.name} : Option (${x.type}) := none`))}

/-- The forms' answers a step reads. -/
structure In where
${fields(p.forms.flatMap((f) => [`${f.id}_status : String`, ...f.fields.map((x) => `${f.id}_${x.name} : Option (${x.type})`)]))}

/-- What the forms' schemas promise of an answer. -/
def In.Ok (i : In) : Prop :=
  ${ok.join(" ∧\n  ") || "True"}

/-- The data as it stood after the last time a step the contract names as a proof ended. -/
structure Seen where
${fields(ghosts.map((g) => `${g.field} : Option Vars := none`)) || "  nothing : Unit := ()"}

structure Cfg where
  at_ : Loc
  v : Vars
  seen : Seen
  shared : Shared

${opaques.join("\n")}

${spawns ? "section\nvariable (Children : Params → Vars → Shared → List Kid → Shared → Prop)\n" : ""}/-- One step of the process: a constructor per way out of each leaf. -/
inductive Step (p : Params) : Cfg → Cfg → Prop
${rows.join("\n")}

def start (sh : Shared) : Cfg := ⟨.${p.start}, {}, {}, sh⟩

/-- What a run of the process can come to. -/
abbrev Reach (p : Params) (sh : Shared) : Cfg → Prop := Star (Step ${spawns ? "Children " : ""}p) (start sh)
${spawns ? "end\n" : ""}
end ${ns}`);
console.error(
  `${p.name}: ${p.leaves.length} leaves, ${p.steps.length} steps, ${opaques.length} opaque terms`,
);

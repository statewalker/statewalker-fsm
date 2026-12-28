// A compiled chart (`process.fsm.json`, `process.json`) as flat steps: what gen.ts writes as Lean and smt.ts as Horn
// clauses. The hierarchy is resolved as the engine does (an event a level does not take, or that ends it, goes up;
// entering a composite enters its first state), and the expressions are read with the engine's own CEL parser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { chartVariableSchemas, parseExpression } from "../../../src/definitions/event-tables.ts";

export type Ast = { op: string; args: any };
export type Type = "String" | "Rat" | "Int" | "Bool" | "List String";
export type Rule = { event: string; when: Ast; set: [string, Ast][] };
export type Write = { path: Ast; content: Ast };
/** One way out of a leaf: a rule of its table, or an event the engine sends by itself (a timer, a failed child). */
export type Step = { from: string; event: string; to: string; rule?: number };
export type Leaf = {
  key: string;
  rules: Rule[];
  /** Files of the run's shared data it writes, in one step. */
  writes: Write[];
  spawn?: { process: string; items: string[]; skipIf?: Ast };
};
export type Field = {
  name: string;
  type: Type;
  required: boolean;
  min?: number;
  minLength?: number;
  enum?: string[];
};
export type Process = {
  name: string;
  params: { name: string; type: Type; default?: number | string }[];
  cells: { name: string; type: Type }[];
  forms: { id: string; fields: Field[] }[];
  leaves: Leaf[];
  ends: string[];
  steps: Step[];
  start: string;
  /** What the root's acceptance criteria name as their proof: `Step` or `Step.event`. */
  proofs: string[];
};

const typeOf = (s: any): Type =>
  (({ number: "Rat", integer: "Int", boolean: "Bool", array: "List String" })[
    s?.type as string
  ] as Type) ?? "String";

export function load(dir: string): Process {
  const chart = JSON.parse(readFileSync(join(dir, "process.fsm.json"), "utf8"));
  const manifest = JSON.parse(readFileSync(join(dir, "process.json"), "utf8"));
  const parse = (src: string): Ast => {
    const ast = parseExpression(src);
    if (!ast) throw new Error(`does not parse: ${src}`);
    return ast as unknown as Ast;
  };
  const leaves: Leaf[] = [];
  const forms: Process["forms"] = [];
  const steps: Step[] = [];
  const cells = new Map<string, Type>();
  const schemas = chartVariableSchemas(chart);
  const params = Object.entries<any>(manifest.parameters?.properties ?? {}).map(([name, s]) => ({
    name,
    type: typeOf(s),
    default: s.default,
  }));

  const target = (parent: any, from: string, event: string): string | undefined => {
    const of = (f: string, e: string) =>
      parent.transitions.find(([a, b]: string[]) => a === f && b === e)?.[2];
    return of(from, event) ?? of("*", event) ?? of(from, "*") ?? of("*", "*");
  };
  const enter = (s: any): string => {
    if (!s.states?.length) return s.key;
    return enter(s.states.find((c: any) => c.key === target(s, "", "*")));
  };
  // where `event` leads from the state at the end of `up` (the root first); undefined: nobody takes it
  const route = (up: any[], event: string): string | undefined => {
    for (let i = up.length - 1; i > 0; i--) {
      const to = target(up[i - 1], up[i].key, event);
      if (to === undefined || to === "") {
        if (to === "" && i === 1) return `end_${event}`;
        continue;
      }
      return enter(up[i - 1].states.find((c: any) => c.key === to));
    }
    return undefined;
  };
  const walk = (s: any, up: any[]) => {
    const here = [...up, s];
    if (s.states?.length) {
      for (const c of s.states) walk(c, here);
      return;
    }
    const rules: Rule[] = (s.events ?? []).map((e: any) => ({
      event: e.event,
      when: parse(e.when),
      set: Object.entries<string>(e.set ?? {}).map(([k, v]) => [k, parse(v)] as [string, Ast]),
    }));
    for (const r of rules) for (const [k] of r.set) cells.set(k, typeOf(schemas[k]));
    const spawn = s.spawn && {
      process: s.spawn.process,
      items: chart.constants?.[s.spawn.forEach.replace("constants.", "")] ?? [],
      ...(s.spawn.skipIf ? { skipIf: parse(s.spawn.skipIf) } : {}),
    };
    leaves.push({
      key: s.key,
      rules,
      writes: (s.write ?? [])
        .filter((w: any) => w.shared)
        .map((w: any) => ({ path: parse(w.path), content: parse(w.content) })),
      ...(spawn ? { spawn } : {}),
    });
    rules.forEach((r, rule) => {
      const to = route(here, r.event);
      // an event nobody takes (`reask`) opens the form again: nothing the model holds changes
      if (to) steps.push({ from: s.key, event: r.event, to, rule });
    });
    const clocks = [s.at, s.after].flatMap((x: any) => Object.values<string>(x ?? {}));
    const engine = s.spawn ? ["childFailed"] : [];
    for (const event of new Set([...clocks, ...engine])) {
      const to = route(here, event);
      if (to) steps.push({ from: s.key, event, to });
    }
    for (const [id, ask] of Object.entries<any>(s.asks ?? {})) {
      const req = ask.schema?.required ?? [];
      const fields: Field[] =
        ask.kind === "approval"
          ? [
              { name: "decision", type: "String", required: true, enum: ["approve", "reject"] },
              { name: "comment", type: "String", required: false },
            ]
          : ask.kind === "choice"
            ? [
                {
                  name: "choice",
                  type: "String",
                  required: true,
                  enum: ask.options.map((o: any) => o.value ?? o),
                },
              ]
            : Object.entries<any>(ask.schema?.properties ?? {}).map(([name, f]) => ({
                name,
                type: typeOf(f),
                required: req.includes(name),
                ...(f.minimum !== undefined ? { min: f.minimum } : {}),
                ...(f.minLength ? { minLength: f.minLength } : {}),
                ...(f.enum ? { enum: f.enum } : {}),
              }));
      forms.push({ id, fields });
    }
  };
  walk(chart, []);
  const start = enter(chart);
  const proofs = (chart.acceptance ?? [])
    .map((a: any) => String(a.provenBy ?? "").replace(/^.*\//, ""))
    .filter((b: string) => b && b !== "none");
  return {
    name: chart.key,
    params,
    cells: [...cells].map(([name, type]) => ({ name, type })),
    forms,
    leaves,
    ends: [...new Set(steps.filter((s) => s.to.startsWith("end_")).map((s) => s.to))],
    steps,
    start,
    proofs: [...new Set<string>(proofs)],
  };
}

export const isNode = (n: any): n is Ast => !!n && typeof n === "object" && "op" in n;
/** `vars.x`, `params.x`, `forms.f.status`, `forms.f.value.x`, `c.end` as a list of names. */
export function pathOf(n: Ast): string[] | undefined {
  if (n.op === "id") return [n.args];
  if (n.op !== ".") return undefined;
  const base = pathOf(n.args[0]);
  return base && [...base, n.args[1]];
}

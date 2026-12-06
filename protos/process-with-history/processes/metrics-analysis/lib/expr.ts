// A tiny, safe expression language for the template's formulas: numbers, identifiers (column or
// scalar keys), + - * /, parentheses and the aggregations sum/avg/min/max over a table's rows.
// No eval: a recursive-descent parser builds a tree, the evaluator walks it.

export type Expr =
  | { kind: "num"; value: number }
  | { kind: "id"; name: string }
  | { kind: "neg"; arg: Expr }
  | { kind: "bin"; op: "+" | "-" | "*" | "/"; left: Expr; right: Expr }
  | { kind: "agg"; fn: Aggregation; arg: Expr };

export const AGGREGATIONS = ["sum", "avg", "min", "max"] as const;
export type Aggregation = (typeof AGGREGATIONS)[number];

export function parseExpr(source: string): Expr {
  const tokens = [...source.matchAll(/\s*(\d+(?:\.\d+)?|[A-Za-z_]\w*|[-+*/()])/gy)].map(
    (m) => m[1],
  );
  if (tokens.join("").length !== source.replace(/\s+/g, "").length)
    throw new Error(`unexpected character in "${source}"`);
  let i = 0;
  const peek = () => tokens[i];
  const next = () => tokens[i++];
  const expect = (t: string) => {
    if (next() !== t) throw new Error(`expected "${t}" in "${source}"`);
  };
  const primary = (): Expr => {
    const t = next();
    if (t === undefined) throw new Error(`unexpected end of "${source}"`);
    if (t === "(") {
      const e = additive();
      expect(")");
      return e;
    }
    if (t === "-") return { kind: "neg", arg: primary() };
    if (/^\d/.test(t)) return { kind: "num", value: Number(t) };
    if (/^[A-Za-z_]/.test(t)) {
      if (peek() === "(") {
        if (!(AGGREGATIONS as readonly string[]).includes(t))
          throw new Error(`unknown function "${t}" in "${source}"`);
        next();
        const arg = additive();
        expect(")");
        return { kind: "agg", fn: t as Aggregation, arg };
      }
      return { kind: "id", name: t };
    }
    throw new Error(`unexpected "${t}" in "${source}"`);
  };
  const multiplicative = (): Expr => {
    let left = primary();
    while (peek() === "*" || peek() === "/")
      left = { kind: "bin", op: next() as "*" | "/", left, right: primary() };
    return left;
  };
  const additive = (): Expr => {
    let left = multiplicative();
    while (peek() === "+" || peek() === "-")
      left = { kind: "bin", op: next() as "+" | "-", left, right: multiplicative() };
    return left;
  };
  const tree = additive();
  if (i < tokens.length) throw new Error(`unexpected "${tokens[i]}" in "${source}"`);
  return tree;
}

/** Identifiers used inside aggregations (row-level) and outside them (scalar-level). */
export function identifiers(
  e: Expr,
  inAgg = false,
  out = { row: new Set<string>(), scalar: new Set<string>() },
) {
  if (e.kind === "id") (inAgg ? out.row : out.scalar).add(e.name);
  else if (e.kind === "neg") identifiers(e.arg, inAgg, out);
  else if (e.kind === "bin") {
    identifiers(e.left, inAgg, out);
    identifiers(e.right, inAgg, out);
  } else if (e.kind === "agg") identifiers(e.arg, true, out);
  return out;
}

export type Env = { get(name: string): number | null | undefined; rows?: Env[] };

/** Evaluates to a number, or null when an operand is blank. Throws on unknown names and division by zero. */
export function evaluate(e: Expr, env: Env): number | null {
  switch (e.kind) {
    case "num":
      return e.value;
    case "id": {
      const v = env.get(e.name);
      if (v === undefined) throw new Error(`unknown name "${e.name}"`);
      return v;
    }
    case "neg": {
      const v = evaluate(e.arg, env);
      return v === null ? null : -v;
    }
    case "bin": {
      const l = evaluate(e.left, env);
      const r = evaluate(e.right, env);
      if (l === null || r === null) return null;
      if (e.op === "/" && r === 0) throw new Error("division by zero");
      return e.op === "+" ? l + r : e.op === "-" ? l - r : e.op === "*" ? l * r : l / r;
    }
    case "agg": {
      if (!env.rows) throw new Error(`${e.fn}() needs a table`);
      const values = env.rows
        .map((row) => evaluate(e.arg, row))
        .filter((v): v is number => v !== null);
      if (!values.length) return null;
      if (e.fn === "sum") return values.reduce((a, b) => a + b, 0);
      if (e.fn === "avg") return values.reduce((a, b) => a + b, 0) / values.length;
      return e.fn === "min" ? Math.min(...values) : Math.max(...values);
    }
  }
}

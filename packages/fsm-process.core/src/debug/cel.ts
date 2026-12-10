// The CEL subset of breakpoint conditions and watches (ADR engine-api-and-ui-projection, point 6):
// paths (`a.b`, `a[0]`, `a['b']`), literals (numbers, strings, `true`, `false`, `null`, lists and
// maps), comparisons (`== != < <= > >=`), `&& || !`, unary `-`, `in`, `size(x)` / `x.size()` and
// `has(path)`. Side-effect free and always terminating: no loops, no calls but those three, and
// paths read only own properties. A missing path reads as `undefined`; `&&` and `||` short-circuit.

/** An expression the subset does not accept, or a comparison across types. */
export class CelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "CelError";
  }
}

type Node =
  | { t: "lit"; v: unknown }
  | { t: "id"; name: string }
  | { t: "get"; obj: Node; key: Node }
  | { t: "list"; items: Node[] }
  | { t: "map"; entries: Array<[Node, Node]> }
  | { t: "not"; arg: Node }
  | { t: "neg"; arg: Node }
  | { t: "bin"; op: string; left: Node; right: Node }
  | { t: "call"; fn: "size" | "has"; arg: Node };

type Token = { k: "num" | "str" | "id" | "op" | "end"; v: string; at: number };

const OPS = ["&&", "||", "==", "!=", "<=", ">=", "<", ">", "!", "-", ".", "[", "]", "(", ")", ","];
const PUNCT = ["{", "}", ":"];

function tokenize(src: string): Token[] {
  const out: Token[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    if (/[0-9]/.test(c)) {
      const m = /^[0-9]+(\.[0-9]+)?([eE][+-]?[0-9]+)?/.exec(src.slice(i)) as RegExpExecArray;
      out.push({ k: "num", v: m[0], at: i });
      i += m[0].length;
      continue;
    }
    if (c === "'" || c === '"') {
      let j = i + 1;
      let text = "";
      while (j < src.length && src[j] !== c) {
        if (src[j] === "\\" && j + 1 < src.length) {
          const e = src[j + 1];
          text += e === "n" ? "\n" : e === "t" ? "\t" : e;
          j += 2;
        } else text += src[j++];
      }
      if (j >= src.length) throw new CelError(`unterminated string at ${i}`);
      out.push({ k: "str", v: text, at: i });
      i = j + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(src.slice(i)) as RegExpExecArray;
      out.push({ k: "id", v: m[0], at: i });
      i += m[0].length;
      continue;
    }
    const op = [...OPS, ...PUNCT].find((o) => src.startsWith(o, i));
    if (!op) throw new CelError(`unexpected "${c}" at ${i}`);
    out.push({ k: "op", v: op, at: i });
    i += op.length;
  }
  out.push({ k: "end", v: "", at: src.length });
  return out;
}

const COMPARE = ["==", "!=", "<", "<=", ">", ">="];

function parse(src: string): Node {
  const tokens = tokenize(src);
  let p = 0;
  const peek = () => tokens[p];
  const fail = (t: Token): never => {
    throw new CelError(
      t.k === "end" ? `unexpected end of "${src}"` : `unexpected "${t.v}" at ${t.at}`,
    );
  };
  const take = (v: string) => {
    const t = peek();
    if (t.k !== "op" || t.v !== v) fail(t);
    p++;
  };
  const at = (v: string) => peek().k === "op" && peek().v === v;

  const or = (): Node => {
    let left = and();
    while (at("||")) {
      p++;
      left = { t: "bin", op: "||", left, right: and() };
    }
    return left;
  };
  const and = (): Node => {
    let left = rel();
    while (at("&&")) {
      p++;
      left = { t: "bin", op: "&&", left, right: rel() };
    }
    return left;
  };
  const rel = (): Node => {
    const left = unary();
    const t = peek();
    if (t.k === "op" && COMPARE.includes(t.v)) {
      p++;
      return { t: "bin", op: t.v, left, right: unary() };
    }
    if (t.k === "id" && t.v === "in") {
      p++;
      return { t: "bin", op: "in", left, right: unary() };
    }
    return left;
  };
  const unary = (): Node => {
    if (at("!")) {
      p++;
      return { t: "not", arg: unary() };
    }
    if (at("-")) {
      p++;
      return { t: "neg", arg: unary() };
    }
    return member();
  };
  const member = (): Node => {
    let node = primary();
    for (;;) {
      if (at(".")) {
        p++;
        const t = peek();
        if (t.k !== "id") fail(t);
        p++;
        if (t.v === "size" && at("(")) {
          p++;
          take(")");
          node = { t: "call", fn: "size", arg: node };
        } else node = { t: "get", obj: node, key: { t: "lit", v: t.v } };
      } else if (at("[")) {
        p++;
        const key = or();
        take("]");
        node = { t: "get", obj: node, key };
      } else return node;
    }
  };
  const primary = (): Node => {
    const t = peek();
    if (t.k === "num") {
      p++;
      return { t: "lit", v: Number(t.v) };
    }
    if (t.k === "str") {
      p++;
      return { t: "lit", v: t.v };
    }
    if (t.k === "id") {
      p++;
      if (t.v === "true" || t.v === "false") return { t: "lit", v: t.v === "true" };
      if (t.v === "null") return { t: "lit", v: null };
      if (at("(")) {
        if (t.v !== "size" && t.v !== "has") throw new CelError(`unknown function "${t.v}"`);
        p++;
        const arg = or();
        take(")");
        if (t.v === "has" && arg.t !== "get") throw new CelError("has() takes a field path");
        return { t: "call", fn: t.v, arg };
      }
      return { t: "id", name: t.v };
    }
    if (at("(")) {
      p++;
      const inner = or();
      take(")");
      return inner;
    }
    if (at("[")) {
      p++;
      const items: Node[] = [];
      while (!at("]")) {
        items.push(or());
        if (!at("]")) take(",");
      }
      p++;
      return { t: "list", items };
    }
    if (at("{")) {
      p++;
      const entries: Array<[Node, Node]> = [];
      while (!at("}")) {
        const key = or();
        take(":");
        entries.push([key, or()]);
        if (!at("}")) take(",");
      }
      p++;
      return { t: "map", entries };
    }
    return fail(t);
  };

  const node = or();
  if (peek().k !== "end") fail(peek());
  return node;
}

const own = (obj: unknown, key: unknown): boolean =>
  obj !== null &&
  typeof obj === "object" &&
  (typeof key === "string" || typeof key === "number") &&
  Object.hasOwn(obj, key);

const typeOf = (v: unknown) => (v === null ? "null" : Array.isArray(v) ? "list" : typeof v);

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeOf(a) !== typeOf(b) || typeof a !== "object" || a === null || b === null) return false;
  if (Array.isArray(a)) {
    const bl = b as unknown[];
    return a.length === bl.length && a.every((x, i) => equal(x, bl[i]));
  }
  const ak = Object.keys(a);
  const bo = b as Record<string, unknown>;
  return (
    ak.length === Object.keys(bo).length &&
    ak.every((k) => Object.hasOwn(bo, k) && equal((a as Record<string, unknown>)[k], bo[k]))
  );
}

function evaluate(node: Node, ctx: Record<string, unknown>): unknown {
  switch (node.t) {
    case "lit":
      return node.v;
    case "id":
      return own(ctx, node.name) ? ctx[node.name] : undefined;
    case "get": {
      const obj = evaluate(node.obj, ctx);
      const key = evaluate(node.key, ctx);
      return own(obj, key) ? (obj as Record<string, unknown>)[key as string] : undefined;
    }
    case "list":
      return node.items.map((n) => evaluate(n, ctx));
    case "map":
      return Object.fromEntries(node.entries.map(([k, v]) => [evaluate(k, ctx), evaluate(v, ctx)]));
    case "not":
      return !truthy(evaluate(node.arg, ctx));
    case "neg": {
      const v = evaluate(node.arg, ctx);
      if (typeof v !== "number") throw new CelError(`cannot negate ${typeOf(v)}`);
      return -v;
    }
    case "call": {
      if (node.fn === "has") {
        const get = node.arg as Extract<Node, { t: "get" }>;
        return own(evaluate(get.obj, ctx), evaluate(get.key, ctx));
      }
      const v = evaluate(node.arg, ctx);
      if (typeof v === "string" || Array.isArray(v)) return v.length;
      if (v !== null && typeof v === "object") return Object.keys(v).length;
      throw new CelError(`size() of ${typeOf(v)}`);
    }
    case "bin": {
      if (node.op === "&&")
        return truthy(evaluate(node.left, ctx)) && truthy(evaluate(node.right, ctx));
      if (node.op === "||")
        return truthy(evaluate(node.left, ctx)) || truthy(evaluate(node.right, ctx));
      const a = evaluate(node.left, ctx);
      const b = evaluate(node.right, ctx);
      switch (node.op) {
        case "==":
          return equal(a, b);
        case "!=":
          return !equal(a, b);
        case "in":
          if (Array.isArray(b)) return b.some((x) => equal(x, a));
          if (b !== null && typeof b === "object") return own(b, a);
          throw new CelError(`"in" needs a list or a map, not ${typeOf(b)}`);
        default: {
          if (a === undefined || b === undefined) return false;
          const ta = typeOf(a);
          if (ta !== typeOf(b) || (ta !== "number" && ta !== "string")) {
            throw new CelError(`cannot compare ${ta} ${node.op} ${typeOf(b)}`);
          }
          const x = a as number | string;
          const y = b as number | string;
          return node.op === "<"
            ? x < y
            : node.op === "<="
              ? x <= y
              : node.op === ">"
                ? x > y
                : x >= y;
        }
      }
    }
  }
}

const truthy = (v: unknown) => v === true;

/** A compiled expression: evaluates against a context of named values. */
export type CelProgram = (context: Record<string, unknown>) => unknown;

/** Parses `expression` once; throws a {@link CelError} when it is not in the subset. */
export function compileCel(expression: string): CelProgram {
  const node = parse(expression);
  return (context) => evaluate(node, context);
}

/** Evaluates `expression` against `context`. */
export function evaluateCel(expression: string, context: Record<string, unknown>): unknown {
  return compileCel(expression)(context);
}

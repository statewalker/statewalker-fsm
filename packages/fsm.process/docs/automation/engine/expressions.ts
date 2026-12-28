// The expressions of a call (its inputs, what it saves), evaluated by the engine's own tables: the same language and the
// same functions as every other rule of a model.
import { compileTable, evaluateTable } from "../../../src/definitions/event-tables.ts";

// biome-ignore lint/suspicious/noExplicitAny: JSON of any shape
type Json = any;

/** The names a call's expressions have beside `vars` and `params`: what came back, and the item a call is for. */
const OWN = /(?<![\w.])(result|results|failed|item|input|index|event)(?![\w(:])/g;

/** The own names read as variables, outside the texts in quotes. */
export const asVars = (src: string) =>
  src
    .split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/)
    .map((x, i) => (i % 2 ? x : x.replace(OWN, "vars.$1")))
    .join("");

export type Scope = {
  vars: Record<string, Json>;
  /** The schemas of the variables and of the call's own names, so that whole numbers are whole numbers. */
  schemas?: Record<string, Json>;
  params?: string[];
};

const cache = new Map<string, ReturnType<typeof compileTable>>();

/** Compiles named expressions; what is wrong with them, one line each. */
function compiled(exprs: Record<string, string>, scope: Omit<Scope, "vars">) {
  const key = JSON.stringify([exprs, scope.schemas, scope.params]);
  let c = cache.get(key);
  if (!c) {
    const set = Object.fromEntries(
      Object.entries(exprs).map(([k, v]) => [`out_${k}`, asVars(String(v))]),
    );
    const params = scope.params ?? [];
    c = compileTable({
      // biome-ignore lint/suspicious/noExplicitAny: the smallest leaf that has a table
      state: { key: "Call", table: [{ event: "go", when: "true", set }] } as any,
      agent: false,
      parameters: {
        type: "object",
        properties: Object.fromEntries(params.map((p) => [p, scope.schemas?.[p] ?? {}])),
      },
      variables: scope.schemas ?? {},
    });
    cache.set(key, c);
  }
  return c;
}

export function expressionProblems(
  exprs: Record<string, string>,
  scope: Omit<Scope, "vars">,
): string[] {
  return compiled(exprs, scope).problems.map(
    (p) => `${p.where.replace(/^events\[0\]\.set\.out_/, "")}: ${p.message.split("\n")[0]}`,
  );
}

/** The values of named expressions; throws, saying which, when one has none. */
export function evaluate(exprs: Record<string, string>, scope: Scope): Record<string, Json> {
  const { table, problems } = compiled(exprs, scope);
  if (!table) throw new Error(problems.map((p) => p.message).join("; "));
  const { proposal, failure } = evaluateTable(table, {
    vars: scope.vars,
    files: {},
    forms: {},
    children: [],
    shared: {},
    state: { visit: 1, enteredAt: 0, key: "Call" },
  });
  if (proposal?.event !== "go") {
    // which one: asked alone, each says for itself
    const names = Object.keys(exprs);
    if (names.length < 2)
      throw new Error(
        `${names[0]}: ${exprs[names[0]]} has no value${failure ? ` (${failure})` : ""}`,
      );
    for (const k of names) evaluate({ [k]: exprs[k] }, scope);
    throw new Error(failure ?? "an expression has no value");
  }
  const given = (proposal.assign ?? {}) as Record<string, Json>;
  return Object.fromEntries(Object.keys(exprs).map((k) => [k, given[`out_${k}`]]));
}

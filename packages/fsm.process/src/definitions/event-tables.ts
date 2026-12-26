// Declarative events tables (packages/fsm.process/docs/from-description-to-run/formalize/
// EXPRESSIONS.md, DECLARATIVE.md): a leaf lists its events in order, each with a condition, and
// one built-in trigger fires the first event whose condition holds. Conditions and assignments are
// CEL (Common Expression Language) through `@marcbachmann/cel-js`, checked against the state's
// declarations at validate time and evaluated by the host engine (core/table-trigger.ts).
//
//   "events": [
//     { "event": "approved", "when": "outputs.event == \"approved\" && size(outputs.notes) > 0",
//       "message": "approved needs at least one note", "set": { "notes": "outputs.notes" } },
//     { "event": "rejected", "when": "outputs.event == \"rejected\"" }
//   ],
//   "rounds": { "max": 3, "onExhausted": "stuck" }
//
// An expression sees `vars`, `params`, `outputs`, `files`, `forms`, `children`, `state` and
// `constants` (CEL reserves `const`), typed from the chart where it gives types: JSON Schema
// `integer` is CEL `int` (BigInt in, number out). Portable: no `node:` imports.
import { type ASTNode, Environment, type ParseResult } from "@marcbachmann/cel-js";
import { type DataKey, dataKey } from "./data-keys.ts";
import { isPathPattern } from "./path-patterns.ts";
import type { Proposal } from "./trigger-api.ts";
import type {
  ChartEvent,
  EventRule,
  JsonSchema,
  ProcessState,
  RoundsSpec,
  VariableSpec,
} from "./types.ts";

// ---------------------------------------------------------------------------------------------
// The chart's shape

const RULE_FIELDS = new Set(["event", "when", "message", "reason", "set", "description"]);
const ROUNDS_FIELDS = new Set(["max", "onExhausted", "event", "counter"]);

/** The event that sends an agent back by default (a transition from the state to itself). */
export const DEFAULT_ROUNDS_EVENT = "revise";

/** The event a table's rounds send the agent back with. */
export const roundsEventOf = (rounds: RoundsSpec) => rounds.event ?? DEFAULT_ROUNDS_EVENT;

/** The variable a table's rounds are counted in. */
export const roundsCounterOf = (state: string, rounds: RoundsSpec) =>
  rounds.counter ?? `${state}_rounds`;

/** The distinct events of a table, in order. */
export function tableEvents(table: readonly EventRule[]): string[] {
  const out: string[] = [];
  for (const rule of table) if (!out.includes(rule.event)) out.push(rule.event);
  return out;
}

/**
 * Every event a table state can fire: its rules', and its rounds' send-back and exhaustion
 * events (P2, P10).
 */
export function tableFires(state: Pick<ProcessState, "table" | "rounds">): string[] {
  const out = tableEvents(state.table ?? []);
  if (state.rounds) {
    for (const e of [roundsEventOf(state.rounds), state.rounds.onExhausted]) {
      if (!out.includes(e)) out.push(e);
    }
  }
  return out;
}

/**
 * A state's `events` given as a list: its rules, well formed, and the events they declare (an
 * event's description is its first rule's `description`, else its condition). Malformed rules are
 * dropped and reported.
 */
export function normalizeEventTable(raw: unknown[]): {
  table: EventRule[];
  events: Record<string, ChartEvent>;
  problems: string[];
} {
  const table: EventRule[] = [];
  const events: Record<string, ChartEvent> = {};
  const problems: string[] = [];
  raw.forEach((entry, i) => {
    const where = `events[${i}]`;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      problems.push(`${where} must be an object { event, when, message?, reason?, set? }`);
      return;
    }
    const e = entry as Record<string, unknown>;
    const unknown = Object.keys(e).find((k) => !RULE_FIELDS.has(k));
    if (unknown) {
      problems.push(`${where} has an unknown field "${unknown}"`);
      return;
    }
    if (typeof e.event !== "string" || !e.event.trim()) {
      problems.push(`${where} has no event name`);
      return;
    }
    if (typeof e.when !== "string" || !e.when.trim()) {
      problems.push(`${where} ("${e.event}") has no "when" expression (write "true" for always)`);
      return;
    }
    for (const field of ["message", "reason", "description"] as const) {
      if (e[field] !== undefined && typeof e[field] !== "string") {
        problems.push(`${where} ("${e.event}") has a "${field}" that is not a string`);
        return;
      }
    }
    if (e.set !== undefined) {
      const set = e.set;
      if (
        typeof set !== "object" ||
        set === null ||
        Array.isArray(set) ||
        Object.entries(set).some(([k, v]) => !k || typeof v !== "string")
      ) {
        problems.push(
          `${where} ("${e.event}") has a "set" that is not { <variable>: <expression> }`,
        );
        return;
      }
    }
    const rule: EventRule = { event: e.event, when: e.when };
    for (const field of ["message", "reason", "description"] as const) {
      if (typeof e[field] === "string") rule[field] = e[field] as string;
    }
    if (e.set !== undefined) rule.set = { ...(e.set as Record<string, string>) };
    table.push(rule);
    if (!events[rule.event]) {
      events[rule.event] = {
        description: rule.description ?? `When ${rule.when}`,
        condition: rule.when,
      };
    } else if (rule.description && events[rule.event].description.startsWith("When ")) {
      events[rule.event].description = rule.description;
    }
  });
  return { table, events, problems };
}

/** A state's `rounds`, well formed, or why it is not. */
export function normalizeRounds(raw: unknown): { rounds?: RoundsSpec; problem?: string } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { problem: "'rounds' must be an object { max, onExhausted, event?, counter? }" };
  }
  const r = raw as Record<string, unknown>;
  const unknown = Object.keys(r).find((k) => !ROUNDS_FIELDS.has(k));
  if (unknown) return { problem: `'rounds' has an unknown field "${unknown}"` };
  if (typeof r.max !== "number" || !Number.isInteger(r.max) || r.max < 1) {
    return { problem: "'rounds.max' must be a whole number of at least 1" };
  }
  if (typeof r.onExhausted !== "string" || !r.onExhausted) {
    return { problem: "'rounds.onExhausted' must name an event" };
  }
  for (const field of ["event", "counter"] as const) {
    if (r[field] !== undefined && (typeof r[field] !== "string" || !r[field])) {
      return { problem: `'rounds.${field}' must be a non-empty string` };
    }
  }
  return { rounds: { ...(r as unknown as RoundsSpec) } };
}

// ---------------------------------------------------------------------------------------------
// The functions

/** Lower case, with runs of whitespace and punctuation collapsed to one space, trimmed. */
export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, " ")
    .trim();
}

/** The lines of a text (`\n` or `\r\n`). */
export function textLines(text: string): string[] {
  return text.split(/\r?\n/);
}

/** Whether a Markdown text has a heading (any level) whose text is `heading`, loosely compared. */
export function hasMarkdownHeading(text: string, heading: string): boolean {
  const wanted = normalizeText(heading.replace(/^\s*#+\s*/, ""));
  for (const line of textLines(text)) {
    const m = /^ {0,3}#{1,6}[ \t]+(.*?)[ \t]*#*[ \t]*$/.exec(line);
    if (m && normalizeText(m[1]) === wanted) return true;
  }
  return false;
}

/** The functions an expression may call besides CEL's own, with their signatures. */
export const TABLE_FUNCTIONS: Record<string, { signature: string; description: string }> = {
  normalize: {
    signature: "normalize(string): string",
    description: "lower case, runs of whitespace and punctuation collapsed to one space, trimmed",
  },
  containsLoose: {
    signature: "containsLoose(string, string): bool",
    description: "whether normalize(a) contains normalize(b)",
  },
  parse: { signature: "parse(string): dyn", description: "the value of a JSON text" },
  lines: { signature: "lines(string): list<string>", description: "the lines of a text" },
  hasHeading: {
    signature: "hasHeading(string, string): bool",
    description: "whether a Markdown text has a heading of that text (any level, loosely)",
  },
  trim: {
    signature: "trim(string): string",
    description: "the text without leading and trailing whitespace",
  },
};

const HANDLERS: Record<string, (...args: never[]) => unknown> = {
  normalize: (s: string) => normalizeText(s),
  containsLoose: (a: string, b: string) => normalizeText(a).includes(normalizeText(b)),
  parse: (s: string) => JSON.parse(s),
  lines: (s: string) => textLines(s),
  hasHeading: (t: string, h: string) => hasMarkdownHeading(t, h),
  trim: (s: string) => s.trim(),
};

let base: Environment | undefined;

/** The environment every state's starts from: CEL with the table functions. */
function baseEnvironment(): Environment {
  if (base) return base;
  const env = new Environment({
    unlistedVariablesAreDyn: false,
    homogeneousAggregateLiterals: false,
    limits: { maxAstNodes: 4000 },
  });
  for (const [name, f] of Object.entries(TABLE_FUNCTIONS)) {
    env.registerFunction(f.signature, HANDLERS[name], { description: f.description });
  }
  base = env;
  return env;
}

// ---------------------------------------------------------------------------------------------
// Types and values

/** A CEL type for a JSON Schema: a type name, or a schema of fields (an object with properties). */
type CelType = string | { [field: string]: CelType };

/** The CEL type of values `schema` describes; `dyn` where the chart gives none. */
export function celTypeOf(schema: JsonSchema | undefined): CelType {
  if (!schema || typeof schema !== "object") return "dyn";
  let type = schema.type;
  if (!type && Array.isArray(schema.enum) && schema.enum.length) {
    if (schema.enum.every((v) => typeof v === "string")) type = "string";
    else if (schema.enum.every((v) => typeof v === "boolean")) type = "boolean";
  }
  switch (type) {
    case "string":
      return "string";
    case "integer":
      return "int";
    case "number":
      return "double";
    case "boolean":
      return "bool";
    case "null":
      return "null";
    case "array": {
      const item = celTypeOf(schema.items);
      // Lists of typed objects are not converted element by element: their items are maps.
      return typeof item === "string" ? `list<${item}>` : "list<map<string, dyn>>";
    }
    case "object": {
      const props = schema.properties;
      if (!props || !Object.keys(props).length) return "map<string, dyn>";
      const out: Record<string, CelType> = {};
      for (const [k, v] of Object.entries(props)) out[k] = celTypeOf(v);
      return out;
    }
    default:
      return "dyn";
  }
}

/** The name of a CEL type, as the checker writes it (objects as maps). */
const typeName = (t: CelType) => (typeof t === "string" ? t : "map<string, dyn>");

/** Whether a value of CEL type `actual` may be assigned to a variable of type `expected`. */
export function assignable(actual: string, expected: string): boolean {
  if (actual === "dyn" || expected === "dyn" || actual === expected) return true;
  if (expected === "double" && actual === "int") return true;
  if (actual === "null") return true;
  const head = (t: string) => (t.startsWith("$") ? "map" : t.replace(/<.*$/, ""));
  if (head(expected) === "list" && head(actual) === "list") return true;
  if (head(expected) === "map" && head(actual) === "map") return true;
  return false;
}

/**
 * A JSON value as an expression sees it, by its schema: `integer` numbers become BigInt (CEL
 * `int`); `undefined` entries are dropped.
 */
export function toCel(value: unknown, schema?: JsonSchema): unknown {
  if (value === undefined || value === null) return value;
  if (typeof value === "number") {
    return schema?.type === "integer" && Number.isSafeInteger(value) ? BigInt(value) : value;
  }
  if (Array.isArray(value)) {
    return value.filter((v) => v !== undefined).map((v) => toCel(v, schema?.items));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = toCel(v, schema?.properties?.[k]);
    }
    return out;
  }
  return value;
}

/** A CEL result as JSON: BigInt as numbers, maps and typed objects as plain objects. */
export function fromCel(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map(fromCel);
  if (value instanceof Map) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of value) out[String(k)] = fromCel(v);
    return out;
  }
  if (value instanceof Uint8Array) return Array.from(value);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = fromCel(v);
  return out;
}

/** The first line of a CEL error, or its whole text with the caret lines. */
const errorText = (error: unknown) => {
  const text = (error as Error)?.message ?? String(error);
  return text.trim();
};

// ---------------------------------------------------------------------------------------------
// What an expression reads

/** The names an expression's environment holds. */
export const TABLE_ROOTS = [
  "vars",
  "params",
  "outputs",
  "files",
  "forms",
  "children",
  "state",
  "constants",
] as const;

export type TableRoot = (typeof TABLE_ROOTS)[number];

/** What an expression reads: the roots it uses, the variables and parameters, file literals. */
export type ExpressionReads = {
  roots: Set<TableRoot>;
  /** `vars.<name>` and `vars["<name>"]`; `*` when it reads them by a computed name. */
  vars: Set<string>;
  params: Set<string>;
  /** The literal paths of `files["<path>"]`. */
  files: Set<string>;
};

export function emptyReads(): ExpressionReads {
  return { roots: new Set(), vars: new Set(), params: new Set(), files: new Set() };
}

const isNode = (x: unknown): x is ASTNode =>
  typeof x === "object" && x !== null && typeof (x as { op?: unknown }).op === "string";

/** Adds what `node` reads to `reads`. */
export function collectReads(node: ASTNode, reads: ExpressionReads): void {
  const rootOf = (n: unknown): TableRoot | undefined =>
    isNode(n) && n.op === "id" && (TABLE_ROOTS as readonly string[]).includes(n.args as string)
      ? (n.args as TableRoot)
      : undefined;
  const named = (root: TableRoot, name: string | undefined) => {
    reads.roots.add(root);
    const set = root === "vars" ? reads.vars : root === "params" ? reads.params : undefined;
    if (set) set.add(name ?? "*");
    if (root === "files" && name !== undefined) reads.files.add(name);
  };
  const walk = (n: unknown): void => {
    if (Array.isArray(n)) {
      for (const x of n) walk(x);
      return;
    }
    if (!isNode(n)) return;
    if (n.op === "id") {
      const root = rootOf(n);
      if (root) named(root, undefined);
      return;
    }
    if (n.op === "." || n.op === ".?") {
      const [target, field] = n.args as [ASTNode, string];
      const root = rootOf(target);
      if (root) {
        named(root, root === "files" ? undefined : field);
        if (root === "files") reads.roots.add("files");
        return;
      }
      walk(target);
      return;
    }
    if (n.op === "[]" || n.op === "[?]") {
      const [target, index] = n.args as [ASTNode, ASTNode];
      const root = rootOf(target);
      if (root && isNode(index) && index.op === "value" && typeof index.args === "string") {
        named(root, index.args);
        return;
      }
      walk(target);
      walk(index);
      return;
    }
    if (n.op === "value") return;
    walk(n.args as unknown);
  };
  walk(node);
}

// ---------------------------------------------------------------------------------------------
// Compiling a state's table

/** A rule ready to run. */
export type CompiledRule = {
  event: string;
  when: ParseResult;
  set: Array<[string, ParseResult]>;
  reason?: ParseResult;
  message?: string;
};

/** A leaf's table, compiled: what its built-in trigger needs. */
export type CompiledTable = {
  state: string;
  /** An agent state: when nothing holds, its agent is sent back (rounds) or the visit fails. */
  agent: boolean;
  rules: CompiledRule[];
  rounds?: { max: number; onExhausted: string; event: string; counter: string };
  /** The keys the trigger watches. */
  watch: DataKey[];
  /** The declared output variables, input and output files (no patterns), asks. */
  outputs: string[];
  params: string[];
  files: string[];
  asks: string[];
  /** The roots the expressions read. */
  roots: Set<TableRoot>;
  /** The schemas values are converted by (`integer` as BigInt). */
  schemas: {
    vars: Record<string, JsonSchema>;
    outputs: Record<string, JsonSchema>;
    params: Record<string, JsonSchema>;
    forms: Record<string, JsonSchema | undefined>;
  };
  constants: Record<string, unknown>;
};

/** A problem with a table's expressions: where (`events[0].when`), and what. */
export type TableProblem = { where: string; message: string };

/** What a table is compiled against. */
export type TableSource = {
  /** The leaf. */
  state: ProcessState;
  /** Whether it is an agent state (it has a prompt). */
  agent: boolean;
  /** The process's parameter schema. */
  parameters?: JsonSchema;
  /** The schemas the chart gives variables (by name), wherever it declares them. */
  variables?: Record<string, JsonSchema>;
  /** The root's constants. */
  constants?: Record<string, unknown>;
};

/** The schemas the chart gives variables, by name: the first declaration with a schema wins. */
export function chartVariableSchemas(chart: ProcessState): Record<string, JsonSchema> {
  const out: Record<string, JsonSchema> = {};
  const walk = (s: ProcessState) => {
    for (const side of [s.outputs, s.inputs]) {
      for (const v of (side?.variables ?? []) as VariableSpec[]) {
        if (v?.schema && typeof v.schema === "object" && !(v.name in out)) out[v.name] = v.schema;
      }
    }
    for (const child of s.states ?? []) if (child && typeof child === "object") walk(child);
  };
  walk(chart);
  return out;
}

const stripSlash = (path: string) => path.replace(/^\/+/, "");

/**
 * Compiles a leaf's table: an environment typed from its declarations, every expression checked
 * (`when` a bool, `set` the variable's type, `reason` a string) and parsed, and the watches its
 * expressions need. With problems, the table is still returned when every expression parses.
 */
export function compileTable(source: TableSource): {
  table?: CompiledTable;
  problems: TableProblem[];
} {
  const { state, agent } = source;
  const problems: TableProblem[] = [];
  const outputSpecs = ((state.outputs?.variables ?? []) as VariableSpec[]).filter(
    (v) => typeof v?.name === "string",
  );
  const variables = { ...(source.variables ?? {}) };
  const paramSchemas: Record<string, JsonSchema> = {
    ...(source.parameters?.properties ?? {}),
  };
  for (const [name, schema] of Object.entries(paramSchemas)) variables[name] ??= schema;
  const outputSchemas: Record<string, JsonSchema> = {};
  for (const v of outputSpecs) {
    const schema = v.schema ?? variables[v.name];
    if (schema) {
      outputSchemas[v.name] = schema;
      variables[v.name] ??= schema;
    }
  }
  const files = [
    ...((state.inputs?.files ?? []) as Array<{ path?: unknown }>),
    ...((state.outputs?.files ?? []) as Array<{ path?: unknown }>),
  ]
    .map((f) => f?.path)
    .filter((p): p is string => typeof p === "string" && !isPathPattern(p))
    .map(stripSlash);
  const asks = (state.asks ?? {}) as Record<string, { schema?: JsonSchema }>;
  const formSchemas: Record<string, JsonSchema | undefined> = {};
  for (const [id, ask] of Object.entries(asks)) formSchemas[id] = ask?.schema;

  // The state's environment.
  const env = baseEnvironment().clone();
  const fields = (specs: Record<string, CelType>) =>
    Object.keys(specs).length ? specs : undefined;
  const outputFields: Record<string, CelType> = {};
  for (const v of outputSpecs) outputFields[v.name] = celTypeOf(outputSchemas[v.name]);
  const paramFields: Record<string, CelType> = {};
  for (const [k, v] of Object.entries(paramSchemas)) paramFields[k] = celTypeOf(v);
  const formFields: Record<string, CelType> = {};
  for (const [id, schema] of Object.entries(formSchemas)) {
    formFields[id] = {
      status: "string",
      value: celTypeOf(schema ?? { type: "object" }),
      reason: "string",
    };
  }
  const register = (name: string, type: CelType | undefined, fallback: string) => {
    if (type && typeof type === "object") env.registerVariable({ name, schema: type as never });
    else env.registerVariable(name, (type as string | undefined) ?? fallback);
  };
  register("vars", undefined, "map<string, dyn>");
  register("params", fields(paramFields), "map<string, dyn>");
  // No declared outputs: an empty field schema, so `outputs.x` is a check error.
  register("outputs", fields(outputFields) ?? { _: "dyn" }, "map<string, dyn>");
  register("files", undefined, "map<string, string>");
  register("forms", fields(formFields) ?? { _: "dyn" }, "map<string, dyn>");
  register("children", undefined, "list<map<string, dyn>>");
  register("state", { visit: "int", enteredAt: "int", key: "string" }, "");
  register("constants", undefined, "map<string, dyn>");

  const reads = emptyReads();
  let unparsed = false;
  const compile = (where: string, src: string, expected?: string): ParseResult | undefined => {
    let parsed: ParseResult;
    try {
      parsed = env.parse(src);
    } catch (error) {
      problems.push({ where, message: errorText(error) });
      unparsed = true;
      return undefined;
    }
    const checked = parsed.check();
    if (!checked.valid) {
      problems.push({ where, message: errorText(checked.error) });
    } else if (expected && checked.type && !assignable(checked.type, expected)) {
      problems.push({ where, message: `is of type ${checked.type}, not ${expected}` });
    }
    collectReads(parsed.ast, reads);
    return parsed;
  };

  const rules: CompiledRule[] = [];
  (state.table ?? []).forEach((rule, i) => {
    const when = compile(`events[${i}].when`, rule.when, "bool");
    const set: Array<[string, ParseResult]> = [];
    for (const [name, src] of Object.entries(rule.set ?? {})) {
      const schema = variables[name];
      const expected = schema ? typeName(celTypeOf(schema)) : undefined;
      const parsed = compile(`events[${i}].set.${name}`, src, expected);
      if (parsed) set.push([name, parsed]);
    }
    const reason = rule.reason ? compile(`events[${i}].reason`, rule.reason, "string") : undefined;
    for (const path of reads.files) {
      if (!files.includes(stripSlash(path))) {
        problems.push({
          where: `events[${i}]`,
          message: `files[${JSON.stringify(path)}] is not a declared input or output file of ${state.key} (declared: ${files.join(", ") || "none"})`,
        });
        reads.files.delete(path);
      }
    }
    if (when) {
      rules.push({
        event: rule.event,
        when,
        set,
        ...(reason ? { reason } : {}),
        ...(rule.message ? { message: rule.message } : {}),
      });
    }
  });
  if (unparsed) return { problems };

  const rounds = state.rounds
    ? {
        max: state.rounds.max,
        onExhausted: state.rounds.onExhausted,
        event: roundsEventOf(state.rounds),
        counter: roundsCounterOf(state.key, state.rounds),
      }
    : undefined;

  // The watches: the outputs and the forms always; what the expressions read; the counter.
  const watch = new Set<DataKey>();
  const dynamicVars = reads.vars.has("*") || reads.params.has("*");
  const varKeys = new Set<string>(outputSpecs.map((v) => v.name));
  for (const name of reads.vars) if (name !== "*") varKeys.add(name);
  if (reads.roots.has("params")) for (const name of Object.keys(paramSchemas)) varKeys.add(name);
  if (reads.roots.has("params") && !Object.keys(paramSchemas).length) reads.params.add("*");
  if (rounds) varKeys.add(rounds.counter);
  if (dynamicVars || reads.params.has("*")) watch.add(dataKey("var", "*"));
  else for (const name of varKeys) watch.add(dataKey("var", name));
  for (const id of Object.keys(asks)) watch.add(dataKey("form", id));
  if (reads.roots.has("files")) for (const path of files) watch.add(dataKey("file", path));
  if (reads.roots.has("children")) watch.add(dataKey("job", "*"));

  return {
    table: {
      state: state.key,
      agent,
      rules,
      ...(rounds ? { rounds } : {}),
      watch: [...watch],
      outputs: outputSpecs.map((v) => v.name),
      params: Object.keys(paramSchemas),
      files,
      asks: Object.keys(asks),
      roots: reads.roots,
      schemas: {
        vars: variables,
        outputs: outputSchemas,
        params: paramSchemas,
        forms: formSchemas,
      },
      constants: source.constants ?? {},
    },
    problems,
  };
}

// ---------------------------------------------------------------------------------------------
// Evaluating it

/** One evaluation's data, as JSON (the trigger's view): converted to CEL values by the schemas. */
export type TableData = {
  vars: Record<string, unknown>;
  files: Record<string, string>;
  forms: Record<string, { status: string; value: unknown; reason: string }>;
  children: Array<Record<string, unknown>>;
  state: { visit: number; enteredAt: number; key: string };
};

/** What an evaluation gives: the proposal, or (an agent state with nothing holding, no rounds) a failure. */
export type TableOutcome = { proposal?: Proposal; failure?: string };

/** The CEL context of one evaluation. */
export function tableContext(table: CompiledTable, data: TableData): Record<string, unknown> {
  const vars: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(data.vars)) {
    if (value !== undefined) vars[name] = toCel(value, table.schemas.vars[name]);
  }
  const pick = (names: string[], schemas: Record<string, JsonSchema>) => {
    const out: Record<string, unknown> = {};
    for (const name of names) {
      const value = data.vars[name];
      if (value !== undefined) out[name] = toCel(value, schemas[name]);
    }
    return out;
  };
  const forms: Record<string, unknown> = {};
  for (const id of table.asks) {
    const form = data.forms[id] ?? { status: "none", value: {}, reason: "" };
    forms[id] = {
      status: form.status,
      value: toCel(form.value ?? {}, table.schemas.forms[id]),
      reason: form.reason ?? "",
    };
  }
  return {
    vars,
    params: pick(table.params, table.schemas.params),
    outputs: pick(table.outputs, table.schemas.outputs),
    files: { ...data.files },
    forms,
    children: data.children.map((c) => toCel(c)),
    state: {
      visit: BigInt(data.state.visit),
      enteredAt: BigInt(Math.trunc(data.state.enteredAt)),
      key: data.state.key,
    },
    constants: toCel(table.constants),
  };
}

/**
 * Evaluates a table over one evaluation's data: the first rule whose `when` is true fires, with
 * its `set` values and `reason`. A CEL error counts as "does not hold", and its text joins the
 * reason given when nothing holds. Then an agent state is sent back (`rounds`, counted in its
 * counter), its rounds spent fire `onExhausted`, and without rounds it fails; any other state
 * waits for its data to change.
 */
export function evaluateTable(table: CompiledTable, data: TableData): TableOutcome {
  const ctx = tableContext(table, data);
  const errors: string[] = [];
  const counter = table.rounds ? Number(data.vars[table.rounds.counter] ?? 0) || 0 : 0;
  for (const rule of table.rules) {
    let holds = false;
    try {
      const value = rule.when(ctx);
      if (typeof value === "boolean") holds = value;
      else errors.push(`${rule.event}: its condition gave ${String(fromCel(value))}, not a bool`);
    } catch (error) {
      errors.push(`${rule.event}: ${errorText(error)}`);
    }
    if (!holds) continue;
    const assign: Record<string, unknown> = {};
    let reason: string | undefined;
    try {
      for (const [name, program] of rule.set) assign[name] = fromCel(program(ctx));
      if (rule.reason) reason = String(fromCel(rule.reason(ctx)));
    } catch (error) {
      errors.push(`${rule.event}: ${errorText(error)}`);
      continue;
    }
    if (table.rounds && counter !== 0 && !(table.rounds.counter in assign)) {
      assign[table.rounds.counter] = 0;
    }
    return {
      proposal: {
        event: rule.event,
        ...(reason !== undefined ? { facts: { reason } } : {}),
        ...(Object.keys(assign).length ? { assign } : {}),
      },
    };
  }
  if (!table.agent) return {};
  const claimed = (ctx.outputs as Record<string, unknown>).event;
  const told =
    table.rules.find((r) => r.event === claimed && r.message) ?? table.rules.find((r) => r.message);
  const reason = [
    told?.message ??
      `No event's condition held (${tableEvents(table.rules as unknown as EventRule[]).join(", ")}).`,
    ...errors,
  ].join("\n");
  if (!table.rounds) return { failure: reason };
  const sent = counter + 1;
  if (sent >= table.rounds.max) {
    return {
      proposal: {
        event: table.rounds.onExhausted,
        facts: { reason, rounds: table.rounds.max },
        assign: { [table.rounds.counter]: 0 },
      },
    };
  }
  return {
    proposal: {
      event: table.rounds.event,
      facts: { reason, round: sent + 1, rounds: table.rounds.max },
      assign: { [table.rounds.counter]: sent },
    },
  };
}

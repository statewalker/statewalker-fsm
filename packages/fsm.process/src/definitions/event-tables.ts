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
import { isPathPattern, matchesPathPattern } from "./path-patterns.ts";
import type { Proposal } from "./trigger-api.ts";
import type {
  ChartEvent,
  EventRule,
  JsonSchema,
  ProcessState,
  RoundsSpec,
  TableSpawn,
  TableWrite,
  VariableSpec,
} from "./types.ts";

// ---------------------------------------------------------------------------------------------
// The chart's shape

const RULE_FIELDS = new Set(["event", "when", "message", "reason", "set", "description"]);
const ROUNDS_FIELDS = new Set(["max", "onExhausted", "event", "counter"]);

/** The event that sends an agent back by default (a transition from the state to itself). */
export const DEFAULT_ROUNDS_EVENT = "revise";

/** The event that asks a form leaf's forms again by default (a transition the chart gets). */
export const DEFAULT_REASK_EVENT = "reask";

/** The event a table's rounds send the agent back with. */
export const roundsEventOf = (rounds: RoundsSpec) => rounds.event ?? DEFAULT_ROUNDS_EVENT;

/** The variable a table's rounds (or a form leaf's re-asks) are counted in. */
export const roundsCounterOf = (state: string, rounds?: RoundsSpec) =>
  rounds?.counter ?? `${state}_rounds`;

/** What tells a form leaf that asks again: its table, its asks, its `agent` block, its rounds. */
type TableLeaf = Pick<ProcessState, "table" | "asks" | "rounds"> & { agent?: unknown };

/** `forms.<id>.value` and `forms["<id>"].value`, as an expression's text names them. */
const FORM_VALUE =
  /\bforms\s*(?:\.\s*([A-Za-z_][\w-]*)|\[\s*(?:"([^"]+)"|'([^']+)')\s*\])\s*\.\s*value\b/g;
/** `forms.<id>` and `forms["<id>"]`, read in any way. */
const FORM_READ = /\bforms\s*(?:\.\s*([A-Za-z_][\w-]*)|\[\s*(?:"([^"]+)"|'([^']+)')\s*\])/g;

const formsNamed = (text: string, pattern: RegExp): string[] => {
  const out: string[] = [];
  for (const m of text.matchAll(pattern)) {
    const id = m[1] ?? m[2] ?? m[3];
    if (id && !out.includes(id)) out.push(id);
  }
  return out;
};

/**
 * The forms a leaf asks again when one of them is answered or declined and no rule holds: the
 * asks whose answer (`forms.<id>.value`) its rules test. Only a table leaf that is not an agent
 * state (no `agent` block) has them; otherwise none.
 */
export function reaskFormsOf(state: TableLeaf): string[] {
  if (!state.table?.length || !state.asks || state.agent !== undefined) return [];
  const asks = Object.keys(state.asks);
  const tested = new Set(state.table.flatMap((rule) => formsNamed(rule.when, FORM_VALUE)));
  return asks.filter((id) => tested.has(id));
}

/**
 * The event a table leaf sends back with: its rounds' `event`, else `reask` for a form leaf that
 * asks again ({@link reaskFormsOf}), else `revise` (an agent's send-back).
 */
export function sendBackEventOf(state: TableLeaf): string {
  if (state.rounds?.event) return state.rounds.event;
  return reaskFormsOf(state).length ? DEFAULT_REASK_EVENT : DEFAULT_ROUNDS_EVENT;
}

/**
 * Why a form is asked again, as its next opening shows it: the `message` of the first rule that
 * tests the form and has one, else the first rule testing it, as "The answer did not satisfy: …".
 */
export function reaskReasonOf(table: readonly EventRule[], form: string): string {
  const testing = table.filter((rule) => formsNamed(rule.when, FORM_READ).includes(form));
  const told = testing.find((rule) => rule.message);
  if (told?.message) return told.message;
  const first = testing[0] ?? table[0];
  return `The answer did not satisfy: ${first?.when ?? "no rule"}`;
}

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
export function tableFires(state: TableLeaf): string[] {
  const out = tableEvents(state.table ?? []);
  const sent = state.rounds || reaskFormsOf(state).length ? [sendBackEventOf(state)] : [];
  if (state.rounds) sent.push(state.rounds.onExhausted);
  for (const e of sent) if (!out.includes(e)) out.push(e);
  return out;
}

/** Why a trigger form leaf's form is asked again: its re-opened form names it. */
export const TRIGGER_REASK_REASON = "The answer was not accepted.";

/**
 * A trigger form leaf's re-ask (opt-in): a leaf with `asks`, no events table and no `agent`
 * block, whose parent routes its re-ask event (`reask`, or its `rounds.event`) back to itself.
 * Once its forms are answered or declined, none still open, and its trigger proposed nothing,
 * the engine proposes the event, counted in `<State>_rounds` as a table's re-ask is.
 */
export type TriggerReask = {
  event: string;
  forms: string[];
  counter: string;
  reason: string;
  rounds?: { max: number; onExhausted: string };
};

/** The re-ask a trigger form leaf opts into by its self-transition, or undefined. */
export function triggerReaskOf(
  state: TableLeaf & Pick<ProcessState, "key">,
  transitions: ReadonlyArray<readonly unknown[]> | undefined,
  agent = false,
): TriggerReask | undefined {
  if (state.table || agent || state.agent !== undefined) return undefined;
  const forms = Object.keys(state.asks ?? {});
  if (!forms.length) return undefined;
  const event = state.rounds?.event ?? DEFAULT_REASK_EVENT;
  const routed = (transitions ?? []).some(
    (t) => t[0] === state.key && t[1] === event && t[2] === state.key,
  );
  if (!routed) return undefined;
  const rounds = state.rounds;
  return {
    event,
    forms,
    counter: roundsCounterOf(state.key, rounds),
    reason: TRIGGER_REASK_REASON,
    ...(rounds && typeof rounds.max === "number" && typeof rounds.onExhausted === "string"
      ? { rounds: { max: rounds.max, onExhausted: rounds.onExhausted } }
      : {}),
  };
}

/**
 * What a trigger form leaf's re-ask adds to its trigger's result: a proposal of another event
 * resets the counter; no proposal, every form closed and one answered or declined, proposes the
 * re-ask (or, its rounds spent, `onExhausted`). `statuses` are the forms' statuses ("none" when
 * not opened); `counter` the re-asks so far.
 */
export function triggerReaskOutcome(
  reask: TriggerReask,
  proposal: Proposal | undefined,
  statuses: Record<string, string | undefined>,
  counter: number,
): Proposal | undefined {
  if (proposal) {
    if (
      counter === 0 ||
      proposal.event === reask.event ||
      (proposal.assign && reask.counter in proposal.assign)
    ) {
      return proposal;
    }
    return { ...proposal, assign: { ...(proposal.assign ?? {}), [reask.counter]: 0 } };
  }
  const status = (id: string) => statuses[id] ?? "none";
  if (reask.forms.some((id) => PENDING.has(status(id)))) return undefined;
  const form = reask.forms.find((id) => REASKED.has(status(id)));
  if (!form) return undefined;
  const sent = counter + 1;
  if (reask.rounds && sent >= reask.rounds.max) {
    return {
      event: reask.rounds.onExhausted,
      facts: { reason: reask.reason, form, rounds: reask.rounds.max },
      assign: { [reask.counter]: 0 },
    };
  }
  return {
    event: reask.event,
    facts: {
      reason: reask.reason,
      form,
      round: sent + 1,
      ...(reask.rounds ? { rounds: reask.rounds.max } : {}),
    },
    assign: { [reask.counter]: sent },
  };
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

const SPAWN_FIELDS = new Set(["forEach", "key", "process", "parameters", "skipIf", "into"]);
const WRITE_FIELDS = new Set(["path", "content", "when", "shared"]);

const isStringMap = (v: unknown) =>
  typeof v === "object" &&
  v !== null &&
  !Array.isArray(v) &&
  Object.entries(v).every(([k, x]) => !!k && typeof x === "string");

/** A table leaf's `spawn`, well formed, or why it is not. */
export function normalizeTableSpawn(raw: unknown): { value?: TableSpawn; problem?: string } {
  const shape = "'spawn' must be { forEach, key, process, parameters?, skipIf?, into? }";
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { problem: shape };
  const r = raw as Record<string, unknown>;
  const unknown = Object.keys(r).find((k) => !SPAWN_FIELDS.has(k));
  if (unknown) return { problem: `'spawn' has an unknown field "${unknown}"` };
  for (const field of ["forEach", "key", "process"] as const) {
    if (typeof r[field] !== "string" || !(r[field] as string).trim()) {
      return { problem: `'spawn.${field}' must be a non-empty string` };
    }
  }
  for (const field of ["skipIf", "into"] as const) {
    if (r[field] !== undefined && (typeof r[field] !== "string" || !(r[field] as string).trim())) {
      return { problem: `'spawn.${field}' must be a non-empty string` };
    }
  }
  if (r.parameters !== undefined && !isStringMap(r.parameters)) {
    return { problem: "'spawn.parameters' must be { <parameter>: <expression> }" };
  }
  const value: TableSpawn = {
    forEach: r.forEach as string,
    key: r.key as string,
    process: r.process as string,
  };
  if (r.parameters !== undefined)
    value.parameters = { ...(r.parameters as Record<string, string>) };
  if (r.skipIf !== undefined) value.skipIf = r.skipIf as string;
  if (r.into !== undefined) value.into = r.into as string;
  return { value };
}

/** A table leaf's `write` list, well formed, or why it is not. */
export function normalizeTableWrites(raw: unknown): { value?: TableWrite[]; problem?: string } {
  if (!Array.isArray(raw)) {
    return { problem: "'write' must be a list of { path, content, when?, shared? }" };
  }
  const value: TableWrite[] = [];
  for (const [i, entry] of raw.entries()) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      return { problem: `write[${i}] must be an object { path, content, when?, shared? }` };
    }
    const e = entry as Record<string, unknown>;
    const unknown = Object.keys(e).find((k) => !WRITE_FIELDS.has(k));
    if (unknown) return { problem: `write[${i}] has an unknown field "${unknown}"` };
    for (const field of ["path", "content"] as const) {
      if (typeof e[field] !== "string" || !(e[field] as string).trim()) {
        return { problem: `write[${i}].${field} must be a non-empty string (an expression)` };
      }
    }
    if (e.when !== undefined && (typeof e.when !== "string" || !e.when.trim())) {
      return { problem: `write[${i}].when must be a non-empty string (an expression)` };
    }
    if (e.shared !== undefined && typeof e.shared !== "boolean") {
      return { problem: `write[${i}].shared must be true or false` };
    }
    const w: TableWrite = { path: e.path as string, content: e.content as string };
    if (e.when !== undefined) w.when = e.when as string;
    if (e.shared === true) w.shared = true;
    value.push(w);
  }
  return { value };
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
  join: {
    signature: "join(list<dyn>, string): string",
    description: "the items as text (numbers and booleans written out), the separator between",
  },
  slug: {
    signature: "slug(string): string",
    description: "normalize(s) with its spaces as hyphens: a name usable in a key or a path",
  },
  sortBy: {
    signature: "list<dyn>.sortBy(string): list<dyn>",
    description:
      'the list sorted by the field its argument names (a dotted path; "" sorts the items themselves), stable, absent values last',
  },
};

/** Text for a value an interpolation or `join` writes: strings as they are, numbers written out. */
export function celText(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "bigint" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return JSON.stringify(fromCel(value));
}

/** `field` (a dotted path) of `item`; the item itself for "". */
function fieldOf(item: unknown, field: string): unknown {
  if (!field) return item;
  let value: unknown = item;
  for (const part of field.split(".")) {
    if (value instanceof Map) value = value.get(part);
    else if (typeof value === "object" && value !== null) {
      value = (value as Record<string, unknown>)[part];
    } else return undefined;
  }
  return value;
}

/** Orders two values: numbers (int or double) by value, anything else by its text. */
function compareValues(a: unknown, b: unknown): number {
  const absent = (v: unknown) => v === undefined || v === null;
  if (absent(a) || absent(b)) return absent(a) ? (absent(b) ? 0 : 1) : -1;
  const numeric = (v: unknown) => typeof v === "bigint" || typeof v === "number";
  if (numeric(a) && numeric(b)) {
    const x = Number(a);
    const y = Number(b);
    return x < y ? -1 : x > y ? 1 : 0;
  }
  const x = celText(a);
  const y = celText(b);
  return x < y ? -1 : x > y ? 1 : 0;
}

/** A list sorted by a field, stably. */
export function sortListBy(list: readonly unknown[], field: string): unknown[] {
  return list
    .map((item, i) => ({ item, i, key: fieldOf(item, field) }))
    .sort((a, b) => compareValues(a.key, b.key) || a.i - b.i)
    .map((e) => e.item);
}

const HANDLERS: Record<string, (...args: never[]) => unknown> = {
  normalize: (s: string) => normalizeText(s),
  containsLoose: (a: string, b: string) => normalizeText(a).includes(normalizeText(b)),
  parse: (s: string) => JSON.parse(s),
  lines: (s: string) => textLines(s),
  hasHeading: (t: string, h: string) => hasMarkdownHeading(t, h),
  trim: (s: string) => s.trim(),
  join: (list: unknown[], separator: string) => list.map(celText).join(separator),
  slug: (s: string) => normalizeText(s).replace(/ /g, "-"),
  sortBy: (list: unknown[], field: string) => sortListBy(list, field),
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
  "shared",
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
  /** The literal paths of `shared["<path>"]`; `*` when one is computed. */
  shared: Set<string>;
};

export function emptyReads(): ExpressionReads {
  return {
    roots: new Set(),
    vars: new Set(),
    params: new Set(),
    files: new Set(),
    shared: new Set(),
  };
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
    if (root === "shared") reads.shared.add(name ?? "*");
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
        named(root, root === "files" || root === "shared" ? undefined : field);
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

/**
 * The syntax tree of a CEL expression in a table's language (its functions known), unchecked;
 * undefined when it does not parse. What reads what (definitions/scopes.ts) walks it.
 */
export function parseExpression(source: string): ASTNode | undefined {
  try {
    return baseEnvironment().parse(source).ast;
  } catch {
    return undefined;
  }
}

/**
 * Whether `node` reads a shared file by a computed path: `shared[<not a literal>]`, or
 * `<not a literal> in shared`. A literal path (`shared["a.md"]`, `"a.md" in shared`) is not.
 */
export function computedSharedRead(node: ASTNode): boolean {
  const isShared = (n: unknown) => isNode(n) && n.op === "id" && n.args === "shared";
  const literal = (n: unknown) => isNode(n) && n.op === "value" && typeof n.args === "string";
  const walk = (n: unknown): boolean => {
    if (Array.isArray(n)) return n.some(walk);
    if (!isNode(n)) return false;
    if (n.op === "[]" || n.op === "[?]") {
      const [target, index] = n.args as [ASTNode, ASTNode];
      if (isShared(target) && !literal(index)) return true;
    }
    if (n.op === "in") {
      const [left, right] = n.args as [ASTNode, ASTNode];
      if (isShared(right) && !literal(left)) return true;
    }
    if (n.op === "value" || n.op === "id") return false;
    return walk(n.args as unknown);
  };
  return walk(node);
}

// ---------------------------------------------------------------------------------------------
// Templates: texts with `${<cel>}` interpolations

/** Whether a text has an interpolation (`${`, not `$${`). */
export function hasInterpolation(text: string): boolean {
  return /(^|[^$])\$\{/.test(text);
}

/**
 * A text with `${<cel>}` interpolations as its parts: literal text and the expressions, or why it
 * does not parse (an interpolation without its `}`). `$${` is a literal `${`. An expression ends
 * at the `}` that closes it, outside its strings and its own braces (a map literal).
 */
export function parseTemplate(text: string): Array<string | { expression: string }> | string {
  const parts: Array<string | { expression: string }> = [];
  let literal = "";
  let i = 0;
  while (i < text.length) {
    if (text.startsWith("$${", i)) {
      literal += "${";
      i += 3;
      continue;
    }
    if (!text.startsWith("${", i)) {
      literal += text[i++];
      continue;
    }
    let j = i + 2;
    let depth = 0;
    let quote: string | undefined;
    for (; j < text.length; j++) {
      const c = text[j];
      if (quote) {
        if (c === "\\") j++;
        else if (text.startsWith(quote, j)) {
          j += quote.length - 1;
          quote = undefined;
        }
        continue;
      }
      if (c === '"' || c === "'") {
        quote = text.startsWith(c.repeat(3), j) ? c.repeat(3) : c;
        j += quote.length - 1;
      } else if (c === "{") depth++;
      else if (c === "}") {
        if (depth === 0) break;
        depth--;
      }
    }
    if (j >= text.length) return `the interpolation at ${i} has no closing }`;
    const expression = text.slice(i + 2, j).trim();
    if (!expression) return `the interpolation at ${i} is empty`;
    if (literal) parts.push(literal);
    literal = "";
    parts.push({ expression });
    i = j + 1;
  }
  if (literal) parts.push(literal);
  return parts;
}

/** Whether values of a CEL type are written as text by an interpolation. */
function textual(type: string): boolean {
  return !/^(list|map|bytes|\$)/.test(type);
}

/** The string a parsed expression is, when it is a string literal. */
function literalString(parsed: ParseResult): string | undefined {
  const ast = parsed.ast as { op?: string; args?: unknown };
  return ast.op === "value" && typeof ast.args === "string" ? ast.args : undefined;
}

/** A compiled template's text over a context. */
export function renderTemplate(parts: CompiledTemplate, ctx: Record<string, unknown>): string {
  return parts.map((p) => (typeof p === "string" ? p : celText(p(ctx)))).join("");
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
  /**
   * A form leaf's re-ask (not an agent state): when one of `forms` is answered or declined, no
   * form of the leaf is open and no rule holds, the leaf is entered again by `event` (its forms
   * open anew), with the form's reason, counted in `counter`; `rounds` bound it.
   */
  reask?: { event: string; forms: string[]; reasons: Record<string, string>; counter: string };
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
  /** What the engine does on entry when the leaf has no handler: its forms, spawns, writes. */
  entry: CompiledEntry;
};

/** A text with `${<cel>}` interpolations, compiled: literal parts and expressions. */
export type CompiledTemplate = Array<string | ParseResult>;

/** A table leaf's entry actions, compiled. */
export type CompiledEntry = {
  /** The forms it opens, each with its interpolated message and field descriptions, its defaults. */
  forms: Array<{
    id: string;
    message?: CompiledTemplate;
    fields: Array<[string, CompiledTemplate]>;
    defaults: Array<[string, ParseResult]>;
  }>;
  spawn?: {
    forEach: ParseResult;
    key: ParseResult;
    process: string;
    parameters: Array<[string, ParseResult]>;
    skipIf?: ParseResult;
    into?: string;
  };
  writes: Array<{
    path: ParseResult;
    content: ParseResult;
    when?: ParseResult;
    shared: boolean;
  }>;
  /** Whether the entry reads anything (the watches an entry evaluation reads). */
  roots: Set<TableRoot>;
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
  /** The CEL types of the spawn's parameters, by name (B2 checks them against the child's). */
  spawnTypes?: Record<string, string>;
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
  const spawnTypes: Record<string, string> = {};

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
  register("state", { visit: "int", enteredAt: "int", key: "string", reason: "string" }, "");
  register("constants", undefined, "map<string, dyn>");

  register("shared", undefined, "map<string, string>");

  const reads = emptyReads();
  const entryReads = emptyReads();
  let unparsed = false;
  const compile = (
    where: string,
    src: string,
    expected?: string,
    options: { env?: Environment; into?: ExpressionReads; text?: boolean } = {},
  ): ParseResult | undefined => {
    let parsed: ParseResult;
    try {
      parsed = (options.env ?? env).parse(src);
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
    } else if (options.text && checked.type && !textual(checked.type)) {
      problems.push({
        where,
        message: `is of type ${checked.type}, which is not written as text (a string, a number, a bool)`,
      });
    }
    collectReads(parsed.ast, options.into ?? reads);
    // A rule's expression: the engine watches what it reads, so a shared file named by a
    // computed path (`shared["sections/" + id + ".md"]`) has no key to watch.
    if (!options.into && computedSharedRead(parsed.ast)) {
      problems.push({
        where,
        message:
          "reads shared[...] by a computed path, which a rule cannot watch: read it in a write or a spawn (on entry), or name a literal path",
      });
    }
    return parsed;
  };
  const template = (where: string, text: string): CompiledTemplate | undefined => {
    const parts = parseTemplate(text);
    if (typeof parts === "string") {
      problems.push({ where, message: parts });
      return undefined;
    }
    const out: CompiledTemplate = [];
    for (const part of parts) {
      if (typeof part === "string") out.push(part);
      else {
        const parsed = compile(where, part.expression, undefined, {
          into: entryReads,
          text: true,
        });
        if (parsed) out.push(parsed);
      }
    }
    return out;
  };

  // The entry: the forms' texts and defaults, the spawn, the writes.
  function compileEntry(): CompiledEntry {
    const out: CompiledEntry = { forms: [], writes: [], roots: entryReads.roots };
    for (const [id, ask] of Object.entries(asks)) {
      const spec = ask as {
        message?: unknown;
        defaults?: Record<string, string>;
        schema?: JsonSchema;
      };
      const form: CompiledEntry["forms"][number] = { id, fields: [], defaults: [] };
      if (typeof spec.message === "string" && hasInterpolation(spec.message)) {
        form.message = template(`asks.${id}.message`, spec.message);
      }
      const props = spec.schema?.properties ?? {};
      for (const [field, prop] of Object.entries(props)) {
        const description = prop?.description;
        if (typeof description === "string" && hasInterpolation(description)) {
          const t = template(`asks.${id}.schema.properties.${field}.description`, description);
          if (t) form.fields.push([field, t]);
        }
      }
      for (const [field, src] of Object.entries(spec.defaults ?? {})) {
        const where = `asks.${id}.defaults.${field}`;
        const prop = props[field];
        if (spec.schema?.properties && !prop) {
          problems.push({ where, message: `"${field}" is not a field of the form ${id}` });
          continue;
        }
        const expected = prop ? typeName(celTypeOf(prop)) : undefined;
        const parsed = compile(where, src, expected, { into: entryReads });
        if (parsed) form.defaults.push([field, parsed]);
      }
      if (form.message || form.fields.length || form.defaults.length) out.forms.push(form);
    }
    const spawn = state.spawn;
    if (spawn) {
      const itemEnv = env.clone();
      itemEnv.registerVariable("item", "dyn");
      itemEnv.registerVariable("index", "int");
      const opts = { env: itemEnv, into: entryReads };
      const forEach = compile("spawn.forEach", spawn.forEach, "list<dyn>", { into: entryReads });
      const key = compile("spawn.key", spawn.key, "string", opts);
      const skipIf = spawn.skipIf ? compile("spawn.skipIf", spawn.skipIf, "bool", opts) : undefined;
      const parameters: Array<[string, ParseResult]> = [];
      for (const [name, src] of Object.entries(spawn.parameters ?? {})) {
        const parsed = compile(`spawn.parameters.${name}`, src, undefined, opts);
        if (parsed) {
          parameters.push([name, parsed]);
          const checked = parsed.check();
          if (checked.valid && checked.type) spawnTypes[name] = checked.type;
        }
      }
      if (agent) {
        problems.push({
          where: "spawn",
          message: `"${state.key}" is an agent state: its agent does its work, not a declared spawn`,
        });
      }
      if (!(state.spawns ?? []).some((s) => s.process === spawn.process)) {
        problems.push({
          where: "spawn.process",
          message: `"${spawn.process}" is not a process ${state.key} declares in its spawns (declared: ${(state.spawns ?? []).map((s) => s.process).join(", ") || "none"})`,
        });
      }
      if (spawn.into !== undefined && outputSpecs.some((v) => v.name === spawn.into) && agent) {
        problems.push({
          where: "spawn.into",
          message: `"${spawn.into}" is an output of the agent`,
        });
      }
      if (forEach && key) {
        out.spawn = {
          forEach,
          key,
          process: spawn.process,
          parameters,
          ...(skipIf ? { skipIf } : {}),
          ...(spawn.into ? { into: spawn.into } : {}),
        };
      }
    }
    const outputFiles = ((state.outputs?.files ?? []) as Array<{ path?: unknown }>)
      .map((f) => f?.path)
      .filter((p): p is string => typeof p === "string");
    const written = new Set<string>();
    (state.write ?? []).forEach((w, i) => {
      const path = compile(`write[${i}].path`, w.path, "string", { into: entryReads });
      const content = compile(`write[${i}].content`, w.content, "string", { into: entryReads });
      const when = w.when
        ? compile(`write[${i}].when`, w.when, "bool", { into: entryReads })
        : undefined;
      const literal = path ? literalString(path) : undefined;
      if (!w.shared) {
        if (literal !== undefined) {
          if (!outputFiles.some((p) => matchesPathPattern(p, literal))) {
            problems.push({
              where: `write[${i}].path`,
              message: `"${literal}" is not a declared output file of ${state.key} (declared: ${outputFiles.join(", ") || "none"})`,
            });
          }
          written.add(stripSlash(literal));
        } else if (!outputFiles.some(isPathPattern)) {
          problems.push({
            where: `write[${i}].path`,
            message: `a computed path needs a declared output pattern (outputs.files with a wildcard); ${state.key} declares ${outputFiles.join(", ") || "none"}`,
          });
        }
      }
      if (path && content) {
        out.writes.push({ path, content, ...(when ? { when } : {}), shared: !!w.shared });
      }
    });
    if (state.write) {
      if (agent) {
        problems.push({
          where: "write",
          message: `"${state.key}" is an agent state: its agent writes its outputs`,
        });
      }
      for (const p of outputFiles) {
        if (isPathPattern(p) || written.has(stripSlash(p))) continue;
        problems.push({
          where: "write",
          message: `the declared output file "${p}" is not written: add a write with the path "${p}"`,
        });
      }
    }
    return out;
  }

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
  const entry = compileEntry();
  for (const path of entryReads.files) {
    if (!files.includes(stripSlash(path))) {
      problems.push({
        where: "entry",
        message: `files[${JSON.stringify(path)}] is not a declared input or output file of ${state.key} (declared: ${files.join(", ") || "none"})`,
      });
    }
  }
  if (unparsed) return { problems, spawnTypes };

  const rounds = state.rounds
    ? {
        max: state.rounds.max,
        onExhausted: state.rounds.onExhausted,
        event: sendBackEventOf(state),
        counter: roundsCounterOf(state.key, state.rounds),
      }
    : undefined;
  const reaskForms = agent ? [] : reaskFormsOf(state);
  const reask = reaskForms.length
    ? {
        event: sendBackEventOf(state),
        forms: reaskForms,
        reasons: Object.fromEntries(
          reaskForms.map((id) => [id, reaskReasonOf(state.table ?? [], id)]),
        ),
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
  if (reask) varKeys.add(reask.counter);
  if (dynamicVars || reads.params.has("*")) watch.add(dataKey("var", "*"));
  else for (const name of varKeys) watch.add(dataKey("var", name));
  for (const id of Object.keys(asks)) watch.add(dataKey("form", id));
  if (reads.roots.has("files")) for (const path of files) watch.add(dataKey("file", path));
  if (reads.roots.has("children")) watch.add(dataKey("job", "*"));
  if (reads.roots.has("shared")) {
    if (reads.shared.has("*")) watch.add(dataKey("shared", "*"));
    else for (const path of reads.shared) watch.add(dataKey("shared", path));
  }

  return {
    table: {
      state: state.key,
      agent,
      rules,
      ...(rounds ? { rounds } : {}),
      ...(reask ? { reask } : {}),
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
      entry,
    },
    problems,
    spawnTypes,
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
  /**
   * `reason`: why the state was entered, on its first visit (the entering step's reason), else
   * how its previous visit ended (a re-ask's reason, a send-back's); "" when none.
   */
  state: { visit: number; enteredAt: number; key: string; reason?: string };
  /**
   * The run's shared data, read-only, by path (`shared["sections/a.md"]`): the text of each file
   * the expressions name. {@link evaluateWithShared} fills it with what they read.
   */
  shared?: Record<string, string>;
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
      reason: data.state.reason ?? "",
    },
    constants: toCel(table.constants),
    shared: data.shared ?? {},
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
  const counterName = table.rounds?.counter ?? table.reask?.counter;
  const counter = counterName ? Number(data.vars[counterName] ?? 0) || 0 : 0;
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
    if (counterName && counter !== 0 && !(counterName in assign)) assign[counterName] = 0;
    return {
      proposal: {
        event: rule.event,
        ...(reason !== undefined ? { facts: { reason } } : {}),
        ...(Object.keys(assign).length ? { assign } : {}),
      },
    };
  }
  if (!table.agent) return table.reask ? reaskOutcome(table, data, counter) : {};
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

/** The statuses of a form that is closed by its answerer: what a re-ask answers. */
const REASKED = new Set(["answered", "declined"]);
/** The statuses of a form not closed yet: the leaf waits. */
const PENDING = new Set(["none", "open"]);

/**
 * A form leaf where no rule holds: once a form it asks again is answered or declined and none of
 * its forms is still open, the leaf is entered again (`reask.event`) with that form's reason, the
 * re-asks counted; with `rounds`, `onExhausted` fires once `max` askings satisfied no rule.
 */
function reaskOutcome(table: CompiledTable, data: TableData, counter: number): TableOutcome {
  const reask = table.reask;
  if (!reask) return {};
  const status = (id: string) => data.forms[id]?.status ?? "none";
  if (table.asks.some((id) => PENDING.has(status(id)))) return {};
  const form = reask.forms.find((id) => REASKED.has(status(id)));
  if (!form) return {};
  const reason = reask.reasons[form];
  const sent = counter + 1;
  if (table.rounds && sent >= table.rounds.max) {
    return {
      proposal: {
        event: table.rounds.onExhausted,
        facts: { reason, form, rounds: table.rounds.max },
        assign: { [reask.counter]: 0 },
      },
    };
  }
  return {
    proposal: {
      event: reask.event,
      facts: {
        reason,
        form,
        round: sent + 1,
        ...(table.rounds ? { rounds: table.rounds.max } : {}),
      },
      assign: { [reask.counter]: sent },
    },
  };
}

// ---------------------------------------------------------------------------------------------
// Shared data, read lazily

/** The most rounds {@link evaluateWithShared} reads more shared files in. */
const SHARED_ROUNDS = 64;

/**
 * Runs `evaluate` over `data` with `shared` holding the shared files its expressions name: a
 * view that records each path asked and not read yet; the paths are read (`read`) and the
 * evaluation runs again, until it asks for nothing new. Expressions are pure, so the last run
 * sees every file it reads; a path that names no file is absent (`"p" in shared` is false).
 * Listing the shared data (`size(shared)`, a comprehension over it) sees only the files read.
 */
export async function evaluateWithShared<T>(
  data: TableData,
  read: (path: string) => Promise<string | undefined> | string | undefined,
  evaluate: (data: TableData) => T,
): Promise<T> {
  const known = new Map<string, string | undefined>(Object.entries(data.shared ?? {}));
  for (let round = 0; ; round++) {
    const asked = new Set<string>();
    const view = sharedView(known, asked);
    const result = evaluate({ ...data, shared: view });
    if (!asked.size || round >= SHARED_ROUNDS) return result;
    for (const path of asked) {
      const value = await read(path.replace(/^\/+/, ""));
      known.set(path, typeof value === "string" ? value : undefined);
    }
  }
}

/** A read-only map of shared files by path that records the paths it is asked and lacks. */
function sharedView(
  known: Map<string, string | undefined>,
  asked: Set<string>,
): Record<string, string> {
  const lookup = (key: string | symbol) => {
    if (typeof key !== "string") return undefined;
    if (!known.has(key)) asked.add(key);
    return known.get(key);
  };
  return new Proxy({} as Record<string, string>, {
    get: (_, key) => (key === "constructor" ? Object : lookup(key)),
    has: (_, key) => lookup(key) !== undefined,
    getOwnPropertyDescriptor: (_, key) => {
      const value = lookup(key);
      return value === undefined
        ? undefined
        : { value, enumerable: true, configurable: true, writable: false };
    },
    ownKeys: () => [...known].filter(([, v]) => v !== undefined).map(([k]) => k),
    getPrototypeOf: () => Object.prototype,
    set: () => false,
    defineProperty: () => false,
    deleteProperty: () => false,
  });
}

// ---------------------------------------------------------------------------------------------
// The entry of a table leaf without a handler

/** What a table leaf does on entry: the forms it opens, the children it spawns, the files it writes. */
export type EntryPlan = {
  forms: Array<{
    id: string;
    /** The message, interpolated (absent: the chart's). */
    message?: string;
    /** Field descriptions, interpolated. */
    fields: Record<string, string>;
    /** Initial values from `defaults`. */
    defaults?: Record<string, unknown>;
  }>;
  spawns: Array<{ key: string; process: string; parameters: Record<string, unknown> }>;
  /** The variable the spawns' keys go into. */
  into?: string;
  writes: Array<{ path: string; content: string; shared: boolean }>;
  /** Why the entry cannot be done (an expression that fails): the visit fails. */
  problems: string[];
};

/**
 * Evaluates a table leaf's entry over one evaluation's data: its forms' texts and defaults, one
 * spawn per item of `spawn.forEach` (but those `skipIf` holds for), the writes whose `when` holds.
 */
export function evaluateEntry(table: CompiledTable, data: TableData): EntryPlan {
  const ctx = tableContext(table, data);
  const plan: EntryPlan = { forms: [], spawns: [], writes: [], problems: [] };
  const attempt = <T>(where: string, f: () => T): T | undefined => {
    try {
      return f();
    } catch (error) {
      plan.problems.push(`${where}: ${errorText(error)}`);
      return undefined;
    }
  };
  for (const form of table.entry.forms) {
    const out: EntryPlan["forms"][number] = { id: form.id, fields: {} };
    if (form.message) {
      const text = attempt(`asks.${form.id}.message`, () =>
        renderTemplate(form.message ?? [], ctx),
      );
      if (text !== undefined) out.message = text;
    }
    for (const [field, parts] of form.fields) {
      const where = `asks.${form.id}.schema.properties.${field}.description`;
      const text = attempt(where, () => renderTemplate(parts, ctx));
      if (text !== undefined) out.fields[field] = text;
    }
    if (form.defaults.length) {
      const defaults: Record<string, unknown> = {};
      for (const [field, program] of form.defaults) {
        const value = attempt(`asks.${form.id}.defaults.${field}`, () => fromCel(program(ctx)));
        if (value !== undefined && value !== null) defaults[field] = value;
      }
      out.defaults = defaults;
    }
    plan.forms.push(out);
  }
  const spawn = table.entry.spawn;
  if (spawn) {
    if (spawn.into) plan.into = spawn.into;
    const items: unknown = attempt("spawn.forEach", () => spawn.forEach(ctx));
    if (items !== undefined && !Array.isArray(items)) {
      plan.problems.push(`spawn.forEach: gave ${celText(items)}, not a list`);
    } else if (items) {
      const keys = new Set<string>();
      (items as unknown[]).forEach((item, i) => {
        const itemCtx = { ...ctx, item, index: BigInt(i) };
        const at = `spawn (item ${i})`;
        if (spawn.skipIf) {
          const skip = attempt(`${at}.skipIf`, () => spawn.skipIf?.(itemCtx));
          if (skip === undefined) return;
          if (typeof skip !== "boolean") {
            plan.problems.push(`${at}.skipIf: gave ${celText(skip)}, not a bool`);
            return;
          }
          if (skip) return;
        }
        const key = attempt(`${at}.key`, () => spawn.key(itemCtx));
        if (key === undefined) return;
        if (typeof key !== "string" || !key) {
          plan.problems.push(`${at}.key: gave ${celText(key)}, not a key`);
          return;
        }
        if (keys.has(key)) {
          plan.problems.push(`${at}.key: "${key}" is the key of an earlier item`);
          return;
        }
        keys.add(key);
        const parameters: Record<string, unknown> = {};
        for (const [name, program] of spawn.parameters) {
          const value = attempt(`${at}.parameters.${name}`, () => fromCel(program(itemCtx)));
          if (value !== undefined) parameters[name] = value;
        }
        plan.spawns.push({ key, process: spawn.process, parameters });
      });
    }
  }
  table.entry.writes.forEach((write, i) => {
    if (write.when) {
      const holds = attempt(`write[${i}].when`, () => write.when?.(ctx));
      if (holds !== true) {
        if (holds !== undefined && holds !== false) {
          plan.problems.push(`write[${i}].when: gave ${celText(holds)}, not a bool`);
        }
        return;
      }
    }
    const path = attempt(`write[${i}].path`, () => write.path(ctx));
    const content = attempt(`write[${i}].content`, () => write.content(ctx));
    if (path === undefined || content === undefined) return;
    if (typeof path !== "string" || !path.trim()) {
      plan.problems.push(`write[${i}].path: gave ${celText(path)}, not a path`);
      return;
    }
    plan.writes.push({
      path: path.replace(/^\/+/, ""),
      content: celText(content),
      shared: write.shared,
    });
  });
  return plan;
}

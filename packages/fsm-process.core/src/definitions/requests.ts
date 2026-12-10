// Input requests as a chart declares them: a state's `asks`. Each one is an envelope's static part
// (kind, message, answer schema, default, addressee); the engine adds the rest when the state asks.
// The answer schema is the subset of JSON Schema both Claude structured outputs and MCP
// elicitation accept: a flat object of string, number, integer and boolean properties.
import { checkSchema } from "./schema.ts";
import { durationHint, parseDuration } from "./timers.ts";
import type { JsonSchema } from "./types.ts";

/** The request kinds this engine runs (files and edit-document come later). */
export const REQUEST_KINDS = ["questions", "approval", "choice"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

/** The request kinds decided for the engine that this version does not run yet. */
const LATER_KINDS = ["files", "edit-document"];

/** Who may answer: a person, an answerer agent or the autopilot. */
export const ANSWERER_KINDS = ["person", "agent", "autopilot"] as const;
export type AnswererKind = (typeof ANSWERER_KINDS)[number];

/** Whom a request is addressed to: answerer kinds (any when absent) and roles (one must hold). */
export type Addressee = { kinds?: AnswererKind[]; roles?: string[] };

/** A property of an answer schema. */
export type AnswerProperty = {
  type: "string" | "number" | "integer" | "boolean";
  title?: string;
  description?: string;
  /** Strings only. */
  enum?: string[];
  format?: "uri" | "email" | "date" | "date-time";
  minLength?: number;
  maxLength?: number;
  minimum?: number;
  maximum?: number;
  default?: unknown;
};

/** The JSON Schema of an answer's value. */
export type AnswerSchema = {
  type: "object";
  properties: Record<string, AnswerProperty>;
  required?: string[];
  title?: string;
  description?: string;
};

export type ChoiceOption = { value: string; label: string };

/** An input request a state declares (`asks` in the chart), with its answer schema resolved. */
export type AskSpec = {
  kind: RequestKind;
  message: string;
  schema: AnswerSchema;
  default?: Record<string, unknown>;
  addressee?: Addressee;
  /** A choice's options. */
  options?: ChoiceOption[];
  /** A choice that also takes free text: the value `other` with the text in `other`. */
  other?: boolean;
  /** How long the request stays open (a duration from when it is asked). */
  deadline?: string;
  /** What its deadline does: expire the request, or answer it with its default. */
  onExpiry?: OnExpiry;
};

/** What a request's deadline does when it passes. */
export type OnExpiry = "expire" | "default";

/** The problems of a request's `deadline` and `onExpiry`; `onExpiry` defaults to `expire`. */
function deadlineProblems(raw: Record<string, unknown>): string[] {
  const problems: string[] = [];
  if (raw.deadline !== undefined && parseDuration(raw.deadline) === undefined) {
    problems.push(`the deadline ${JSON.stringify(raw.deadline)} is not a duration ${durationHint}`);
  }
  if (raw.onExpiry === undefined) return problems;
  if (raw.onExpiry !== "expire" && raw.onExpiry !== "default") {
    problems.push('onExpiry is "expire" or "default"');
  } else if (raw.deadline === undefined) problems.push("onExpiry needs a deadline");
  else if (raw.onExpiry === "default" && raw.default === undefined) {
    problems.push('onExpiry "default" needs a default');
  }
  return problems;
}

/** The value of a choice's `choice` that stands for free text. */
export const OTHER_CHOICE = "other";

const PROPERTY_KEYS = new Set([
  "type",
  "title",
  "description",
  "enum",
  "format",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "default",
]);
const SCHEMA_KEYS = new Set(["type", "properties", "required", "title", "description"]);
const FORMATS = new Set(["uri", "email", "date", "date-time"]);
const ID = /^[A-Za-z_][A-Za-z0-9_-]*$/;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Why `schema` is not an answer schema in the subset; empty when it is. */
export function answerSchemaProblems(schema: unknown): string[] {
  if (!isObject(schema) || schema.type !== "object" || !isObject(schema.properties)) {
    return ["the schema must be an object schema with properties"];
  }
  const problems: string[] = [];
  for (const key of Object.keys(schema)) {
    if (!SCHEMA_KEYS.has(key)) problems.push(`the schema keyword "${key}" is not in the subset`);
  }
  for (const [name, raw] of Object.entries(schema.properties)) {
    if (!isObject(raw)) {
      problems.push(`${name}: must be a schema`);
      continue;
    }
    const type = raw.type;
    if (type !== "string" && type !== "number" && type !== "integer" && type !== "boolean") {
      problems.push(`${name}: the type must be string, number, integer or boolean`);
      continue;
    }
    for (const key of Object.keys(raw)) {
      if (!PROPERTY_KEYS.has(key))
        problems.push(`${name}: the keyword "${key}" is not in the subset`);
    }
    if (raw.enum !== undefined) {
      const ok =
        type === "string" &&
        Array.isArray(raw.enum) &&
        raw.enum.length > 0 &&
        raw.enum.every((v) => typeof v === "string");
      if (!ok) problems.push(`${name}: an enum lists strings, on a string property`);
    }
    if (raw.format !== undefined && (type !== "string" || !FORMATS.has(raw.format as string))) {
      problems.push(`${name}: the format must be uri, email, date or date-time, on a string`);
    }
    for (const key of ["minLength", "maxLength"]) {
      if (raw[key] !== undefined && (type !== "string" || !Number.isInteger(raw[key]))) {
        problems.push(`${name}: ${key} is an integer, on a string`);
      }
    }
    for (const key of ["minimum", "maximum"]) {
      if (
        raw[key] !== undefined &&
        ((type !== "number" && type !== "integer") || typeof raw[key] !== "number")
      ) {
        problems.push(`${name}: ${key} is a number, on a number`);
      }
    }
    if (raw.default !== undefined) {
      for (const p of checkSchema(raw as JsonSchema, raw.default, `${name} default`))
        problems.push(p);
    }
  }
  if (schema.required !== undefined) {
    const required = schema.required;
    if (!Array.isArray(required) || !required.every((r) => typeof r === "string")) {
      problems.push("required lists property names");
    } else {
      for (const r of required) {
        if (!Object.hasOwn(schema.properties, r)) {
          problems.push(`required names "${r}", which is not a property`);
        }
      }
    }
  }
  return problems;
}

const approvalSchema = (): AnswerSchema => ({
  type: "object",
  properties: {
    decision: { type: "string", title: "Decision", enum: ["approve", "reject"] },
    comment: { type: "string", title: "Comment" },
  },
  required: ["decision"],
});

const choiceSchema = (options: ChoiceOption[], other: boolean): AnswerSchema => ({
  type: "object",
  properties: {
    choice: {
      type: "string",
      title: "Choice",
      enum: [...options.map((o) => o.value), ...(other ? [OTHER_CHOICE] : [])],
    },
    ...(other ? { other: { type: "string" as const, title: "Other" } } : {}),
  },
  required: ["choice"],
});

function normalizeOptions(raw: unknown, problems: string[]): ChoiceOption[] {
  if (!Array.isArray(raw) || !raw.length) {
    problems.push("a choice lists its options");
    return [];
  }
  const options: ChoiceOption[] = [];
  for (const o of raw) {
    if (typeof o === "string" && o) options.push({ value: o, label: o });
    else if (isObject(o) && typeof o.value === "string" && o.value) {
      options.push({ value: o.value, label: typeof o.label === "string" ? o.label : o.value });
    } else problems.push("an option is a string or { value, label }");
  }
  const values = options.map((o) => o.value);
  if (new Set(values).size !== values.length) problems.push("the options repeat a value");
  return options;
}

function addresseeProblems(raw: unknown): string[] {
  if (!isObject(raw)) return ["the addressee is { kinds?, roles? }"];
  const problems: string[] = [];
  if (raw.kinds !== undefined) {
    if (!Array.isArray(raw.kinds) || !raw.kinds.length) {
      problems.push("the addressee's kinds list answerer kinds");
    } else {
      for (const k of raw.kinds) {
        if (!ANSWERER_KINDS.includes(k as AnswererKind)) {
          problems.push(`the answerer kind ${JSON.stringify(k)} is not person, agent or autopilot`);
        }
      }
    }
  }
  if (
    raw.roles !== undefined &&
    (!Array.isArray(raw.roles) || !raw.roles.every((r) => typeof r === "string" && r))
  ) {
    problems.push("the addressee's roles are role names");
  }
  return problems;
}

/** One declared request, its schema resolved for approvals and choices; or why it is not one. */
export function normalizeAsk(raw: unknown): { ask?: AskSpec; problems: string[] } {
  if (!isObject(raw)) return { problems: ["a request is an object"] };
  const problems: string[] = [];
  const kind = raw.kind;
  if (LATER_KINDS.includes(kind as string)) {
    return { problems: [`the request kind "${kind}" is not run by this engine version`] };
  }
  if (!REQUEST_KINDS.includes(kind as RequestKind)) {
    return { problems: [`the kind must be one of ${REQUEST_KINDS.join(", ")}`] };
  }
  if (typeof raw.message !== "string" || !raw.message.trim()) {
    problems.push("a request has a message");
  }
  let schema: AnswerSchema | undefined;
  let options: ChoiceOption[] | undefined;
  const other = raw.other === true;
  if (raw.schema !== undefined) {
    const p = answerSchemaProblems(raw.schema);
    problems.push(...p);
    if (!p.length) schema = raw.schema as AnswerSchema;
  }
  if (kind === "questions" && raw.schema === undefined) {
    problems.push("questions declare the schema of their answer");
  }
  if (kind === "approval") schema ??= approvalSchema();
  if (kind === "choice") {
    options = normalizeOptions(raw.options, problems);
    if (other && options.some((o) => o.value === OTHER_CHOICE)) {
      problems.push(`with other allowed, no option may be "${OTHER_CHOICE}"`);
    }
    schema ??= choiceSchema(options, other);
  }
  if (raw.addressee !== undefined) problems.push(...addresseeProblems(raw.addressee));
  if (raw.default !== undefined && schema) {
    if (!isObject(raw.default)) problems.push("the default is an object");
    else {
      // A default may be partial: only the values it gives are checked.
      const partial = { ...schema, required: [] } as JsonSchema;
      for (const p of checkSchema(partial, raw.default, "default")) problems.push(p);
    }
  }
  problems.push(...deadlineProblems(raw));
  if (problems.length || !schema) return { problems };
  const ask: AskSpec = {
    kind: kind as RequestKind,
    message: raw.message as string,
    schema,
    ...(raw.default !== undefined ? { default: raw.default as Record<string, unknown> } : {}),
    ...(raw.addressee !== undefined ? { addressee: raw.addressee as Addressee } : {}),
    ...(options ? { options } : {}),
    ...(kind === "choice" && other ? { other: true } : {}),
    ...(raw.deadline !== undefined
      ? { deadline: raw.deadline as string, onExpiry: (raw.onExpiry ?? "expire") as OnExpiry }
      : {}),
  };
  return { ask, problems };
}

/** A state's `asks`, each normalized; problems are prefixed with the request's id. */
export function normalizeAsks(raw: unknown): {
  asks?: Record<string, AskSpec>;
  problems: string[];
} {
  if (!isObject(raw)) return { problems: ["'asks' maps request ids to requests"] };
  const asks: Record<string, AskSpec> = {};
  const problems: string[] = [];
  for (const [id, value] of Object.entries(raw)) {
    if (!ID.test(id)) {
      problems.push(`the request id "${id}" is not a name (letters, digits, _ and -)`);
      continue;
    }
    const n = normalizeAsk(value);
    for (const p of n.problems) problems.push(`request "${id}": ${p}`);
    if (n.ask) asks[id] = n.ask;
  }
  return { asks, problems };
}

/** A component of a hand-written surface: A2UI 1.0, one of them the `root`. */
export type SurfaceComponent = { id: string; component: string } & Record<string, unknown>;

/** A state's hand-written surfaces (`surfaces/<State>.json`): request id to its components. */
export type StateSurfaces = Record<string, SurfaceComponent[]>;

/** Why a hand-written surface file of a state that declares `asks` is not one. */
export function surfaceProblems(content: unknown, asks: Record<string, AskSpec> | undefined) {
  if (!isObject(content)) return ["the file maps request ids to A2UI components"];
  const problems: string[] = [];
  for (const [id, components] of Object.entries(content)) {
    if (!asks || !Object.hasOwn(asks, id)) {
      problems.push(`"${id}" is not a request the state asks`);
      continue;
    }
    if (
      !Array.isArray(components) ||
      !components.every(
        (c) => isObject(c) && typeof c.id === "string" && typeof c.component === "string",
      )
    ) {
      problems.push(`"${id}": each A2UI component is an object with an id and a component`);
      continue;
    }
    if (!components.some((c) => (c as SurfaceComponent).id === "root")) {
      problems.push(`"${id}": one component has the id root`);
    }
  }
  return problems;
}

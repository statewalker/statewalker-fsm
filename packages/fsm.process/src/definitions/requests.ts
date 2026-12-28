// Input requests as a chart declares them: a state's `asks`. Each one is an envelope's static part
// (kind, message, answer schema, default, addressee); the engine adds the rest when the state asks.
// The answer schema is the subset of JSON Schema both Claude structured outputs and MCP
// elicitation accept: a flat object of string, number, integer and boolean properties.
import { checkSchema } from "./schema.ts";
import { durationHint, parseDuration } from "./timers.ts";
import type { JsonSchema } from "./types.ts";

/** The request kinds. */
export const REQUEST_KINDS = ["questions", "approval", "choice", "files", "edit-document"] as const;
export type RequestKind = (typeof REQUEST_KINDS)[number];

/**
 * Who performs an act (core's `Actor`): a person, an agent, a service (an agent call acting for the
 * run) or the autopilot (the scripted answerer). The one list `Actor["kind"]` derives from.
 */
export const ACTOR_KINDS = ["person", "agent", "service", "autopilot"] as const;
export type ActorKind = (typeof ACTOR_KINDS)[number];

/** Who may answer: a person, an answerer agent or the autopilot. */
export const ANSWERER_KINDS = ["person", "agent", "autopilot"] as const;
export type AnswererKind = (typeof ANSWERER_KINDS)[number];

/** Whom a request is addressed to: answerer kinds (any when absent) and roles (one must hold). */
export type Addressee = { kinds?: AnswererKind[]; roles?: string[] };

/**
 * An actor a request is addressed to by identity (`ctx.form(id, { to })`): kind and id only, the
 * host's actor without its display name.
 */
export type AddressedActor = { kind: ActorKind; id: string };

/**
 * An open request's addressee (the envelope's): the ask's, and the actors the opening call named.
 * With `actors`, only one of them may answer, and only while it passes `kinds` and `roles` too.
 */
export type RequestAddressee = Addressee & { actors?: AddressedActor[] };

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

/**
 * The answer property of a files request: a list of file references. Not in the subset questions
 * use (no structured output or MCP elicitation carries files); only the files kind has it.
 */
export type FilesProperty = {
  type: "array";
  title?: string;
  minItems?: number;
  maxItems?: number;
  items: { type: "object" };
};

/** A property of a request's answer schema: a question's, or a files request's list. */
export type RequestProperty = AnswerProperty | FilesProperty;

/** The JSON Schema of an answer's value. */
export type AnswerSchema = {
  type: "object";
  properties: Record<string, RequestProperty>;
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
  /**
   * In a leaf the engine opens (no handler, a table or a trigger): initial field values as CEL expressions,
   * evaluated when the form opens; they win over `default` field by field (event-tables.ts).
   */
  defaults?: Record<string, string>;
  addressee?: Addressee;
  /** False for an offer that takes no decline: it stays open until it is used or its state ends. */
  declinable?: false;
  /** A choice's options. */
  options?: ChoiceOption[];
  /** A choice that also takes free text: the value `other` with the text in `other`. */
  other?: boolean;
  /** How long the request stays open (a duration from when it is asked). */
  deadline?: string;
  /** What its deadline does: expire the request, or answer it with its default. */
  onExpiry?: OnExpiry;
  /** A files request's limits, as declared (the host's ceilings apply on top). */
  files?: FileLimits;
  /** An edit-document's document: a file of the instance's own data. */
  document?: { path: string };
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

/**
 * What a files request accepts: at most `maxFiles` files of at most `maxSize` bytes each, of the
 * `accept` types (MIME types, `type/*`, or extensions such as `.pdf`). A host's ceilings apply
 * on top: a request may lower them, never raise them.
 */
export type FileLimits = { maxFiles?: number; maxSize?: number; accept?: string[] };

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

const filesSchema = (limits: FileLimits): AnswerSchema => ({
  type: "object",
  properties: {
    files: {
      type: "array",
      title: "Files",
      minItems: 1,
      ...(limits.maxFiles !== undefined ? { maxItems: limits.maxFiles } : {}),
      items: { type: "object" },
    },
  },
  required: ["files"],
});

const editSchema = (): AnswerSchema => ({
  type: "object",
  properties: { text: { type: "string", title: "Document" } },
  required: ["text"],
});

const ACCEPT =
  /^(\.[A-Za-z0-9][A-Za-z0-9._-]*|[a-z0-9][a-z0-9.+-]*\/(\*|[A-Za-z0-9][A-Za-z0-9.+_-]*))$/;

function fileLimits(raw: Record<string, unknown>, problems: string[]): FileLimits {
  const limits: FileLimits = {};
  const positive = (key: "maxFiles" | "maxSize") => {
    const v = raw[key];
    if (v === undefined) return;
    if (!Number.isInteger(v) || (v as number) < 1)
      problems.push(`${key} is an integer of at least 1`);
    else limits[key] = v as number;
  };
  positive("maxFiles");
  positive("maxSize");
  if (raw.accept !== undefined) {
    const ok =
      Array.isArray(raw.accept) &&
      raw.accept.length > 0 &&
      raw.accept.every((a) => typeof a === "string" && ACCEPT.test(a));
    if (!ok) problems.push("accept lists MIME types (type/subtype, type/*) or extensions (.pdf)");
    else limits.accept = [...(raw.accept as string[])];
  }
  return limits;
}

/** Whether `path` is a relative path inside a folder: no `..`, `.`, empty parts or backslashes. */
export function isInnerPath(path: unknown): path is string {
  if (typeof path !== "string" || !path || path.startsWith("/") || path.includes("\\"))
    return false;
  return path.split("/").every((p) => p !== "" && p !== "." && p !== "..");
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
  if (raw.actors !== undefined) {
    problems.push("the addressee names no actors in the chart: ctx.form's `to` does");
  }
  return problems;
}

/** One declared request, its schema resolved for approvals and choices; or why it is not one. */
export function normalizeAsk(raw: unknown): { ask?: AskSpec; problems: string[] } {
  if (!isObject(raw)) return { problems: ["a request is an object"] };
  const problems: string[] = [];
  const kind = raw.kind;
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
  let files: FileLimits | undefined;
  let document: { path: string } | undefined;
  if ((kind === "files" || kind === "edit-document") && raw.schema !== undefined) {
    problems.push(`a ${kind} request has its own schema`);
    schema = undefined;
  }
  if (kind === "files") {
    files = fileLimits(raw, problems);
    schema = filesSchema(files);
  }
  if (kind === "edit-document") {
    if (!isInnerPath(raw.path))
      problems.push("an edit-document names its document's path in the instance's files");
    else document = { path: raw.path };
    schema = editSchema();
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
  if (raw.declinable !== undefined && typeof raw.declinable !== "boolean") {
    problems.push("declinable is true (the default) or false");
  }
  problems.push(...deadlineProblems(raw));
  if (
    raw.defaults !== undefined &&
    (!isObject(raw.defaults) || Object.values(raw.defaults).some((v) => typeof v !== "string"))
  ) {
    problems.push("the defaults map fields to CEL expressions (strings)");
  }
  if (problems.length || !schema) return { problems };
  const ask: AskSpec = {
    kind: kind as RequestKind,
    message: raw.message as string,
    schema,
    ...(raw.default !== undefined ? { default: raw.default as Record<string, unknown> } : {}),
    ...(raw.defaults !== undefined
      ? { defaults: { ...(raw.defaults as Record<string, string>) } }
      : {}),
    ...(raw.addressee !== undefined ? { addressee: raw.addressee as Addressee } : {}),
    ...(raw.declinable === false ? { declinable: false as const } : {}),
    ...(options ? { options } : {}),
    ...(kind === "choice" && other ? { other: true } : {}),
    ...(raw.deadline !== undefined
      ? { deadline: raw.deadline as string, onExpiry: (raw.onExpiry ?? "expire") as OnExpiry }
      : {}),
    ...(files ? { files } : {}),
    ...(document ? { document } : {}),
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

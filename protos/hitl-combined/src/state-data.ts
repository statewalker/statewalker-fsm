// PROTOTYPE - throwaway. State data: what an active state shows and asks, as plain JSON.
//
// Every active state owns entries of state data, one per key, at the address
// `run/instance/state/key`. An entry is versioned; every accepted write makes a new version.
// Writes name the version they saw; the first accepted write wins, the rest are refused.

/** A JSON Schema of an answer, in the subset Claude structured outputs and MCP elicitation share:
 * a flat object of primitive properties (string, number, integer, boolean, string enums). */
export interface FieldSchema {
  type: "string" | "number" | "integer" | "boolean";
  title?: string;
  description?: string;
  enum?: string[];
  format?: "uri" | "email" | "date" | "date-time";
  minLength?: number;
  minimum?: number;
}

export interface AnswerSchema {
  type: "object";
  properties: Record<string, FieldSchema>;
  required?: string[];
}

export interface DisplayBlock {
  kind: "markdown";
  text: string;
}

export interface Answerer {
  id: string;
  kind: string; // "person", "agent", ...
}

export type RequestStatus = "open" | "answered" | "declined";

/** The input request envelope. */
export interface InputRequest {
  id: string;
  kind: string; // "questions", "approval", ...
  message: string;
  schema: AnswerSchema;
  default?: Record<string, unknown>;
  display?: DisplayBlock[];
  addressee?: { kind: string };
  status: RequestStatus;
  answer?: Record<string, unknown>;
  /** Set when declined. */
  reason?: string;
  answeredBy?: Answerer;
  answeredAt?: string;
}

export interface IntentCall {
  input: Record<string, unknown>;
  by: Answerer;
  at: string;
}

/** An action the state offers at any time while active (not a question it waits on). */
export interface Intent {
  name: string;
  label: string;
  input: AnswerSchema;
  calls: IntentCall[];
}

/** One entry of a state's data. */
export interface StateData {
  address: string;
  run: string;
  instance: number;
  state: string;
  key: string;
  version: number;
  blocks: DisplayBlock[];
  request?: InputRequest;
  intents: Intent[];
}

export type Refusal = "stale" | "invalid" | "not-writable" | "gone";

export type Write =
  | { op: "answer"; value: Record<string, unknown> }
  | { op: "decline"; reason: string }
  | { op: "intent"; name: string; input: Record<string, unknown> };

export type WriteRequest = Write & { address: string; version: number; by: Answerer };

export type WriteResult =
  | { accepted: true; version: number }
  | { accepted: false; refusal: Refusal; detail?: string };

/** Checks a value against the schema subset; returns the first problem, if any. */
export function validate(schema: AnswerSchema, value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return "not an object";
  const record = value as Record<string, unknown>;
  for (const name of schema.required ?? []) {
    if (record[name] === undefined || record[name] === "") return `${name} is required`;
  }
  for (const [name, v] of Object.entries(record)) {
    const field = schema.properties[name];
    if (!field) return `${name} is not a field`;
    if (v === undefined) continue;
    const t = field.type === "integer" ? "number" : field.type;
    if (typeof v !== t) return `${name} must be a ${field.type}`;
    if (field.type === "integer" && !Number.isInteger(v)) return `${name} must be an integer`;
    if (field.enum && !field.enum.includes(v as string))
      return `${name} must be one of ${field.enum}`;
    if (field.minimum !== undefined && (v as number) < field.minimum) return `${name} too small`;
    if (field.minLength !== undefined && (v as string).length < field.minLength)
      return `${name} too short`;
    if (field.format === "uri" && !/^[a-z][a-z0-9+.-]*:\S+$/i.test(v as string)) {
      return `${name} must be a URI`;
    }
  }
  return undefined;
}

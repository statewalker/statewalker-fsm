// The request vocabulary of approach B: one command declaration per request kind, plus the three
// coordination commands the bus itself does not provide (list the open calls, answer one, tell
// that one closed). Everything a view sees is a `RequestEnvelope`: plain data.
import { Command, CommandsRegistry, passthrough } from "@statewalker/shared-commands";

/** The JSON Schema subset used for answers (MCP elicitation / Claude structured outputs). */
export interface FieldSchema {
  type: "string" | "number" | "boolean";
  title?: string;
  description?: string;
  enum?: string[];
  format?: "uri";
  minLength?: number;
  minimum?: number;
  default?: unknown;
}

export interface ObjectSchema {
  type: "object";
  properties: Record<string, FieldSchema>;
  required?: string[];
}

/**
 * A rule the subset cannot say ("comment required unless approve"), carried as data beside the
 * schema: `field` is required unless `unless.field` equals `unless.equals`.
 */
export interface RequiredUnless {
  requiredUnless: { field: string; unless: { field: string; equals: unknown } };
}

export interface Answerer {
  id: string;
  kind: string;
}

export type RequestKind = "display" | "questions" | "approval";

export interface RequestEnvelope {
  id: string;
  kind: RequestKind;
  process: string;
  state: string;
  title: string;
  /** Display blocks only. */
  markdown?: string;
  /** Requests only: the form of the answer. */
  schema?: ObjectSchema;
  constraints?: RequiredUnless[];
  addressedTo?: { kind: string }[];
}

export interface Answer {
  content: Record<string, unknown>;
  by: Answerer;
}

export interface AnswerInput {
  requestId: string;
  content: Record<string, unknown>;
  by: Answerer;
}

export type AnswerResult = { accepted: true } | { accepted: false; reason: string };

export interface Closed {
  id: string;
  outcome: "answered" | "withdrawn";
  by?: Answerer;
}

const decl = (key: string, label: string) =>
  Command.required(key)
    .input(passthrough<RequestEnvelope>())
    .output(passthrough<Answer>())
    .label(label)
    .build();

/** One declaration per request kind. A display block is a call that is never answered. */
export const ShowMarkdown = decl("fsm:show/markdown", "Show a markdown block");
export const AskQuestions = decl("fsm:ask/questions", "Ask questions");
export const AskApproval = decl("fsm:ask/approval", "Ask for approval");

export const RequestKinds = CommandsRegistry.create(ShowMarkdown, AskQuestions, AskApproval);

export const declarationOf = (kind: RequestKind) => {
  const found = RequestKinds.get(kind === "display" ? "fsm:show/markdown" : `fsm:ask/${kind}`);
  if (!found) throw new Error(`no declaration for request kind ${kind}`);
  return found as typeof AskQuestions;
};

/** Coordination: what the bus does not keep, the hub answers. */
export const ListOpen = Command.required("fsm:requests/list")
  .input(passthrough<Record<string, never>>())
  .output(passthrough<RequestEnvelope[]>())
  .build();
export const AnswerRequest = Command.required("fsm:requests/answer")
  .input(passthrough<AnswerInput>())
  .output(passthrough<AnswerResult>())
  .build();
/** An event, modelled as a call nobody claims (silent: it stays pending, observers see it). */
export const RequestClosed = Command.silent("fsm:requests/closed")
  .input(passthrough<Closed>())
  .output(passthrough<never>())
  .build();

/** Checks an answer against the request's schema and constraints; returns the problems. */
export function validateAnswer(env: RequestEnvelope, content: Record<string, unknown>): string[] {
  const errors: string[] = [];
  const schema = env.schema;
  if (!schema) return ["a display block takes no answer"];
  for (const key of schema.required ?? []) {
    if (content[key] === undefined || content[key] === "") errors.push(`${key} is required`);
  }
  for (const [key, value] of Object.entries(content)) {
    const field = schema.properties[key];
    if (!field) {
      errors.push(`${key} is not in the form`);
      continue;
    }
    if (value === undefined) continue;
    if (typeof value !== field.type) errors.push(`${key} must be a ${field.type}`);
    else if (field.enum && !field.enum.includes(value as string))
      errors.push(`${key} must be one of ${field.enum.join(", ")}`);
    else if (field.format === "uri" && !/^[a-z][a-z0-9+.-]*:/i.test(value as string))
      errors.push(`${key} must be a URI`);
    else if (field.minimum !== undefined && (value as number) < field.minimum)
      errors.push(`${key} must be at least ${field.minimum}`);
  }
  for (const { requiredUnless: r } of env.constraints ?? []) {
    if (content[r.unless.field] !== r.unless.equals && !content[r.field])
      errors.push(`${r.field} is required unless ${r.unless.field} is ${String(r.unless.equals)}`);
  }
  return errors;
}

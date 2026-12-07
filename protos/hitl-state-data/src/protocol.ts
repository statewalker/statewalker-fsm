// The client protocol of approach A: plain JSON messages over a MessagePort.
//
//   client → engine   hello · subscribe · write
//   engine → client   welcome · snapshot · changed · removed · accepted · refused
//
// State data objects are what the engine shows and asks: display blocks and input requests,
// each owned by one active state and carrying a version that grows with every change.

/** A JSON Schema of an answer, in the subset Claude structured outputs and MCP elicitation share:
 * a flat object of string / number / integer / boolean properties, `enum`, `format`, `required`. */
export interface AnswerSchema {
  type: "object";
  properties: Record<string, PropertySchema>;
  required?: string[];
}

export interface PropertySchema {
  type: "string" | "number" | "integer" | "boolean";
  title?: string;
  description?: string;
  enum?: string[];
  format?: "uri" | "email" | "date";
  minimum?: number;
}

/** A cross-field rule the schema subset cannot express: `field` is required unless `unless` holds. */
export interface RequiredUnless {
  require: string;
  unless: Record<string, unknown>;
}

export type RequestStatus = "open" | "answered" | "declined" | "expired" | "withdrawn";

export interface Addressee {
  /** The kind of answerer allowed to write ("person", "agent", ...); absent: anyone. */
  kind?: string;
}

interface StateDataBase {
  id: string;
  /** Path of the owning state, root first: "expense/Review". */
  owner: string;
  version: number;
}

export interface DisplayBlock extends StateDataBase {
  type: "display";
  format: "markdown";
  text: string;
}

export interface InputRequest extends StateDataBase {
  type: "request";
  kind: string;
  message: string;
  schema: AnswerSchema;
  rules?: RequiredUnless[];
  default?: Record<string, unknown>;
  /** Hints for views (title, submit label); never logic. */
  display?: { title?: string; submitLabel?: string };
  addressee?: Addressee;
  status: RequestStatus;
  answer?: Record<string, unknown>;
  declineReason?: string;
  answeredBy?: string;
  answeredAt?: string;
  /** Addresses a client may write; a request has one, "response". */
  writable: string[];
}

export type StateData = DisplayBlock | InputRequest;

export interface ClientIdentity {
  id: string;
  kind: string;
}

/** Which objects a subscription covers: owners equal to or under one of these paths; empty: all. */
export interface Scope {
  states?: string[];
}

export type WriteValue =
  | { action: "accept"; value: Record<string, unknown> }
  | { action: "decline"; reason: string };

export type RefusalReason = "stale" | "invalid" | "not-writable" | "gone";

export type ClientMessage =
  | { type: "hello"; client: ClientIdentity }
  | { type: "subscribe"; scope: Scope }
  | {
      type: "write";
      requestId: number;
      id: string;
      address: string;
      baseVersion: number;
      value: WriteValue;
    };

export type EngineMessage =
  | { type: "welcome"; protocol: 1; activeStates: string[] }
  | { type: "snapshot"; objects: StateData[] }
  | { type: "changed"; object: StateData }
  | { type: "removed"; id: string }
  | { type: "accepted"; requestId: number; object: StateData }
  | {
      type: "refused";
      requestId: number;
      reason: RefusalReason;
      detail?: string;
      current?: StateData;
    };

export const inScope = (scope: Scope, owner: string): boolean =>
  !scope.states?.length || scope.states.some((s) => owner === s || owner.startsWith(`${s}/`));

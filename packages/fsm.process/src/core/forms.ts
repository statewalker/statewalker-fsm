// OWNER MODULE of the form records (statewalker-root#694, the "Form records" format in
// modules.json): the state data of an instance's active visits, held as data. A record is a view
// (what a state shows, with the actions it offers and their runs) or a request (a form: its
// envelope, its answer once submitted, and its draft while it is open). The instance's snapshot
// holds the records (`stateData`), so a reloaded run finds every form, with its draft, as it was.
//
// Every operation is synchronous and returns the change it made, which the instance publishes;
// nothing here waits for a person. Handlers open forms and offer actions ("make it so": the same
// call over the same data changes nothing), and triggers observe them (`form:<id>`).
import { type AskSpec, checkSchema, type JsonSchema, OTHER_CHOICE } from "../definitions/index.ts";
import { checkedBlocks } from "./blocks.ts";
import type {
  ActionRunRecord,
  ActionState,
  Answer,
  AnswerWrite,
  AskOverrides,
  DisplayBlock,
  InputRequest,
  ShowContent,
  StateDataRecord,
} from "./context.ts";
import type { Actor } from "./ports.ts";

/** Why an answer, a draft or an action run was refused, the hub's codes (`@statewalker/webrun-views`). */
export type DataRefusal = "stale" | "invalid" | "not-writable" | "gone" | "disabled";

export type DataOutcome =
  | { accepted: true }
  | { accepted: false; refusal: DataRefusal; detail?: string };

/** Where a record is: its instance, the state (its active visit) and the key. */
export type DataAddress = { instance: string; state: string; key: string };

/** A record with its instance. */
export type StateDataItem = { instance: string; record: StateDataRecord };

/**
 * A form's draft, kept in its record while it is open: the inputs as the request surface's draft
 * fields hold them (`/draft/<property>`), and a decline's reason. Dropped once the form closes.
 */
export type FormDraft = { value: Record<string, unknown>; reason?: string };

/** What an operation changed. */
export type FormChangeKind =
  | "shown"
  | "opened"
  | "answered"
  | "drafted"
  | "ran"
  | "expired"
  | "withdrawn";

/** A change: the record after it (a copy), and for an answer or a run, who made it. */
export type FormChange = {
  change: FormChangeKind;
  record: StateDataRecord;
  actor?: Actor;
  /** The action that ran. */
  action?: string;
};

/** An operation's result: its outcome, and the change when it made one. */
export type FormResult = { outcome: DataOutcome; change?: FormChange };

type RequestRecord = Extract<StateDataRecord, { type: "request" }>;
type ViewRecord = Extract<StateDataRecord, { type: "view" }>;

const accepted: DataOutcome = { accepted: true };

const refuse = (refusal: DataRefusal, detail?: string): FormResult => ({
  outcome: { accepted: false, refusal, ...(detail ? { detail } : {}) },
});

/** `content` as blocks, checked (a TypeError names the first that is not one). */
export function toBlocks(content: ShowContent): DisplayBlock[] {
  return checkedBlocks(content);
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Who answered a request, for messages: an actor's id, or `deadline`. */
const answerer = (request: InputRequest) =>
  typeof request.answeredBy === "string" ? request.answeredBy : (request.answeredBy?.id ?? "?");

/** Why `write` cannot answer `request`; undefined when it can. */
export function answerProblem(request: InputRequest, write: AnswerWrite): string | undefined {
  if (!write || typeof write !== "object")
    return "an answer is { action, value } or { action, reason }";
  if (write.action === "decline") {
    if (request.declinable === false) {
      return "it takes no decline: it stands until it is used, so leave it open";
    }
    return typeof write.reason === "string" ? undefined : "a decline gives its reason";
  }
  if (write.action !== "accept") return 'the action is "accept" or "decline"';
  const value = write.value;
  if (!isObject(value)) return "an accepted answer's value is an object";
  const schema = { ...request.schema, additionalProperties: false } as JsonSchema;
  const problems = checkSchema(schema, value, "value");
  if (problems.length) return problems.join("; ");
  if (request.kind === "choice" && request.other && value.choice === OTHER_CHOICE) {
    if (typeof value.other !== "string" || !value.other.trim()) {
      return "value.other is required when the choice is other";
    }
  }
  return undefined;
}

/** Why `draft` cannot be a draft of `request`; undefined when it can. */
function draftProblem(request: InputRequest, draft: FormDraft): string | undefined {
  if (!isObject(draft) || !isObject(draft.value)) return "a draft is { value: {...}, reason? }";
  if (draft.reason !== undefined && typeof draft.reason !== "string") {
    return "a draft's reason is a string";
  }
  const unknown = Object.keys(draft.value).filter((k) => !(k in request.schema.properties));
  return unknown.length ? `not properties of ${request.id}: ${unknown.join(", ")}` : undefined;
}

/** A request's envelope as it opens, from its declaration and the opening call's overrides. */
export function openRequest(
  id: string,
  spec: AskSpec,
  overrides: AskOverrides = {},
  deadline?: number,
): InputRequest {
  return openRequestWith(id, spec, overrides, deadline, toBlocks);
}

/**
 * The envelope, self-contained (generated into a Worker Loader isolate, context-runtime.ts): the
 * block normalization is given to it.
 */
export function openRequestWith(
  id: string,
  spec: AskSpec,
  overrides: AskOverrides | undefined,
  deadline: number | undefined,
  blocksOf: (content: ShowContent) => DisplayBlock[],
): InputRequest {
  const o = overrides ?? {};
  const display = o.display !== undefined ? blocksOf(o.display) : undefined;
  const fallback = o.default ?? spec.default;
  // `to` narrows the ask's addressee to one actor, by kind and id (formToProblem checked it).
  const addressee = o.to
    ? { ...structuredClone(spec.addressee ?? {}), actors: [{ kind: o.to.kind, id: o.to.id }] }
    : spec.addressee
      ? structuredClone(spec.addressee)
      : undefined;
  return {
    id,
    kind: spec.kind,
    message: o.message ?? spec.message,
    schema: structuredClone(spec.schema),
    ...(fallback !== undefined ? { default: structuredClone(fallback) } : {}),
    ...(spec.declinable === false ? { declinable: false as const } : {}),
    ...(spec.options ? { options: structuredClone(spec.options) } : {}),
    ...(spec.other ? { other: true } : {}),
    ...(display ? { display } : {}),
    ...(addressee ? { addressee } : {}),
    ...(deadline !== undefined ? { deadline, onExpiry: spec.onExpiry ?? "expire" } : {}),
    ...(spec.files ? { files: structuredClone(spec.files) } : {}),
    ...(spec.document ? { document: { ...spec.document } } : {}),
    status: "open",
  };
}

/**
 * Why `ctx.form(id, overrides)` cannot address the form as its `to` says; undefined when it can,
 * or names no one. Self-contained (generated into a Worker Loader isolate). `to` must be an actor
 * (a `"deadline"` answeredBy, or `to: undefined` given explicitly, is not), of a kind the ask
 * takes. Roles cannot be checked here (`hasRole` is asynchronous): the answer's check does.
 * `kinds` is the actor kinds (`ACTOR_KINDS`, given so the isolate copy has the same list).
 */
export function formToProblem(
  id: string,
  spec: AskSpec,
  overrides: AskOverrides | undefined,
  kinds: readonly string[],
): string | undefined {
  if (!overrides || !Object.hasOwn(overrides, "to")) return undefined;
  const to = overrides.to as unknown;
  const actor = to as { kind?: unknown; id?: unknown } | null;
  if (
    typeof to !== "object" ||
    !actor ||
    typeof actor.id !== "string" ||
    !actor.id ||
    !kinds.includes(actor.kind as string)
  ) {
    return `the form "${id}" is addressed to ${JSON.stringify(to) ?? "undefined"}, which is not an actor`;
  }
  const allowed = spec.addressee?.kinds as string[] | undefined;
  if (allowed && !allowed.includes(actor.kind as string)) {
    return `the form "${id}" is addressed to ${actor.kind}:${actor.id}, a kind its ask does not take (${allowed.join(", ")})`;
  }
  return undefined;
}

/**
 * The offer rule, self-contained (generated into a Worker Loader isolate): an action already
 * offered stays as it is once it ran or under the same label; otherwise it is offered (again)
 * under `label`, and `changed` says so.
 */
export function offeredAction(
  offered: ActionState | undefined,
  label: string,
): { action: ActionState; changed: boolean } {
  if (offered && (offered.run || offered.label === label)) {
    return { action: structuredClone(offered), changed: false };
  }
  return { action: { label }, changed: true };
}

// ---- codec -------------------------------------------------------------------------------------

/** The records as a snapshot stores them (`stateData`). */
export function encodeForms(records: readonly StateDataRecord[]): StateDataRecord[] {
  return records.map((r) => structuredClone(r));
}

/** A snapshot's stored records, checked; throws on one that is not a record. */
export function decodeForms(stored: unknown): StateDataRecord[] {
  if (stored === undefined) return [];
  if (!Array.isArray(stored)) throw new Error("the state data is not a list of records");
  return stored.map((r, i) => {
    const ok =
      isObject(r) &&
      typeof r.state === "string" &&
      typeof r.visit === "number" &&
      typeof r.key === "string" &&
      ((r.type === "view" && Array.isArray(r.blocks)) ||
        (r.type === "request" && isObject(r.request)));
    if (!ok) throw new Error(`state data record ${i} is not a view or a request record`);
    return structuredClone(r as StateDataRecord);
  });
}

// ---- changes to one record (the Forms below and the history's fold both go through these) ------

/** Records an answer on a request record (its draft goes). */
export function answerRecord(
  record: StateDataRecord,
  write: AnswerWrite,
  actor: Actor | "deadline",
  at: number,
  uploadedBy?: Record<string, Actor>,
) {
  if (record.type !== "request") return;
  const request = record.request;
  request.status = write.action === "accept" ? "answered" : "declined";
  request.answer = structuredClone(write);
  request.answeredBy = structuredClone(actor);
  request.answeredAt = at;
  if (uploadedBy && Object.keys(uploadedBy).length) {
    request.uploadedBy = structuredClone(uploadedBy);
  }
  delete record.draft;
}

/** Closes a request record unanswered (its draft goes). */
export function closeRecord(record: StateDataRecord, status: "expired" | "withdrawn") {
  if (record.type !== "request") return;
  record.request.status = status;
  delete record.draft;
}

/** Keeps a draft on a request record. */
export function draftRecord(record: StateDataRecord, draft: FormDraft) {
  if (record.type !== "request") return;
  record.draft = {
    value: structuredClone(draft.value),
    ...(draft.reason !== undefined ? { reason: draft.reason } : {}),
  };
}

/** A draft from what the inputs hold now, and a decline's reason (left out when empty). */
export function newDraft(value: Record<string, unknown>, reason?: unknown): FormDraft {
  return {
    value: structuredClone(value),
    ...(typeof reason === "string" && reason ? { reason } : {}),
  };
}

/** A request record's draft, if it has one. */
export function draftOf(record: StateDataRecord): FormDraft | undefined {
  return record.type === "request" && record.draft ? structuredClone(record.draft) : undefined;
}

/** The key of an action among a visit's (`visitRecords`): its view and name. Self-contained. */
export function actionKey(view: string, name: string): string {
  return JSON.stringify([view, name]);
}

/**
 * The forms and actions of one visit, as its handlers' `form` and `action` would return them:
 * requests by id, actions by `actionKey(view, name)`.
 */
export function visitRecords(
  records: readonly StateDataRecord[],
  state: string,
  visit: number,
): { forms: Record<string, InputRequest>; actions: Record<string, ActionState> } {
  const out = {
    forms: {} as Record<string, InputRequest>,
    actions: {} as Record<string, ActionState>,
  };
  for (const record of records) {
    if (record.state !== state || record.visit !== visit) continue;
    if (record.type === "request") out.forms[record.key] = structuredClone(record.request);
    else {
      for (const [name, action] of Object.entries(record.actions ?? {})) {
        out.actions[actionKey(record.key, name)] = structuredClone(action);
      }
    }
  }
  return out;
}

/** Whether a request record is still open. */
export function isOpen(record: StateDataRecord | undefined): boolean {
  return record?.type === "request" && record.request.status === "open";
}

/** The answer of a closed request record, as an agent's ask gets it; throws when unanswered. */
export function answerOf(record: StateDataRecord): Answer {
  if (record.type !== "request") throw new Error(`${record.key} is not a request`);
  const { answer, answeredBy, answeredAt, uploadedBy, status } = record.request;
  if (!answer || !answeredBy || answeredAt === undefined) {
    throw new Error(`the request ${record.key} was ${status}`);
  }
  return {
    ...structuredClone(answer),
    answeredBy: structuredClone(answeredBy),
    answeredAt,
    ...(uploadedBy ? { uploadedBy: structuredClone(uploadedBy) } : {}),
  };
}

// ---- the records -------------------------------------------------------------------------------

/** The form records of one instance's active visits, by state and key. */
export class Forms {
  private readonly entries = new Map<string, StateDataRecord>();

  private id = (state: string, key: string) => `${state}\u0000${key}`;

  private changed(
    change: FormChangeKind,
    record: StateDataRecord,
    actor?: Actor,
    action?: string,
  ): FormChange {
    return {
      change,
      record: structuredClone(record),
      ...(actor ? { actor: structuredClone(actor) } : {}),
      ...(action ? { action } : {}),
    };
  }

  /** The records, in the order they were made (copies). */
  records(): StateDataRecord[] {
    return [...this.entries.values()].map((r) => structuredClone(r));
  }

  /**
   * The live records, uncopied: to read only (a timer's deadline), never to keep or change. A
   * copy of every record on each data change made timers quadratic (statewalker-root#772).
   */
  live(): Iterable<Readonly<StateDataRecord>> {
    return this.entries.values();
  }

  /** The record of `state` under `key` (the live one: read it, do not change it). */
  get(state: string, key: string): StateDataRecord | undefined {
    return this.entries.get(this.id(state, key));
  }

  private request(state: string, key: string): RequestRecord | undefined {
    const record = this.get(state, key);
    return record?.type === "request" ? record : undefined;
  }

  /** Puts back the records of a snapshot (a reloaded instance). */
  restore(records: unknown) {
    for (const record of decodeForms(records)) {
      this.entries.set(this.id(record.state, record.key), record);
    }
  }

  /** Shows `blocks` under `key` for a visit; unchanged blocks change nothing. */
  show(state: string, visit: number, key: string, blocks: DisplayBlock[]): FormChange | undefined {
    const current = this.get(state, key);
    if (current && current.type !== "view") {
      throw new Error(`"${key}" of ${state} is a request, not a view`);
    }
    if (current && current.visit === visit) {
      if (same(current.blocks, blocks)) return undefined;
      current.blocks = structuredClone(blocks);
      return this.changed("shown", current);
    }
    const record: ViewRecord = { type: "view", state, visit, key, blocks: structuredClone(blocks) };
    this.entries.set(this.id(state, key), record);
    return this.changed("shown", record);
  }

  /**
   * Opens a form for a visit, or finds the one it opened before (`request` is called only to open
   * one): the request as it is now, and the change when it opened.
   */
  open(
    state: string,
    visit: number,
    id: string,
    request: () => InputRequest,
  ): { request: InputRequest; change?: FormChange } {
    const existing = this.get(state, id);
    if (existing) {
      if (existing.type !== "request") {
        throw new Error(`"${id}" of ${state} is a view, not a request`);
      }
      return { request: structuredClone(existing.request) };
    }
    const record: RequestRecord = { type: "request", state, visit, key: id, request: request() };
    this.entries.set(this.id(state, id), record);
    return { request: structuredClone(record.request), change: this.changed("opened", record) };
  }

  /**
   * Completes an opened form before its opening is published: what the engine adds to its
   * envelope asynchronously (an edit-document's text as its default, file references in its
   * display). Returns the record, or undefined once it is no longer open.
   */
  fill(state: string, id: string, patch: Partial<Pick<InputRequest, "default" | "display">>) {
    const record = this.request(state, id);
    if (record?.request.status !== "open") return undefined;
    if (patch.default !== undefined) record.request.default = structuredClone(patch.default);
    if (patch.display !== undefined) record.request.display = structuredClone(patch.display);
    return structuredClone(record);
  }

  /** Offers an action on the view `on` (created empty); returns it, with its run once it ran. */
  offer(
    state: string,
    visit: number,
    name: string,
    label: string,
    on: string,
  ): { action: { label: string; run?: ActionRunRecord }; change?: FormChange } {
    let record = this.get(state, on);
    if (!record) {
      record = { type: "view", state, visit, key: on, blocks: [] };
      this.entries.set(this.id(state, on), record);
    }
    if (record.type !== "view") throw new Error(`"${on}" of ${state} is a request, not a view`);
    const { action, changed } = offeredAction(record.actions?.[name], label);
    if (!changed) return { action };
    record.actions = { ...record.actions, [name]: structuredClone(action) };
    return { action, change: this.changed("shown", record) };
  }

  /**
   * Why an answer to a form would be refused now: `gone` (no such form), `stale` (no longer
   * open), `invalid` (the write does not fit); undefined when it would not.
   */
  check(state: string, key: string, write: AnswerWrite): DataOutcome | undefined {
    const record = this.request(state, key);
    if (!record) return refuse("gone", `no request ${key} in ${state}`).outcome;
    const request = record.request;
    if (request.status !== "open") {
      return refuse("stale", `${key} is ${request.status} by ${answerer(request)}`).outcome;
    }
    const problem = answerProblem(request, write);
    return problem ? refuse("invalid", problem).outcome : undefined;
  }

  /**
   * Answers an open form: the first accepted answer wins. `uploadedBy` names who uploaded each
   * file of a files answer. Its draft is dropped.
   */
  answer(
    state: string,
    key: string,
    write: AnswerWrite,
    actor: Actor,
    at: number,
    uploadedBy?: Record<string, Actor>,
  ): FormResult {
    const refused = this.check(state, key, write);
    if (refused) return { outcome: refused };
    const record = this.request(state, key) as RequestRecord;
    answerRecord(record, write, actor, at, uploadedBy);
    return { outcome: accepted, change: this.changed("answered", record, actor) };
  }

  /** Keeps a draft of an open form; an unchanged draft changes nothing. */
  draft(state: string, key: string, draft: FormDraft): FormResult {
    const record = this.request(state, key);
    if (!record) return refuse("gone", `no request ${key} in ${state}`);
    if (record.request.status !== "open") {
      return refuse("stale", `${key} is ${record.request.status}`);
    }
    const problem = draftProblem(record.request, draft);
    if (problem) return refuse("invalid", problem);
    const before = JSON.stringify(record.draft);
    draftRecord(record, draft);
    if (JSON.stringify(record.draft) === before) return { outcome: accepted };
    return { outcome: accepted, change: this.changed("drafted", record) };
  }

  /** Runs an offered action once: refused `gone` without it, `disabled` once it ran. */
  run(
    state: string,
    key: string,
    name: string,
    input: Record<string, unknown>,
    actor: Actor,
    at: number,
  ): FormResult {
    const record = this.get(state, key);
    const offered = record?.type === "view" ? record.actions?.[name] : undefined;
    if (!record || !offered) return refuse("gone", `no action ${name} on ${key} in ${state}`);
    if (offered.run) return refuse("disabled", `${name} already ran`);
    offered.run = { input: structuredClone(input ?? {}), actor: structuredClone(actor), at };
    return { outcome: accepted, change: this.changed("ran", record, actor, name) };
  }

  /**
   * A form's deadline passed: it is answered with its default (`answeredBy: "deadline"`) when
   * `onExpiry` is `default` and it has one, else it expires. Nothing happens to a form no longer
   * open.
   */
  expire(
    state: string,
    key: string,
    onExpiry: "expire" | "default",
    at: number,
  ): FormChange | undefined {
    const record = this.request(state, key);
    if (record?.request.status !== "open") return undefined;
    const fallback = record.request.default;
    if (onExpiry === "default" && fallback !== undefined) {
      answerRecord(record, { action: "accept", value: fallback }, "deadline", at);
      return this.changed("answered", record);
    }
    closeRecord(record, "expired");
    return this.changed("expired", record);
  }

  /** Withdraws every open form (a cancelled run). */
  withdraw(): FormChange[] {
    const changes: FormChange[] = [];
    for (const record of this.entries.values()) {
      if (record.type !== "request" || record.request.status !== "open") continue;
      closeRecord(record, "withdrawn");
      changes.push(this.changed("withdrawn", record));
    }
    return changes;
  }

  /** Removes the records of a visit that ended; returns them. */
  end(state: string, visit: number): StateDataRecord[] {
    const removed: StateDataRecord[] = [];
    for (const [id, record] of [...this.entries]) {
      if (record.state !== state || record.visit !== visit) continue;
      this.entries.delete(id);
      removed.push(record);
    }
    return removed;
  }
}

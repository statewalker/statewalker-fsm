// An instance's state data: the records its active visits show, ask and offer (see context.ts),
// with the checks of answers and action runs. Records live as long as their visit; the instance's
// snapshot holds them, so a resumed visit finds them again.
import { type AskSpec, checkSchema, type JsonSchema, OTHER_CHOICE } from "../definitions/index.ts";
import { checkedBlocks } from "./blocks.ts";
import type {
  ActionRunRecord,
  Answer,
  AnswerWrite,
  AskOverrides,
  DisplayBlock,
  InputRequest,
  ShowContent,
  StateDataRecord,
} from "./context.ts";
import type { Actor } from "./ports.ts";

/** Why an answer or an action run was refused, the hub's codes: see `@statewalker/shared-views`. */
export type DataRefusal = "stale" | "invalid" | "not-writable" | "gone" | "disabled";

export type DataOutcome =
  | { accepted: true }
  | { accepted: false; refusal: DataRefusal; detail?: string };

/** Where a record is: its instance, the state (its active visit) and the key. */
export type DataAddress = { instance: string; state: string; key: string };

/** A record with its instance. */
export type StateDataItem = { instance: string; record: StateDataRecord };

type Change = "shown" | "opened" | "answered" | "ran" | "expired" | "withdrawn";

/** Why an ask rejects: its request expired at its deadline. */
export class RequestExpiredError extends Error {
  readonly request: string;
  constructor(request: string) {
    super(`the request ${request} expired`);
    this.name = "RequestExpiredError";
    this.request = request;
  }
}

/** Why an ask rejects: its request was withdrawn (the run was cancelled). */
export class RequestWithdrawnError extends Error {
  readonly request: string;
  constructor(request: string) {
    super(`the request ${request} was withdrawn`);
    this.name = "RequestWithdrawnError";
    this.request = request;
  }
}

type Entry = {
  record: StateDataRecord;
  /** Settles the ask of a request record. */
  answered?: Deferred<Answer>;
  /** Settles the first run of each action of a view record. */
  ran?: Map<string, Deferred<ActionRunRecord>>;
};

type Deferred<T> = { promise: Promise<T>; resolve(value: T): void; reject(error: unknown): void };

function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => {};
  let reject: (error: unknown) => void = () => {};
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  // A visit may end before anyone awaits its ask: that rejection is not an error of the run.
  promise.catch(() => {});
  return { promise, resolve, reject };
}

const refuse = (refusal: DataRefusal, detail?: string): DataOutcome => ({
  accepted: false,
  refusal,
  ...(detail ? { detail } : {}),
});

/** `content` as blocks, checked (a TypeError names the first that is not one). */
export function toBlocks(content: ShowContent): DisplayBlock[] {
  return checkedBlocks(content);
}

/** Who answered a request, for messages: an actor's id, or `deadline`. */
const answerer = (request: InputRequest) =>
  typeof request.answeredBy === "string" ? request.answeredBy : (request.answeredBy?.id ?? "?");

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Why `write` cannot answer `request`; undefined when it can. */
export function answerProblem(request: InputRequest, write: AnswerWrite): string | undefined {
  if (!write || typeof write !== "object")
    return "an answer is { action, value } or { action, reason }";
  if (write.action === "decline") {
    return typeof write.reason === "string" ? undefined : "a decline gives its reason";
  }
  if (write.action !== "accept") return 'the action is "accept" or "decline"';
  const value = write.value;
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return "an accepted answer's value is an object";
  }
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

/** A request's envelope as it opens, from its declaration and the ask's overrides. */
export function openRequest(
  id: string,
  spec: AskSpec,
  overrides: AskOverrides = {},
  deadline?: number,
): InputRequest {
  const display = overrides.display !== undefined ? toBlocks(overrides.display) : undefined;
  const fallback = overrides.default ?? spec.default;
  return {
    id,
    kind: spec.kind,
    message: overrides.message ?? spec.message,
    schema: structuredClone(spec.schema),
    ...(fallback !== undefined ? { default: structuredClone(fallback) } : {}),
    ...(spec.options ? { options: structuredClone(spec.options) } : {}),
    ...(spec.other ? { other: true } : {}),
    ...(display ? { display } : {}),
    ...(spec.addressee ? { addressee: structuredClone(spec.addressee) } : {}),
    ...(deadline !== undefined ? { deadline, onExpiry: spec.onExpiry ?? "expire" } : {}),
    ...(spec.files ? { files: structuredClone(spec.files) } : {}),
    ...(spec.document ? { document: { ...spec.document } } : {}),
    status: "open",
  };
}

export type StateDataOptions = {
  now(): number;
  /** Called (awaited) for each change, before the waiting state hears of it. */
  onChange(change: Change, record: StateDataRecord, actor?: Actor, action?: string): Promise<void>;
  onRemoved(record: StateDataRecord): Promise<void>;
  /** Fills in what the engine adds to display blocks (file references) before they are shown. */
  resolve?(blocks: DisplayBlock[]): Promise<DisplayBlock[]>;
};

/** The state data of one instance's active visits, by state and key. */
export class StateData {
  private readonly entries = new Map<string, Entry>();
  /** Changes run one at a time, so each one's event is recorded before the next one starts. */
  private queue: Promise<unknown> = Promise.resolve();

  private serial<T>(change: () => Promise<T>): Promise<T> {
    const next = this.queue.then(change);
    this.queue = next.catch(() => {});
    return next;
  }

  constructor(private readonly options: StateDataOptions) {}

  private id = (state: string, key: string) => `${state}\u0000${key}`;

  /** The records, in the order they were made. */
  records(): StateDataRecord[] {
    return [...this.entries.values()].map((e) => structuredClone(e.record));
  }

  get(state: string, key: string): StateDataRecord | undefined {
    return this.entries.get(this.id(state, key))?.record;
  }

  /** Puts back the records of a snapshot (a resumed instance), before its visits run again. */
  restore(records: StateDataRecord[]) {
    for (const record of records) {
      const entry: Entry = { record: structuredClone(record) };
      if (record.type === "request") {
        entry.answered = deferred();
        this.settleAnswer(entry);
        // A request closed unanswered rejects its ask again, as when it closed.
        const { status } = record.request;
        if (status === "expired") entry.answered.reject(new RequestExpiredError(record.key));
        if (status === "withdrawn") entry.answered.reject(new RequestWithdrawnError(record.key));
      }
      this.entries.set(this.id(record.state, record.key), entry);
    }
  }

  /** Shows `content` under `key` for a visit; unchanged content changes nothing. */
  show(state: string, visit: number, key: string, content: ShowContent): Promise<void> {
    return this.serial(() => this.showNow(state, visit, key, content));
  }

  private resolve(blocks: DisplayBlock[]) {
    return this.options.resolve ? this.options.resolve(blocks) : Promise.resolve(blocks);
  }

  private async showNow(state: string, visit: number, key: string, content: ShowContent) {
    const blocks = await this.resolve(toBlocks(content));
    const current = this.entries.get(this.id(state, key))?.record;
    if (current && current.type !== "view") {
      throw new Error(`"${key}" of ${state} is a request, not a view`);
    }
    if (current && current.visit === visit) {
      if (same(current.blocks, blocks)) return;
      current.blocks = blocks;
      await this.options.onChange("shown", structuredClone(current));
      return;
    }
    const record: StateDataRecord = { type: "view", state, visit, key, blocks };
    this.entries.set(this.id(state, key), { record });
    await this.options.onChange("shown", structuredClone(record));
  }

  /** Opens a request for a visit, or finds the one it opened before; resolves with its answer. */
  async ask(state: string, visit: number, request: () => InputRequest): Promise<Answer> {
    // The change is serialized; waiting for the answer is not.
    const { promise } = await this.serial(() => this.askNow(state, visit, request));
    return promise;
  }

  private async askNow(state: string, visit: number, request: () => InputRequest) {
    const existing = this.entries.get(this.id(state, request().id));
    if (existing) {
      if (existing.record.type !== "request") {
        throw new Error(`"${existing.record.key}" of ${state} is a view, not a request`);
      }
      return { promise: (existing.answered as Deferred<Answer>).promise };
    }
    const opened = request();
    if (opened.display) opened.display = await this.resolve(opened.display);
    const entry: Entry = {
      record: { type: "request", state, visit, key: opened.id, request: opened },
      answered: deferred(),
    };
    this.entries.set(this.id(state, opened.id), entry);
    await this.options.onChange("opened", structuredClone(entry.record));
    return { promise: (entry.answered as Deferred<Answer>).promise };
  }

  /** Offers an action on a view of a visit; resolves with its first run. */
  async action(state: string, visit: number, name: string, label: string, on: string) {
    const { promise } = await this.serial(() => this.actionNow(state, visit, name, label, on));
    return promise;
  }

  private async actionNow(state: string, visit: number, name: string, label: string, on: string) {
    let entry = this.entries.get(this.id(state, on));
    if (!entry) {
      entry = { record: { type: "view", state, visit, key: on, blocks: [] } };
      this.entries.set(this.id(state, on), entry);
    }
    const record = entry.record;
    if (record.type !== "view") throw new Error(`"${on}" of ${state} is a request, not a view`);
    entry.ran ??= new Map();
    let waiting = entry.ran.get(name);
    if (!waiting) {
      waiting = deferred();
      entry.ran.set(name, waiting);
    }
    const offered = record.actions?.[name];
    if (offered?.run) waiting.resolve(structuredClone(offered.run));
    else if (!offered || offered.label !== label) {
      record.actions = { ...record.actions, [name]: { label } };
      await this.options.onChange("shown", structuredClone(record));
    }
    return { promise: waiting.promise };
  }

  /** Requests claimed by an answer being made: the first claim wins, at call time. */
  private readonly claimed = new Set<string>();

  /**
   * Why an answer to a request would be refused now: `gone` (no such request), `stale` (answered,
   * or claimed by an answer being made), `invalid` (the write does not fit); undefined when not.
   */
  check(state: string, key: string, write: AnswerWrite): DataOutcome | undefined {
    const entry = this.entries.get(this.id(state, key));
    if (entry?.record.type !== "request") return refuse("gone", `no request ${key} in ${state}`);
    const request = entry.record.request;
    if (request.status !== "open") {
      return refuse("stale", `${key} is ${request.status} by ${answerer(request)}`);
    }
    if (this.claimed.has(this.id(state, key))) return refuse("stale", `${key} is being answered`);
    const problem = answerProblem(request, write);
    return problem ? refuse("invalid", problem) : undefined;
  }

  /**
   * Claims a request for an answer at once (refused as {@link check} says): from now on other
   * answers are refused `stale`. The claim is then either applied with its actor, which records
   * the answer, or released.
   */
  claim(
    state: string,
    key: string,
    write: AnswerWrite,
  ):
    | {
        refused: DataOutcome;
      }
    | {
        /**
         * Records the answer; `recorded` replaces the write (a files answer's references), and
         * `uploadedBy` names who uploaded each of its files.
         */
        apply(
          actor: Actor,
          recorded?: AnswerWrite,
          uploadedBy?: Record<string, Actor>,
        ): Promise<DataOutcome>;
        release(): void;
      } {
    const refused = this.check(state, key, write);
    if (refused) return { refused };
    const id = this.id(state, key);
    this.claimed.add(id);
    const release = () => {
      this.claimed.delete(id);
    };
    return {
      release,
      apply: (actor, recorded = write, uploadedBy = undefined) =>
        this.serial(async () => {
          try {
            return await this.answerNow(state, key, recorded, actor, uploadedBy);
          } finally {
            release();
          }
        }),
    };
  }

  /** Answers an open request: claimed at once, then recorded (see {@link claim}). */
  answer(state: string, key: string, write: AnswerWrite, actor: Actor): Promise<DataOutcome> {
    const claim = this.claim(state, key, write);
    return "refused" in claim ? Promise.resolve(claim.refused) : claim.apply(actor);
  }

  private async answerNow(
    state: string,
    key: string,
    write: AnswerWrite,
    actor: Actor,
    uploadedBy?: Record<string, Actor>,
  ): Promise<DataOutcome> {
    const entry = this.entries.get(this.id(state, key));
    if (entry?.record.type !== "request") return refuse("gone", `no request ${key} in ${state}`);
    const request = entry.record.request;
    if (request.status !== "open") {
      return refuse("stale", `${key} is ${request.status} by ${answerer(request)}`);
    }
    const problem = answerProblem(request, write);
    if (problem) return refuse("invalid", problem);
    request.status = write.action === "accept" ? "answered" : "declined";
    request.answer = structuredClone(write);
    request.answeredBy = structuredClone(actor);
    request.answeredAt = this.options.now();
    if (uploadedBy && Object.keys(uploadedBy).length)
      request.uploadedBy = structuredClone(uploadedBy);
    await this.options.onChange("answered", structuredClone(entry.record), actor);
    this.settleAnswer(entry);
    return { accepted: true };
  }

  /** Runs an offered action once: refused `gone` without it, `disabled` once it ran. */
  run(
    state: string,
    key: string,
    name: string,
    input: Record<string, unknown>,
    actor: Actor,
  ): Promise<DataOutcome> {
    return this.serial(() => this.runNow(state, key, name, input, actor));
  }

  private async runNow(
    state: string,
    key: string,
    name: string,
    input: Record<string, unknown>,
    actor: Actor,
  ): Promise<DataOutcome> {
    const entry = this.entries.get(this.id(state, key));
    const record = entry?.record;
    const offered = record?.type === "view" ? record.actions?.[name] : undefined;
    if (!entry || !record || !offered)
      return refuse("gone", `no action ${name} on ${key} in ${state}`);
    if (offered.run) return refuse("disabled", `${name} already ran`);
    const run: ActionRunRecord = {
      input: structuredClone(input ?? {}),
      actor: structuredClone(actor),
      at: this.options.now(),
    };
    offered.run = run;
    await this.options.onChange("ran", structuredClone(record), actor, name);
    entry.ran?.get(name)?.resolve(structuredClone(run));
    return { accepted: true };
  }

  /**
   * Applies a request's deadline: answers it with its default (`answeredBy: "deadline"`) when
   * `onExpiry` is `default` and it has one, else expires it (its ask rejects with a
   * {@link RequestExpiredError}). Nothing happens to a request no longer open, or being answered:
   * the first one wins.
   */
  expire(state: string, key: string, onExpiry: "expire" | "default"): Promise<void> {
    return this.serial(async () => {
      const entry = this.entries.get(this.id(state, key));
      if (entry?.record.type !== "request" || this.claimed.has(this.id(state, key))) return;
      const request = entry.record.request;
      if (request.status !== "open") return;
      if (onExpiry === "default" && request.default !== undefined) {
        request.status = "answered";
        request.answer = { action: "accept", value: structuredClone(request.default) };
        request.answeredBy = "deadline";
        request.answeredAt = this.options.now();
        await this.options.onChange("answered", structuredClone(entry.record));
        this.settleAnswer(entry);
        return;
      }
      request.status = "expired";
      await this.options.onChange("expired", structuredClone(entry.record));
      entry.answered?.reject(new RequestExpiredError(key));
    });
  }

  /** Withdraws every open request (a cancelled run): their asks reject. */
  withdraw(): Promise<void> {
    return this.serial(async () => {
      for (const entry of this.entries.values()) {
        if (entry.record.type !== "request" || entry.record.request.status !== "open") continue;
        entry.record.request.status = "withdrawn";
        await this.options.onChange("withdrawn", structuredClone(entry.record));
        entry.answered?.reject(new RequestWithdrawnError(entry.record.key));
      }
    });
  }

  /** Removes the records of a visit that ended; its waiting asks and actions are rejected. */
  end(state: string, visit: number): Promise<void> {
    return this.serial(() => this.endNow(state, visit));
  }

  private async endNow(state: string, visit: number) {
    for (const [id, entry] of [...this.entries]) {
      if (entry.record.state !== state || entry.record.visit !== visit) continue;
      this.entries.delete(id);
      const ended = new Error(`${state} exited`);
      entry.answered?.reject(ended);
      for (const waiting of entry.ran?.values() ?? []) waiting.reject(ended);
      await this.options.onRemoved(entry.record);
    }
  }

  private settleAnswer(entry: Entry) {
    if (entry.record.type !== "request") return;
    const { answer, answeredBy, answeredAt, uploadedBy } = entry.record.request;
    if (!answer || !answeredBy || answeredAt === undefined) return;
    entry.answered?.resolve({
      ...structuredClone(answer),
      answeredBy: structuredClone(answeredBy),
      answeredAt,
      ...(uploadedBy ? { uploadedBy: structuredClone(uploadedBy) } : {}),
    });
  }
}

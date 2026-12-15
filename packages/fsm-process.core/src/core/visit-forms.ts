// An instance's form records (forms.ts) with their publication: every change a handler, a person
// or the clock makes is written to the records at once (synchronously), then published, one at a
// time and in order: the engine records it (`onData`, awaited), then the triggers watching it are
// told. Nothing waits for a person here: handlers open forms and offer actions, and read them back
// as data; triggers observe them (statewalker-root#694).
//
// Agent calls ask through forms too: an adapter that resumes from a transcript ends its turn on an
// open form (`request`), and the visit waits until it closes (`whenClosed`), a wait a reload
// restores (statewalker-fsm#152). Other adapters' calls still hold their ask until it closes
// (`ask`), which a reload fails.
import type { AskSpec } from "../definitions/index.ts";
import type {
  ActionState,
  Answer,
  AnswerWrite,
  AskOverrides,
  DisplayBlock,
  InputRequest,
  ShowContent,
  StateDataRecord,
} from "./context.ts";
import {
  answerOf,
  type DataOutcome,
  type FormChange,
  type FormChangeKind,
  type FormDraft,
  Forms,
  isOpen,
  openRequest,
  toBlocks,
} from "./forms.ts";
import type { Actor } from "./ports.ts";

export type VisitFormsOptions = {
  now(): number;
  /** Records a change (awaited) before the triggers hear of it. */
  onChange(
    change: FormChangeKind,
    record: StateDataRecord,
    actor?: Actor,
    action?: string,
  ): Promise<void>;
  /** Records the removal of a record (its visit ended). */
  onRemoved(record: StateDataRecord): Promise<void>;
  /** Tells the triggers that the form `key` changed. */
  changed(key: string): void;
  /** Fills in what the engine adds to display blocks (file references) before they are shown. */
  resolve?(blocks: DisplayBlock[]): Promise<DisplayBlock[]>;
  /** Reads a file of the instance's own data (an edit-document's text). */
  readFile(path: string): Promise<string | undefined>;
  /** A publication failed (a show whose blocks do not resolve): the visit fails. */
  onError?(record: { state: string; visit: number; key: string }, error: unknown): void;
};

const CLOSED = new Set<FormChangeKind>(["answered", "expired", "withdrawn"]);

/** The form records of an instance's active visits, and their publication. */
export class VisitForms {
  readonly records = new Forms();
  private queue: Promise<unknown> = Promise.resolve();
  /** Agent calls waiting for a form to close, by state and key. */
  private readonly waiting = new Map<string, Set<(record?: StateDataRecord) => void>>();

  constructor(private readonly options: VisitFormsOptions) {}

  /** Runs `task` after the publications queued before it. */
  private serial<T>(task: () => Promise<T>): Promise<T> {
    const next = this.queue.then(task);
    this.queue = next.catch(() => {});
    return next;
  }

  /** Resolves once every publication queued so far is done. */
  idle(): Promise<void> {
    return this.serial(async () => {});
  }

  private async publishNow(change: FormChange) {
    await this.options.onChange(change.change, change.record, change.actor, change.action);
    if (change.change !== "drafted") this.options.changed(change.record.key);
    if (CLOSED.has(change.change)) {
      this.settle(change.record.state, change.record.key, change.record);
    }
  }

  private publish(change: FormChange | undefined): Promise<void> {
    return change ? this.serial(() => this.publishNow(change)) : this.idle();
  }

  private resolve(blocks: DisplayBlock[]) {
    return this.options.resolve ? this.options.resolve(blocks) : Promise.resolve(blocks);
  }

  get(state: string, key: string) {
    return this.records.get(state, key);
  }

  list(): StateDataRecord[] {
    return this.records.records();
  }

  /** The live records, uncopied: to read only (Forms.live). */
  live(): Iterable<Readonly<StateDataRecord>> {
    return this.records.live();
  }

  restore(records: unknown) {
    this.records.restore(records);
  }

  /**
   * Shows `content` under `key`; unchanged content changes nothing. Blocks without files are
   * written at once (records keep the order of the calls); file blocks get their references first.
   */
  show(state: string, visit: number, key: string, content: ShowContent): void {
    const blocks = toBlocks(content);
    if (!blocks.some((b) => b.kind === "file")) {
      void this.publish(this.records.show(state, visit, key, blocks)).catch((error) =>
        this.options.onError?.({ state, visit, key }, error),
      );
      return;
    }
    void this.serial(async () => {
      const change = this.records.show(state, visit, key, await this.resolve(blocks));
      if (change) await this.publishNow(change);
    }).catch((error) => this.options.onError?.({ state, visit, key }, error));
  }

  /**
   * Opens the declared form `id` for a visit, or returns the one it opened before, as it is now.
   * A new form's deadline counts from now; an edit-document opens with its document's text and
   * display blocks get their file references, both filled in before its opening is published.
   */
  open(
    state: string,
    visit: number,
    id: string,
    spec: AskSpec,
    overrides: AskOverrides = {},
    deadlineMs?: number,
  ): InputRequest {
    const deadline = deadlineMs !== undefined ? this.options.now() + deadlineMs : undefined;
    const { request, change } = this.records.open(state, visit, id, () =>
      openRequest(id, spec, overrides, deadline),
    );
    if (change) {
      const document = spec.document && overrides.default === undefined ? spec.document : undefined;
      void this.serial(async () => {
        const patch: Partial<Pick<InputRequest, "default" | "display">> = {};
        if (document) patch.default = { text: (await this.options.readFile(document.path)) ?? "" };
        if (request.display) patch.display = await this.resolve(request.display);
        const record = this.records.fill(state, id, patch) ?? change.record;
        await this.publishNow({ ...change, record });
      }).catch((error) => this.options.onError?.({ state, visit, key: id }, error));
    }
    return request;
  }

  /** Offers an action on the view `on`; returns it as it is now. */
  offer(state: string, visit: number, name: string, label: string, on: string): ActionState {
    const { action, change } = this.records.offer(state, visit, name, label, on);
    if (change) void this.publish(change).catch(() => {});
    return action;
  }

  check(state: string, key: string, write: AnswerWrite) {
    return this.records.check(state, key, write);
  }

  /** Answers an open form; resolves once the answer is recorded. */
  async answer(
    state: string,
    key: string,
    write: AnswerWrite,
    actor: Actor,
    uploadedBy?: Record<string, Actor>,
  ): Promise<DataOutcome> {
    const result = this.records.answer(state, key, write, actor, this.options.now(), uploadedBy);
    await this.publish(result.change);
    return result.outcome;
  }

  /** Keeps a draft of an open form; resolves once it is recorded. */
  async draft(state: string, key: string, draft: FormDraft, actor: Actor): Promise<DataOutcome> {
    const result = this.records.draft(state, key, draft);
    await this.publish(result.change && { ...result.change, actor: structuredClone(actor) });
    return result.outcome;
  }

  /** Runs an offered action once; resolves once the run is recorded. */
  async run(
    state: string,
    key: string,
    name: string,
    input: Record<string, unknown>,
    actor: Actor,
  ): Promise<DataOutcome> {
    const result = this.records.run(state, key, name, input, actor, this.options.now());
    await this.publish(result.change);
    return result.outcome;
  }

  /** A form's deadline passed: it expires, or takes its default. */
  expire(state: string, key: string, onExpiry: "expire" | "default"): Promise<void> {
    return this.publish(this.records.expire(state, key, onExpiry, this.options.now()));
  }

  /** Withdraws every open form (a cancelled run). */
  withdraw(): Promise<void> {
    const changes = this.records.withdraw();
    return this.serial(async () => {
      for (const change of changes) await this.publishNow(change);
    });
  }

  /** Removes the records of a visit that ended. */
  end(state: string, visit: number): Promise<void> {
    const removed = this.records.end(state, visit);
    return this.serial(async () => {
      for (const record of removed) {
        this.settle(record.state, record.key);
        await this.options.onRemoved(record);
        this.options.changed(record.key);
      }
    });
  }

  // ---- agent asks (until agent calls become jobs) -----------------------------------------------

  /**
   * An agent tool's ask: opens `request` for the visit (or finds the one it opened before) and
   * resolves with its answer once a person answered it, or rejects once it closed unanswered or
   * its visit ended.
   */
  /** Whether a call waits for one of these forms to close (`ask`, `whenClosed`). */
  get awaiting(): boolean {
    return this.waiting.size > 0;
  }

  async ask(state: string, visit: number, request: InputRequest): Promise<Answer> {
    const { change } = this.records.open(state, visit, request.id, () => structuredClone(request));
    if (change) await this.publish(change);
    const current = this.records.get(state, request.id);
    if (current && !isOpen(current)) return answerOf(current);
    const id = `${state}\u0000${request.id}`;
    const record = await new Promise<StateDataRecord | undefined>((resolve) => {
      const set = this.waiting.get(id) ?? new Set();
      set.add(resolve);
      this.waiting.set(id, set);
    });
    if (!record) throw new Error(`${state} exited`);
    return answerOf(record);
  }

  /**
   * An agent tool's ask that does not wait: opens `request` for the visit (or finds the one it
   * opened before); its answer once closed, undefined while open; throws when it closed unanswered.
   */
  async request(state: string, visit: number, request: InputRequest): Promise<Answer | undefined> {
    const { change } = this.records.open(state, visit, request.id, () => structuredClone(request));
    if (change) await this.publish(change);
    const current = this.records.get(state, request.id);
    return current && !isOpen(current) ? answerOf(current) : undefined;
  }

  /**
   * Resolves once the form `key` of `state` is closed (with its record), or with undefined when its
   * visit ended or it is not there. Resolves at once when it is closed already.
   */
  whenClosed(state: string, key: string): Promise<StateDataRecord | undefined> {
    const current = this.records.get(state, key);
    if (!current) return Promise.resolve(undefined);
    if (!isOpen(current)) return Promise.resolve(structuredClone(current));
    const id = `${state}\u0000${key}`;
    return new Promise((resolve) => {
      const set = this.waiting.get(id) ?? new Set();
      set.add(resolve);
      this.waiting.set(id, set);
    });
  }

  private settle(state: string, key: string, record?: StateDataRecord) {
    const id = `${state}\u0000${key}`;
    const set = this.waiting.get(id);
    if (!set) return;
    this.waiting.delete(id);
    for (const resolve of set) resolve(record && structuredClone(record));
  }
}

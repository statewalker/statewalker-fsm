// State views: a run's state data served to every subscriber (a renderer, a CLI, an agent) as A2UI
// surfaces through @statewalker/shared-views' profile. One hub per run; one surface per record,
// its id `<instance>/<state>/<visit>/<key>`. The engine stays the authority: every answer and
// action run goes through the run's data (`engine.data(run)`), which checks the access policy and
// the addressee again and records it; the hub only mirrors.
//
// A request's object (see ../views for its generated form):
//   /request                    the envelope (read-only); status, answeredBy, answeredAt are
//                               written by the engine only
//   /draft/<property>           draft fields: what inputs hold, shared by the subscribers
//   /decline/reason             a draft: a decline's reason
//   /answer                     versioned: the answer write `{action, value | reason}`
//   actions submit (the drafts, an event's `value` laid over them) and decline
// A view's object: its blocks at /blocks, an action per offered action.
import {
  type A2uiComponent,
  type ActionRefusal,
  defineViewType,
  type FieldSchema,
  type FieldWrite,
  type Outcome,
  type Port,
  serve,
  ViewHub,
  ViewObject,
  type ViewType,
} from "@statewalker/shared-views";
import {
  type Actor,
  type AnswerSchema,
  type AnswerWrite,
  answerProblem,
  type DataAddress,
  type DataOutcome,
  type DisplayBlock,
  type Engine,
  type Extension,
  type InputRequest,
  type RequestProperty,
  type RunData,
  type StateDataRecord,
  type SurfaceComponent,
} from "../core/index.ts";
import { parseSurfaceId, REQUEST_PATHS, requestDraftPath, surfaceIdOf } from "./surface-model.ts";

export type StateViewRecord = Extract<StateDataRecord, { type: "view" }>;
export type RequestRecord = Extract<StateDataRecord, { type: "request" }>;

/** How state data looks: the generated components and how inputs hold drafts (see ../views). */
export type Surfaces = {
  request(request: InputRequest): A2uiComponent[];
  view(record: StateViewRecord): A2uiComponent[];
  draft: {
    /** A draft field's schema. */
    schema(property: RequestProperty): FieldSchema;
    /** A value as the input of its property holds it. */
    toInput(property: RequestProperty, value: unknown): unknown;
    /** An input's value as the answer's; undefined when empty. */
    fromInput(property: RequestProperty, raw: unknown): unknown;
  };
};

export type StateViewsOptions = {
  surfaces: Surfaces;
  /** The catalog the surfaces name (shared-views' default when absent). */
  catalogId?: string;
};

export type StateViews = {
  /** Plugs into an engine. */
  extension: Extension;
  /**
   * Connects an actor, as the host identified it, to a run's views over `port` (the A2UI
   * profile). The server names the client: the `clientId` of its hello is replaced. Resolves
   * once the actor's access is known; returns the function that disconnects.
   */
  connect(run: string, actor: Actor, port: Port): Promise<() => void>;
  /** The hub of a run, once it has views. */
  hub(run: string): Promise<ViewHub | undefined>;
  /**
   * The state data a surface id names (`<instance>/<state>/<visit>/<key>`), for transfers that
   * name a surface; undefined when it is not one.
   */
  addressOf(run: string, surface: string): DataAddress | undefined;
};

/** The writer id of the engine's own writes. */
export const ENGINE_WRITER = "engine";

const formatSize = (size: number) =>
  size < 1024
    ? `${size} B`
    : size < 1048576
      ? `${(size / 1024).toFixed(1)} KiB`
      : `${(size / 1048576).toFixed(1)} MiB`;

/** A block's plain Markdown: what a renderer without the block's own component shows. */
function blockText(block: DisplayBlock): string {
  switch (block.kind) {
    case "markdown":
      return block.text;
    case "progress": {
      const percent = block.value === undefined ? "…" : `${Math.round(block.value * 100)}%`;
      return block.label ? `${block.label}: ${percent}` : percent;
    }
    case "citation": {
      const title = block.url ? `[${block.title}](${block.url})` : block.title;
      return block.quote ? `> ${block.quote}\n\n— ${title}` : `— ${title}`;
    }
    case "file": {
      const name = block.file?.name ?? block.path ?? block.uri ?? "";
      const label = block.label ? `${block.label}: ` : "";
      return `${label}${name}${block.file ? ` (${formatSize(block.file.size)})` : ""}`;
    }
  }
}

/** Display blocks as the surfaces' data model holds them: each with its plain `text`. */
export function blockData(blocks: DisplayBlock[]) {
  return blocks.map((block) => ({ ...block, text: blockText(block) }));
}

const draftField = (property: string) => `draft_${property}`;
const REASON = "decline_reason";
const isDraftField = (field: string) => field === REASON || field.startsWith("draft_");
const STATUS_FIELDS = ["status", "answeredBy", "answeredAt"] as const;

/** Who answered a request, as a client sees it: an actor's id, or `deadline`. */
const answererId = (by: InputRequest["answeredBy"]) => (typeof by === "string" ? by : by?.id);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** The engine's view objects: they define their fields and actions as they are built. */
class EngineView extends ViewObject {
  defineField(
    name: string,
    schema: FieldSchema,
    value: unknown,
    policy: "draft" | "versioned",
    required = false,
  ) {
    this.addField(name, schema, value, policy, { required });
  }

  defineAction(name: string, label: string, enabled = true, submit = false) {
    this.addAction(name, label, enabled, { submit });
  }
}

/** A request as a view object. */
class RequestView extends EngineView {
  address!: DataAddress;
  request!: InputRequest;
  /** A hand-written surface, when the state supplies one. */
  surface?: SurfaceComponent[];
  /** Set as soon as an answer is accepted here, before the engine records it: first wins. */
  answered = false;
}

/** A view (what a state shows, the actions it offers) as a view object. */
class StateView extends EngineView {
  address!: DataAddress;
  record!: StateViewRecord;
}

/** Refusals the shared-views hub passes through from a handler (it types only two). */
const refusal = (outcome: DataOutcome): ActionRefusal | undefined =>
  outcome.accepted ? undefined : ({ refusal: outcome.refusal, detail: outcome.detail } as never);

type Client = { actor: Actor; read: boolean; answer: Map<string, boolean> };

/** The hub of one run: answers to `/answer` are checked here before they are applied. */
class RunHub extends ViewHub {
  constructor(
    types: Record<string, ViewType>,
    private readonly views: RunViews,
  ) {
    super(types, {
      access: {
        canSee: (client, object) => views.canSee(client, object),
        canWrite: (client, object, field) => views.canWrite(client, object, field),
      },
    });
  }

  override write(w: FieldWrite): Outcome {
    const object = this.get(w.id);
    if (!(object instanceof RequestView) || w.by === ENGINE_WRITER) return super.write(w);
    if (w.field !== "answer") {
      const outcome = super.write(w);
      // A draft written by a subscriber is kept in the request's record (statewalker-root#694).
      if (outcome.accepted && !outcome.duplicate && isDraftField(w.field)) {
        void this.views.draft(object, w.by);
      }
      return outcome;
    }
    if (!this.canSee(w.by, object)) return { accepted: false, refusal: "gone" };
    if (!this.canWrite(w.by, object, w.field)) {
      return { accepted: false, refusal: "not-writable", detail: w.field };
    }
    const closed = this.views.closed(object);
    if (closed) return closed;
    const problem = answerProblem(object.request, w.value as AnswerWrite);
    if (problem) return { accepted: false, refusal: "invalid", detail: problem };
    // The engine's own view: an answer it is recording, or a state that exited, refuses this one.
    const refused = this.views.check(object, w.value as AnswerWrite);
    if (refused) return refused;
    const outcome = super.write(w);
    if (outcome.accepted && !outcome.duplicate) {
      void this.views.answer(object, w.value as AnswerWrite, w.by);
    }
    return outcome;
  }
}

/** The views of one run. */
class RunViews {
  readonly types: Record<string, ViewType> = {};
  readonly hub: RunHub;
  readonly clients = new Map<string, Client>();
  private readonly handled = new Set<string>();

  constructor(
    readonly run: string,
    private readonly engine: Engine,
    private readonly data: RunData,
    private readonly options: StateViewsOptions,
    private readonly surfacesOf: (
      instance: string,
      state: string,
    ) => Promise<Record<string, SurfaceComponent[]>>,
  ) {
    this.hub = new RunHub(this.types, this);
  }

  canSee(client: string, _object: ViewObject): boolean {
    return client === ENGINE_WRITER || this.clients.get(client)?.read === true;
  }

  canWrite(client: string, object: ViewObject, field: string): boolean {
    if (client === ENGINE_WRITER) return true;
    if (!(object instanceof RequestView)) return false;
    if ((STATUS_FIELDS as readonly string[]).includes(field)) return false;
    return this.clients.get(client)?.answer.get(object.id) === true;
  }

  /** Why an answer to a request is refused before its checks: it is answered already. */
  closed(object: RequestView): Outcome | undefined {
    if (!object.answered && object.request.status === "open") return undefined;
    const by = answererId(object.request.answeredBy);
    return {
      accepted: false,
      refusal: "stale",
      detail: `${object.request.id} is ${object.request.status}${by ? ` by ${by}` : ""}`,
    };
  }

  /** The engine's refusal of an answer now, as the hub's outcome. */
  check(object: RequestView, write: AnswerWrite): Outcome | undefined {
    const refused = this.data.check(object.address, write);
    return refused && !refused.accepted ? (refused as Outcome) : undefined;
  }

  /**
   * Records an answer accepted by the hub. The engine claims the request at once (this runs
   * synchronously up to its first wait), so only an access change since the client connected can
   * still refuse it; the hub then shows the engine's record again.
   */
  async answer(object: RequestView, write: AnswerWrite, client: string): Promise<DataOutcome> {
    const actor = this.clients.get(client)?.actor;
    if (!actor) return { accepted: false, refusal: "not-writable" };
    object.answered = true;
    const outcome = await this.data.answer(object.address, write, actor);
    if (!outcome.accepted && this.hub.get(object.id) === object) {
      const record = this.data
        .list()
        .find((i) => surfaceIdOf(i.instance, i.record) === object.id)?.record;
      if (record?.type === "request" && record.request.status !== "open") {
        this.updateStatus(object, record.request);
      } else {
        object.answered = false;
        this.hub.write({ id: object.id, field: "answer", value: null, by: ENGINE_WRITER });
      }
    }
    return outcome;
  }

  /**
   * Keeps the request's drafts (every draft field as its input holds it, and a decline's reason)
   * in its record, written by the client's actor; a refusal changes nothing here.
   */
  async draft(object: RequestView, client: string): Promise<void> {
    const actor = this.clients.get(client)?.actor;
    if (!actor || object.answered) return;
    const value: Record<string, unknown> = {};
    for (const key of Object.keys(object.request.schema.properties)) {
      value[key] = object.value(draftField(key));
    }
    const reason = object.value(REASON);
    const draft = { value, ...(typeof reason === "string" && reason ? { reason } : {}) };
    await this.data.draft(object.address, draft, actor).catch(() => undefined);
  }

  /** Access of a client to one request: `run.answer` and the addressee, asked once. */
  private async resolve(client: Client, object: RequestView) {
    client.answer.set(object.id, await this.data.mayAnswer(object.address, client.actor));
  }

  /**
   * Registers a client, then resolves its access. Registered first, it is resolved for every
   * request opened from now on too (see `sync`), so none opened meanwhile is missed.
   */
  async addClient(id: string, actor: Actor) {
    const client: Client = { actor, read: false, answer: new Map() };
    this.clients.set(id, client);
    const target = { run: this.run };
    client.read = await this.engine.ports.policy.can(actor, "run.read", target);
    for (const object of this.hub.list()) {
      if (object instanceof RequestView && !client.answer.has(object.id)) {
        await this.resolve(client, object);
      }
    }
  }

  /** Brings the hub in line with the run's data (on start, and after a resume). */
  async build() {
    for (const { instance, record } of this.data.list()) await this.sync(instance, record);
  }

  async sync(instance: string, record: StateDataRecord) {
    const id = surfaceIdOf(instance, record);
    const current = this.hub.get(id);
    const address = { instance, state: record.state, key: record.key };
    if (record.type === "view") {
      if (current instanceof StateView && JSON.stringify(current.record) === JSON.stringify(record))
        return;
      if (current) this.hub.remove(id);
      this.hub.publish(this.viewObject(id, address, record));
      return;
    }
    if (current instanceof RequestView) {
      this.updateStatus(current, record.request);
      if (record.request.status === "open") this.updateDraft(current, record.draft);
      return;
    }
    const surfaces = await this.surfacesOf(instance, record.state);
    const object = this.requestObject(id, address, record, surfaces[record.key]);
    for (const client of this.clients.values()) await this.resolve(client, object);
    if (this.hub.get(id)) return;
    this.hub.publish(object);
  }

  remove(instance: string, record: { state: string; visit: number; key: string }) {
    this.hub.remove(surfaceIdOf(instance, record));
  }

  /** A draft the record holds (written elsewhere, or restored) shown in the draft fields. */
  private updateDraft(object: RequestView, draft: RequestRecord["draft"]) {
    if (!draft) return;
    const fields: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(draft.value)) fields[draftField(key)] = value;
    if (draft.reason !== undefined) fields[REASON] = draft.reason;
    for (const [field, value] of Object.entries(fields)) {
      if (JSON.stringify(object.value(field)) === JSON.stringify(value)) continue;
      this.hub.write({ id: object.id, field, value, by: ENGINE_WRITER });
    }
  }

  private updateStatus(object: RequestView, request: InputRequest) {
    object.request = structuredClone(request);
    if (request.status !== "open") object.answered = true;
    const values = {
      status: request.status,
      answeredBy: answererId(request.answeredBy) ?? null,
      answeredAt: request.answeredAt ?? null,
      answer: request.answer ?? null,
    };
    for (const [field, value] of Object.entries(values)) {
      if (JSON.stringify(object.value(field)) === JSON.stringify(value)) continue;
      this.hub.write({ id: object.id, field, value, by: ENGINE_WRITER });
    }
  }

  private viewObject(id: string, address: DataAddress, record: StateViewRecord) {
    const object = new StateView(id);
    object.type = "fsm.view";
    object.address = address;
    object.record = structuredClone(record);
    object.data = { blocks: blockData(record.blocks) };
    for (const [name, action] of Object.entries(record.actions ?? {})) {
      object.defineAction(name, action.label, !action.run);
      this.handleViewAction(name);
    }
    this.types["fsm.view"] ??= defineViewType<StateView>({
      type: "fsm.view",
      create: (viewId) => new StateView(viewId),
      a2ui: {
        fields: {},
        data: (o) => ({ blocks: blockData(o.record.blocks) }),
        components: (o) => this.options.surfaces.view(o.record),
      },
    });
    return object;
  }

  private handleViewAction(name: string) {
    const key = `fsm.view/${name}`;
    if (this.handled.has(key)) return;
    this.handled.add(key);
    this.hub.handle("fsm.view", name, async ({ object, input, by }) => {
      const view = object as StateView;
      const actor = this.clients.get(by)?.actor;
      if (!actor) return refusal({ accepted: false, refusal: "not-writable" });
      return refusal(await this.data.run(view.address, name, input, actor));
    });
  }

  private requestObject(
    id: string,
    address: DataAddress,
    record: RequestRecord,
    surface: SurfaceComponent[] | undefined,
  ) {
    const { surfaces } = this.options;
    const { request, draft } = record;
    const object = new RequestView(id);
    const properties = Object.keys(request.schema.properties);
    object.type = `fsm.request:${JSON.stringify(properties)}${surface ? `:${id}` : ""}`;
    object.address = address;
    object.request = structuredClone(request);
    object.surface = surface;
    object.title = request.message;
    const required = new Set(request.schema.required ?? []);
    for (const [key, property] of Object.entries(request.schema.properties)) {
      const fallback = "default" in property ? property.default : undefined;
      // A draft kept in the record (a restored run) is what the inputs held.
      const initial =
        draft && Object.hasOwn(draft.value, key)
          ? draft.value[key]
          : surfaces.draft.toInput(property, request.default?.[key] ?? fallback);
      object.defineField(
        draftField(key),
        surfaces.draft.schema(property),
        initial,
        "draft",
        required.has(key),
      );
    }
    object.defineField(REASON, { type: "string", title: "Reason" }, draft?.reason ?? "", "draft");
    object.defineField("answer", { type: "object", nullable: true }, null, "versioned");
    for (const field of STATUS_FIELDS) {
      const initial = field === "status" ? request.status : null;
      object.defineField(field, { nullable: true }, initial, "versioned");
    }
    object.defineAction("submit", "Submit", true, true);
    object.defineAction("decline", "Decline");
    this.requestType(object.type, properties, surface);
    if (request.status !== "open") this.updateStatus(object, request);
    return object;
  }

  /** The view type of requests with these properties (field paths depend on them). */
  private requestType(type: string, properties: string[], surface?: SurfaceComponent[]) {
    if (this.types[type]) return;
    const fields: Record<string, string> = {
      [REQUEST_PATHS.answer]: "answer",
      [REQUEST_PATHS.declineReason]: REASON,
      [REQUEST_PATHS.status]: "status",
      [REQUEST_PATHS.answeredBy]: "answeredBy",
      [REQUEST_PATHS.answeredAt]: "answeredAt",
    };
    for (const p of properties) fields[requestDraftPath(p)] = draftField(p);
    this.types[type] = defineViewType<RequestView>({
      type,
      create: (id) => new RequestView(id),
      a2ui: {
        fields,
        data: (o) => {
          const { status: _s, answeredBy: _b, answeredAt: _a, answer: _w, ...envelope } = o.request;
          if (envelope.display) {
            return { request: { ...envelope, display: blockData(envelope.display) } };
          }
          return { request: envelope };
        },
        components: (o) =>
          surface
            ? (structuredClone(surface) as A2uiComponent[])
            : this.options.surfaces.request(o.request),
      },
    });
    this.hub.handle(type, "submit", async ({ object, input, by }) => {
      const view = object as RequestView;
      const closed = this.closed(view);
      if (closed && !closed.accepted) return refusal(closed as DataOutcome);
      const value = this.valueOf(view, isObject(input.value) ? input.value : {});
      const write: AnswerWrite = { action: "accept", value };
      return this.submit(view, write, by);
    });
    this.hub.handle(type, "decline", async ({ object, input, by }) => {
      const view = object as RequestView;
      const closed = this.closed(view);
      if (closed && !closed.accepted) return refusal(closed as DataOutcome);
      const given = typeof input.reason === "string" ? input.reason : view.value(REASON);
      const write: AnswerWrite = {
        action: "decline",
        reason: typeof given === "string" ? given : "",
      };
      return this.submit(view, write, by);
    });
  }

  /** An answer through an action: checked like a direct write, then recorded by the engine. */
  private async submit(view: RequestView, write: AnswerWrite, by: string) {
    if (!this.canWrite(by, view, "answer")) {
      return refusal({ accepted: false, refusal: "not-writable", detail: "answer" });
    }
    const problem = answerProblem(view.request, write);
    if (problem) return refusal({ accepted: false, refusal: "invalid", detail: problem });
    return refusal(await this.answer(view, write, by));
  }

  /** The answer's value from the drafts, with `over` (an event's own inputs) laid over them. */
  private valueOf(view: RequestView, over: Record<string, unknown>) {
    const schema: AnswerSchema = view.request.schema;
    const value: Record<string, unknown> = {};
    for (const [key, property] of Object.entries(schema.properties)) {
      const raw = Object.hasOwn(over, key) ? over[key] : view.value(draftField(key));
      const v = this.options.surfaces.draft.fromInput(property, raw);
      if (v !== undefined) value[key] = v;
    }
    return value;
  }
}

/** A port whose client's `hello` names the client the server chose. */
function namedPort(port: Port, clientId: string): Port {
  const wrapped = new Map<unknown, (event: { data: unknown }) => void>();
  const rename = (data: unknown) => {
    const text = typeof data === "string" ? data : undefined;
    let frame: unknown = data;
    if (text !== undefined) {
      try {
        frame = JSON.parse(text);
      } catch {
        return data;
      }
    }
    if (!isObject(frame) || !isObject(frame.hello)) return data;
    const renamed = { ...frame, hello: { ...frame.hello, clientId } };
    return text !== undefined ? JSON.stringify(renamed) : renamed;
  };
  return {
    postMessage: (data) => port.postMessage(data),
    addEventListener(type, listener) {
      const inner = (event: { data: unknown }) => listener({ data: rename(event.data) });
      wrapped.set(listener, inner);
      port.addEventListener(type, inner);
    },
    removeEventListener(type, listener) {
      const inner = wrapped.get(listener);
      if (inner) port.removeEventListener?.(type, inner);
      wrapped.delete(listener);
    },
    start: () => port.start?.(),
  };
}

export function createStateViews(options: StateViewsOptions): StateViews {
  const runs = new Map<string, Promise<RunViews>>();
  let engine: Engine | undefined;
  let clients = 0;

  /** The hand-written surfaces of an instance's process, by state. */
  const surfacesOf = async (run: string, instance: string, state: string) => {
    const snapshot = engine?.snapshot(run)?.find((s) => s.instance === instance);
    if (!engine || !snapshot) return {};
    const loaded = await engine.ports.loader.load(snapshot.hash);
    return loaded.bundle.surfaces?.[state] ?? {};
  };

  const viewsOf = (run: string): Promise<RunViews> | undefined => {
    const existing = runs.get(run);
    if (existing) return existing;
    const data = engine?.data(run);
    if (!engine || !data) return undefined;
    const views = new RunViews(run, engine, data, options, (i, s) => surfacesOf(run, i, s));
    const ready = views.build().then(() => views);
    runs.set(run, ready);
    return ready;
  };

  const extension: Extension = (attached) => {
    engine = attached;
    attached.bus.on("state.data", async ({ run, instance, record }) => {
      const views = await viewsOf(run);
      await views?.sync(instance, record);
    });
    attached.bus.on("state.data.removed", async ({ run, instance, state, visit, key }) => {
      const views = await runs.get(run);
      views?.remove(instance, { state, visit, key });
    });
  };

  return {
    extension,
    async connect(run, actor, port) {
      const views = await viewsOf(run);
      if (!views) throw new Error(`run ${run} is not advanced by this engine`);
      const id = `${actor.kind}:${actor.id}#${++clients}`;
      await views.addClient(id, actor);
      const stop = serve(views.hub, namedPort(port, id), {
        ...(options.catalogId ? { catalogId: options.catalogId } : {}),
      });
      return () => {
        stop();
        views.clients.delete(id);
      };
    },
    hub: async (run) => (await runs.get(run))?.hub,
    addressOf(_run, surface) {
      const id = parseSurfaceId(surface);
      return id && { instance: id.instance, state: id.state, key: id.key };
    },
  };
}

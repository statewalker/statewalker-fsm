// PROTOTYPE - throwaway. The generic, profile-aware A2UI client layer every subscriber shares (the
// React renderer, the text renderer, the agent, the inspector). It owns a web_core
// MessageProcessor (strict validation against the views catalog) and adds what A2UI 1.0 leaves to
// the application:
//
// - writes: a two-way-bound edit is shown at once and sent as callAgentFunction("setData"); it
//   stays pending, laid over the server's value, until its agentFunctionResponse comes back.
//   Messages on one connection are ordered, so every server update that arrives before that
//   response is older than the write (a stale echo for this client) and the pending value keeps
//   winning; after it, the server's value is shown (the client's own, or a later writer's).
// - per-path policy from the surface's profile extension: `continuous` writes are coalesced (one
//   in flight, the newest queued), `versioned` writes carry the object version shown;
// - actions: web_core's action events go out with an action id in metadata.extensions; the outcome
//   comes back at /meta/actions/<event> (sent to this connection only), shown "running" meanwhile;
// - reconnection: hello names the surfaces still shown (the server re-syncs or deletes them), and
//   every pending write is re-sent with its id (the server applies it once).

import {
  type A2uiMetadata,
  type ActionPayload,
  type Catalog,
  type ComponentApi,
  MessageProcessor,
  type RendererErrorMessage,
  STRICT_VALIDATION,
  type SurfaceModel,
} from "@a2ui/web_core";
import {
  A2UI_VERSION,
  type ActionStatus,
  type AgentToRenderer,
  actionStatusPath,
  type ClientFrame,
  type Endpoint,
  type FieldPolicy,
  getPath,
  isWithin,
  type Json,
  onMessages,
  PROFILE,
  pathParts,
  SET_DATA,
  type ServerFrame,
  type SurfaceProfile,
  setPath,
  VERSION_PATH,
  VIEWS_CATALOG_ID,
} from "../views/index.ts";
import { viewsCatalog } from "./catalog.ts";

export type WriteOutcome =
  | { accepted: true; seq: number; duplicate?: boolean; coalesced?: boolean }
  | { accepted: false; refusal: string; detail: string };

export type ActionOutcome = ActionStatus & { removed?: boolean };

export interface Refusal {
  surfaceId: string;
  path: string;
  refusal: string;
  detail: string;
  /** When it arrived (ms). */
  at: number;
}

interface Pending {
  surfaceId: string;
  path: string;
  value: unknown;
  base?: number;
  /** Assigned when sent (`<session>-<n>`): increasing on the wire, kept across reconnections. */
  writeId?: string;
  resolve(o: WriteOutcome): void;
}

interface RunningAction {
  surfaceId: string;
  name: string;
  resolve(o: ActionOutcome): void;
}

export type ClientChange = "created" | "deleted" | "components" | "data" | "refusal" | "action";
export type FrameDirection = "in" | "out";

export interface A2uiClientOptions {
  catalogs?: Catalog<ComponentApi>[];
}

export class A2uiClient {
  readonly processor: MessageProcessor;
  /** What web_core refused (validation), for logs. */
  readonly errors: RendererErrorMessage[] = [];
  /** Writes the server refused (latest last). */
  readonly refusals: Refusal[] = [];
  private readonly server = new Map<string, Json>();
  private pending: Pending[] = [];
  /** Local-only overlays (an action shown "running"): cleared by any server update over them. */
  private readonly overlays = new Map<string, Map<string, unknown>>();
  private readonly running = new Map<string, RunningAction>();
  private readonly lastRuns = new Map<string, Promise<ActionOutcome>>();
  private readonly listeners = new Set<(surfaceId: string, change: ClientChange) => void>();
  private readonly frameListeners = new Set<
    (direction: FrameDirection, frame: unknown, clientId: string) => void
  >();
  /** Names this client instance's writes (a reloaded page starts a new session). */
  readonly session = Math.random().toString(36).slice(2, 8);
  private nextWrite = 1;
  private nextAction = 1;
  private endpoint?: Endpoint;
  private offMessages?: () => void;

  constructor(
    readonly clientId: string,
    options: A2uiClientOptions = {},
  ) {
    this.processor = new MessageProcessor(
      options.catalogs ?? [viewsCatalog],
      (action) => this.onAction(action),
      { validationConfig: STRICT_VALIDATION, errorHandler: (e) => this.errors.push(e) },
    );
  }

  // ---- connection ---------------------------------------------------------------------------

  /** Connects (or reconnects): hello, then every pending write again, with its id. */
  connect(endpoint: Endpoint): this {
    this.offMessages?.();
    this.endpoint = endpoint;
    for (const [id, run] of this.running) {
      run.resolve({ status: "failed", error: "connection lost", actionId: id });
      this.overlays.get(run.surfaceId)?.delete(actionStatusPath(run.name));
    }
    this.running.clear();
    this.offMessages = onMessages(endpoint, (m) => this.receive(m as ServerFrame));
    this.send({
      hello: {
        clientId: this.clientId,
        knownSurfaces: [...this.processor.getSurfaces().keys()],
        supportedCatalogIds: this.processor.catalogs.map((c) => c.id),
      },
    });
    for (const p of this.pending) if (p.writeId) this.sendWrite(p);
    return this;
  }

  onChange(listener: (surfaceId: string, change: ClientChange) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Every frame in and out (the inspector's log). */
  onFrame(listener: (direction: FrameDirection, frame: unknown, clientId: string) => void) {
    this.frameListeners.add(listener);
    return () => {
      this.frameListeners.delete(listener);
    };
  }

  // ---- reading --------------------------------------------------------------------------------

  surfaceIds(): string[] {
    return [...this.processor.getSurfaces().keys()];
  }

  surface(id: string): SurfaceModel | undefined {
    return this.processor.getSurface(id);
  }

  /** The data model as shown here: the server's, pending writes and local overlays on top. */
  model(surfaceId: string): Json {
    return (this.surface(surfaceId)?.dataModel.get("/") as Json) ?? {};
  }

  /** The data model as the server last sent it. */
  serverModel(surfaceId: string): Json {
    return this.server.get(surfaceId) ?? {};
  }

  profile(surfaceId: string): SurfaceProfile | undefined {
    const meta = this.surface(surfaceId)?.metadata as A2uiMetadata | undefined;
    return meta?.extensions?.[PROFILE] as SurfaceProfile | undefined;
  }

  /** The policy the surface declares for a path (undefined: not writable). */
  policy(surfaceId: string, path: string): FieldPolicy | undefined {
    const policies = this.profile(surfaceId)?.policies ?? {};
    const norm = `/${pathParts(path).join("/")}`;
    return Object.hasOwn(policies, norm) ? policies[norm] : undefined;
  }

  hasPending(surfaceId?: string, path?: string): boolean {
    return this.pending.some(
      (p) => (!surfaceId || p.surfaceId === surfaceId) && (!path || overlaps(p.path, path)),
    );
  }

  /** The outcome of the last run of an event on a surface from here. */
  lastRun(surfaceId: string, event: string): Promise<ActionOutcome> | undefined {
    return this.lastRuns.get(`${surfaceId}\n${event}`);
  }

  // ---- writing --------------------------------------------------------------------------------

  /** A two-way-bound edit: shown here at once, sent to the server. */
  write(surfaceId: string, path: string, value: unknown): Promise<WriteOutcome> {
    const policy = this.policy(surfaceId, path);
    return new Promise((resolve) => {
      const p: Pending = { surfaceId, path, value, resolve };
      if (policy === "versioned") {
        const versionPath = this.profile(surfaceId)?.versionPath ?? VERSION_PATH;
        p.base = getPath(this.serverModel(surfaceId), versionPath) as number;
      }
      const same = this.pending.filter((x) => x.surfaceId === surfaceId && x.path === path);
      const queued = same.find((x) => !x.writeId);
      if (policy === "continuous" && queued) {
        // coalesce: the newest value replaces the one waiting behind the write in flight
        queued.resolve({ accepted: true, seq: 0, coalesced: true });
        queued.value = value;
        queued.resolve = resolve;
      } else {
        this.pending.push(p);
        if (!(policy === "continuous" && same.some((x) => x.writeId))) this.sendWrite(p);
      }
      this.refresh(surfaceId, path);
    });
  }

  // ---- internals ------------------------------------------------------------------------------

  private send(frame: ClientFrame) {
    for (const l of [...this.frameListeners]) l("out", frame, this.clientId);
    this.endpoint?.postMessage(JSON.stringify(frame));
  }

  private emit(surfaceId: string, change: ClientChange) {
    for (const l of [...this.listeners]) l(surfaceId, change);
  }

  private sendWrite(p: Pending) {
    p.writeId ??= `${this.session}-${this.nextWrite++}`;
    this.send({
      version: A2UI_VERSION,
      callAgentFunction: {
        surfaceId: p.surfaceId,
        functionCallId: p.writeId,
        callFunction: {
          "@call": SET_DATA,
          args: {
            path: p.path,
            value: p.value,
            ...(p.base !== undefined ? { base: p.base } : {}),
          } as Json,
        },
      },
    });
  }

  private onAction(action: ActionPayload) {
    const actionId = `a${this.nextAction++}`;
    const { surfaceId, name } = action;
    const metadata: A2uiMetadata = {
      ...(action.metadata as A2uiMetadata | undefined),
      extensions: {
        ...((action.metadata as A2uiMetadata | undefined)?.extensions ?? {}),
        [PROFILE]: { actionId },
      },
    };
    const outcome = new Promise<ActionOutcome>((resolve) =>
      this.running.set(actionId, { surfaceId, name, resolve }),
    );
    this.lastRuns.set(`${surfaceId}\n${name}`, outcome);
    const running: ActionStatus = { status: "running", error: "", actionId };
    this.overlay(surfaceId).set(actionStatusPath(name), running);
    this.refresh(surfaceId, actionStatusPath(name));
    this.send({
      version: A2UI_VERSION,
      action: {
        name,
        surfaceId,
        sourceComponentId: action.sourceComponentId,
        timestamp: action.timestamp,
        context: (action.context ?? {}) as Json,
        metadata,
      },
    });
    this.emit(surfaceId, "action");
  }

  private overlay(surfaceId: string) {
    let m = this.overlays.get(surfaceId);
    if (!m) {
      m = new Map();
      this.overlays.set(surfaceId, m);
    }
    return m;
  }

  private process(message: unknown) {
    const errors = this.processor.processMessagesWithErrors([message]);
    this.errors.push(...errors);
  }

  private receive(m: ServerFrame) {
    for (const l of [...this.frameListeners]) l("in", m, this.clientId);
    const msg = m as AgentToRenderer;
    if ("createSurface" in msg) {
      const id = msg.createSurface.surfaceId;
      if (this.surface(id))
        this.process({ version: A2UI_VERSION, deleteSurface: { surfaceId: id } });
      this.server.set(id, structuredClone(msg.createSurface.dataModel ?? {}));
      this.process(msg);
      if (!this.surface(id)) return; // refused by validation
      this.refresh(id, "/");
      this.emit(id, "created");
    } else if ("updateComponents" in msg) {
      this.process(msg);
      this.emit(msg.updateComponents.surfaceId, "components");
    } else if ("updateDataModel" in msg) {
      const { surfaceId, path = "/", value } = msg.updateDataModel;
      if (!this.surface(surfaceId)) return;
      this.server.set(surfaceId, setPath(this.serverModel(surfaceId), path, value));
      const overlays = this.overlays.get(surfaceId);
      for (const key of [...(overlays?.keys() ?? [])])
        if (isWithin(key, path)) overlays?.delete(key);
      this.refresh(surfaceId, path);
      this.settleRuns(surfaceId);
    } else if ("deleteSurface" in msg) {
      const id = msg.deleteSurface.surfaceId;
      this.process(msg);
      this.server.delete(id);
      this.overlays.delete(id);
      this.pending = this.pending.filter((p) => {
        if (p.surfaceId !== id) return true;
        p.resolve({ accepted: false, refusal: "gone", detail: "surface deleted" });
        return false;
      });
      for (const [actionId, run] of [...this.running]) {
        if (run.surfaceId !== id) continue;
        this.running.delete(actionId);
        // A2UI has no place for the outcome of a run that deleted its own surface.
        run.resolve({ status: "done", error: "", actionId, removed: true });
      }
      this.emit(id, "deleted");
    } else if ("agentFunctionResponse" in msg) {
      const { functionCallId, value, error } = msg.agentFunctionResponse;
      const i = this.pending.findIndex((p) => p.writeId === functionCallId);
      if (i < 0) return;
      const [p] = this.pending.splice(i, 1);
      if (error) {
        const r = {
          surfaceId: p.surfaceId,
          path: p.path,
          refusal: error.code,
          detail: error.message,
          at: Date.now(),
        };
        this.refusals.push(r);
        if (this.refusals.length > 20) this.refusals.shift();
        p.resolve({ accepted: false, refusal: error.code, detail: error.message });
        this.emit(p.surfaceId, "refusal");
      } else {
        p.resolve({ accepted: true, ...(value as { seq: number; duplicate?: boolean }) });
      }
      const queued = this.pending.find(
        (x) => x.surfaceId === p.surfaceId && x.path === p.path && !x.writeId,
      );
      if (queued) this.sendWrite(queued);
      this.refresh(p.surfaceId, p.path);
    }
  }

  /** Resolves runs whose outcome the server sent (/meta/actions/<event> with their id). */
  private settleRuns(surfaceId: string) {
    for (const [actionId, run] of [...this.running]) {
      if (run.surfaceId !== surfaceId) continue;
      const status = getPath(this.serverModel(surfaceId), actionStatusPath(run.name)) as
        | ActionStatus
        | undefined;
      if (status?.actionId === actionId && status.status !== "running") {
        this.running.delete(actionId);
        run.resolve(status);
        this.emit(surfaceId, "action");
      }
    }
  }

  /** Puts the value shown at `path` (server, then pending writes, then overlays) into web_core. */
  private refresh(surfaceId: string, path: string) {
    if (!this.surface(surfaceId)) return;
    const norm = `/${pathParts(path).join("/")}`;
    let value = structuredClone(getPath(this.serverModel(surfaceId), norm));
    const layers: Array<[string, unknown]> = [
      ...this.pending
        .filter((p) => p.surfaceId === surfaceId)
        .map((p): [string, unknown] => [p.path, p.value]),
      ...(this.overlays.get(surfaceId) ?? new Map()).entries(),
    ];
    for (const [p, v] of layers) {
      if (isWithin(p, norm)) {
        const rel = relative(p, norm);
        value = rel === "/" ? structuredClone(v) : setPath((value ?? {}) as Json, rel, v);
      } else if (isWithin(norm, p)) {
        value = structuredClone(getPath(v, relative(norm, p)));
      }
    }
    this.process({
      version: A2UI_VERSION,
      updateDataModel: { surfaceId, path: norm, ...(value === undefined ? {} : { value }) },
    });
    this.emit(surfaceId, "data");
  }
}

function relative(inner: string, outer: string): string {
  const a = pathParts(inner);
  const b = pathParts(outer);
  return `/${a.slice(b.length).join("/")}`;
}

function overlaps(a: string, b: string) {
  return isWithin(a, b) || isWithin(b, a);
}

export { VIEWS_CATALOG_ID };

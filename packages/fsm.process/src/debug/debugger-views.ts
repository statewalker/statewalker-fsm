// The debugger's surfaces (statewalker-root#668): one surface per panel (debugger-contract.ts),
// each projecting one engine object through the engine API, for one actor per connection. A
// connection attaches a Debug session to a run, or joins one by id: the connections of one
// session (panels in other tabs or docks) show its picked state, cursor and watches alike, and
// never another session's. A connection to a process definition has no run: its chart only, and
// Start. Commands at the live edge drive Run control; behind it, or in a finished run, they move
// the cursor (time travel only reads).

import {
  bind,
  defineViewType,
  type FieldSchema,
  type Port,
  serve,
  ui,
  ViewHub,
  ViewObject,
  type ViewType,
} from "@statewalker/webrun-views";
import type { Actor } from "../core/index.ts";
import { SURFACE_ROOT } from "../hitl/index.ts";
import {
  DEBUGGER_ACTIONS as A,
  CONTEXT_FIELD,
  DEBUGGER_FIELDS,
  DEBUGGER_PANEL_NAMES,
  DEBUGGER_PANELS,
  type DebuggerContext,
  type DebuggerModels,
  type DebuggerPanel,
  type DebuggerTarget,
  debuggerFieldPath,
} from "./debugger-contract.ts";
import {
  applyDebuggerEffect,
  type DebuggerShared,
  debuggerAction,
  readDebugger,
  readTimeline,
} from "./debugger-projection.ts";
import { type ActorApi, bindActor, type EngineApi } from "./engine-api.ts";

export type DebuggerViewsOptions = {
  /** At most this many instance tracks in the timeline; more are summed up per group (50). */
  maxTracks?: number;
  /** Members per page of an expanded group (100). */
  groupPage?: number;
  /**
   * A live run's moves refresh a connection at most once per this many milliseconds (100):
   * reloads back to back read every instance's last page each, and slowed the run they watched
   * (statewalker-fsm#250). A refresh a person asks for is not delayed.
   */
  liveRefreshMs?: number;
};

export type DebuggerViews = {
  /**
   * Connects a debugger, as the host identified it, over `port` (the A2UI profile): to a run
   * (`run.debug`), attaching a Debug session or joining the one named; or to a process definition.
   * Returns the function that disconnects (detaching the session once its last connection goes).
   */
  connect(target: DebuggerTarget, actor: Actor, port: Port): Promise<() => void>;
};

/** The writer id of the engine's own writes. */
const ENGINE = "engine";

const SCHEMAS: Record<"array" | "object" | "string", FieldSchema> = {
  array: { type: "array" },
  object: { type: "object", nullable: true },
  string: { type: "string", nullable: true },
};

class Panel extends ViewObject {
  project(name: string, schema: FieldSchema, value: unknown) {
    this.addField(name, schema, value);
  }
  defineAction(name: string) {
    this.addAction(name, name, true);
  }
}

const panelType = (panel: DebuggerPanel) => `fsm.debugger.${panel}`;

/** A panel's view type: its fields bound to its component's props of the same names. */
function viewType(panel: DebuggerPanel): ViewType<Panel> {
  const fields = [CONTEXT_FIELD, ...Object.keys(DEBUGGER_FIELDS[panel])];
  return defineViewType<Panel>({
    type: panelType(panel),
    create: (id) => new Panel(id),
    a2ui: {
      fields: Object.fromEntries(fields.map((f) => [debuggerFieldPath(f), f])),
      components: () => [
        ui.card(SURFACE_ROOT, "view"),
        {
          id: "view",
          component: DEBUGGER_PANELS[panel].component,
          ...Object.fromEntries(fields.map((f) => [f, bind(debuggerFieldPath(f))])),
        },
      ],
    },
  });
}

const message = (error: unknown) =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/** What the connections of one Debug session share beside the session itself. */
type Shared = DebuggerShared & {
  connections: Set<Connection>;
  /** Whether these views attached the session (then they detach it with its last connection). */
  attached: boolean;
};

class Connection {
  readonly hub: ViewHub;
  private readonly api: ActorApi;
  private readonly charts = new Map<string, unknown>();
  private running?: Promise<void>;
  private dirty = false;
  closed = false;
  private problem: string | undefined;
  private live = false;

  constructor(
    api: EngineApi,
    readonly actor: Actor,
    readonly target: DebuggerTarget,
    readonly session: string | undefined,
    readonly shared: Shared,
    private readonly options: Required<DebuggerViewsOptions>,
    private readonly onSessionChange: () => void,
  ) {
    // Through `api` itself: a host may wrap its operations (statewalker-fsm#246's test does).
    this.api = bindActor(api, actor);
    const types = Object.fromEntries(DEBUGGER_PANEL_NAMES.map((p) => [panelType(p), viewType(p)]));
    this.hub = new ViewHub(types, {
      access: { canWrite: (by) => by === ENGINE },
    });
    for (const panel of DEBUGGER_PANEL_NAMES) {
      const object = new Panel(panel);
      object.type = panelType(panel);
      object.project(CONTEXT_FIELD, SCHEMAS.object, {});
      for (const [field, kind] of Object.entries(DEBUGGER_FIELDS[panel])) {
        object.project(field, SCHEMAS[kind], kind === "array" ? [] : null);
      }
      for (const action of Object.values(A[panel])) {
        object.defineAction(action);
        this.handle(panel, action);
      }
      this.hub.publish(object);
    }
  }

  // ── actions ──────────────────────────────────────────────────────────────────────────────

  /** Each action does its work (debugger-projection.ts), then the session's views re-read. */
  private handle(panel: DebuggerPanel, action: string) {
    this.hub.handle(panelType(panel), action, async ({ input }) => {
      try {
        const place = { target: this.target, session: this.session, live: this.live };
        const effect = await debuggerAction(
          this.api,
          place,
          panel,
          action,
          input as Record<string, unknown>,
        );
        if (applyDebuggerEffect(this.shared, effect)) this.onSessionChange();
        this.problem = undefined;
      } catch (error) {
        this.problem = message(error);
        void this.refresh();
        return { refusal: "invalid", detail: message(error) };
      }
      await this.refresh();
      return undefined;
    });
  }

  // ── projection ───────────────────────────────────────────────────────────────────────────

  private write(panel: DebuggerPanel, field: string, value: unknown) {
    const object = this.hub.get(panel);
    const v = value === undefined ? null : value;
    if (!object || JSON.stringify(object.value(field)) === JSON.stringify(v)) return;
    this.hub.write({ id: panel, field, value: v, by: ENGINE });
  }

  private model<P extends DebuggerPanel>(panel: P, values: DebuggerModels[P]) {
    for (const field of Object.keys(DEBUGGER_FIELDS[panel])) {
      this.write(panel, field, (values as Record<string, unknown>)[field]);
    }
  }

  /** Re-reads everything; refreshes asked while one runs coalesce into one more. */
  refresh(): Promise<void> {
    if (this.closed) return Promise.resolve();
    if (this.running) {
      this.dirty = true;
      return this.running;
    }
    this.running = (async () => {
      do {
        this.dirty = false;
        try {
          await this.load();
        } catch (error) {
          this.problem = message(error);
          this.writeContext({});
        }
      } while (this.dirty && !this.closed);
    })().finally(() => {
      this.running = undefined;
    });
    return this.running;
  }

  private context: Omit<DebuggerContext, "problem"> = {
    mode: "definition",
    process: "",
    live: false,
  };

  private writeContext(context: Partial<DebuggerContext>) {
    this.context = { ...this.context, ...context };
    const value = { ...this.context, ...(this.problem ? { problem: this.problem } : {}) };
    for (const panel of DEBUGGER_PANEL_NAMES) this.write(panel, CONTEXT_FIELD, value);
  }

  private async load() {
    const read = await readDebugger(
      this.api,
      this.target,
      this.session,
      this.shared,
      { groupPage: this.options.groupPage },
      this.charts,
    );
    this.live = read.live;
    this.writeContext(read.context);
    for (const panel of DEBUGGER_PANEL_NAMES) {
      const values = read.models[panel];
      if (values) this.model(panel, values);
    }
    // The timeline last, apart: folding the visits open at the window's start can take seconds on
    // a run's first open (statewalker-fsm#246), and the other panels do not wait for it.
    if (this.session !== undefined && "run" in this.target) this.readTimeline(this.session);
  }

  private timelineRunning = false;
  private timelineDirty = false;

  /**
   * Reads the session's timeline and writes it; asked while a read runs, reads once more after it.
   * Each read's timeline is written, in order: a run that keeps moving never starves it.
   */
  private readTimeline(id: string) {
    if (this.timelineRunning) {
      this.timelineDirty = true;
      return;
    }
    this.timelineRunning = true;
    void (async () => {
      do {
        this.timelineDirty = false;
        try {
          const timeline = await readTimeline(this.api, id, { maxTracks: this.options.maxTracks });
          if (!this.closed) this.model("timeline", timeline);
        } catch (error) {
          if (!this.closed) {
            this.problem = message(error);
            this.writeContext({});
          }
        }
      } while (this.timelineDirty && !this.closed);
      this.timelineRunning = false;
    })();
  }
}

/** The debugger's surfaces over an engine API. */
export function createDebuggerViews(
  api: EngineApi,
  options: DebuggerViewsOptions = {},
): DebuggerViews {
  const settings: Required<DebuggerViewsOptions> = {
    maxTracks: options.maxTracks ?? 50,
    groupPage: options.groupPage ?? 100,
    liveRefreshMs: options.liveRefreshMs ?? 100,
  };
  /** What the connections of each session share, by session id (or a definition connection). */
  const sessions = new Map<string, Shared>();
  const newShared = (): Shared => ({
    connections: new Set(),
    attached: false,
    expanded: new Map(),
    results: [],
    started: null,
  });

  return {
    async connect(target, actor, port) {
      let session: string | undefined;
      let shared: Shared;
      if ("run" in target) {
        let attached = false;
        if (target.session !== undefined) {
          // Joining: the session must be this actor's (the engine API refuses another's), on
          // the run the target names.
          const view = await api.session(actor, target.session);
          if (view.run !== target.run) {
            throw new RangeError(
              `debug session ${view.id} is on run ${view.run}, not ${target.run}`,
            );
          }
          session = view.id;
        } else {
          session = (await api.attach(actor, target.run)).id;
          attached = true;
        }
        shared = sessions.get(session) ?? newShared();
        shared.attached ||= attached;
        sessions.set(session, shared);
      } else {
        await api.definition(actor, target.process);
        shared = newShared();
      }
      const refreshAll = () => {
        for (const c of shared.connections) void c.refresh();
      };
      const connection = new Connection(api, actor, target, session, shared, settings, refreshAll);
      shared.connections.add(connection);
      const abort = new AbortController();
      if ("run" in target) {
        // A live run's changes refresh the connection, at most once per `liveRefreshMs` after
        // the last reload ended: the first change at once, those after it together.
        let timer: ReturnType<typeof setTimeout> | undefined;
        let reloading = false;
        let again = false;
        let last = Number.NEGATIVE_INFINITY;
        const changed = () => {
          if (abort.signal.aborted) return;
          if (reloading) {
            again = true;
            return;
          }
          if (timer !== undefined) return;
          const wait = Math.max(0, last + settings.liveRefreshMs - performance.now());
          timer = setTimeout(() => {
            timer = undefined;
            reloading = true;
            void connection.refresh().finally(() => {
              reloading = false;
              last = performance.now();
              if (again) {
                again = false;
                changed();
              }
            });
          }, wait);
        };
        abort.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
        void (async () => {
          try {
            for await (const _event of api.watch(actor, target.run, { signal: abort.signal })) {
              changed();
            }
          } catch {
            // Not live (ended, or advanced elsewhere): the surfaces show it as it is.
          }
          changed();
        })();
      }
      await connection.refresh();
      const stop = serve(connection.hub, port);
      return () => {
        if (connection.closed) return;
        connection.closed = true;
        abort.abort();
        stop();
        shared.connections.delete(connection);
        if (session !== undefined && !shared.connections.size) {
          sessions.delete(session);
          // A session attached elsewhere (another views, the debug profile) stays theirs.
          if (shared.attached) void api.detach(actor, session).catch(() => {});
        }
      };
    },
  };
}

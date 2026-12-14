// The debugger's surfaces (statewalker-root#668): one surface per panel (debugger-contract.ts),
// each projecting one engine object through the engine API, for one actor per connection. A
// connection attaches a Debug session to a run, or joins one by id: the connections of one
// session (panels in other tabs or docks) show its picked state, cursor and watches alike, and
// never another session's. A connection to a process definition has no run: its chart only, and
// Start. Commands at the live edge drive Run control; behind it, or in a finished run, they move
// the cursor (time travel only reads).

import { type Actor, type InstanceSnapshot, ROOT_INSTANCE } from "../core/index.ts";
import { isStamp } from "../history/index.ts";
import { SURFACE_ROOT } from "../hitl/index.ts";
import {
  bind,
  defineViewType,
  type FieldSchema,
  type JsonObject,
  type Port,
  serve,
  ui,
  ViewHub,
  ViewObject,
  type ViewType,
} from "../view-objects/index.ts";
import { compileCel } from "./cel.ts";
import { cursorBack, cursorForward, lastEntry, type PageReader } from "./cursor-commands.ts";
import {
  DEBUGGER_ACTIONS as A,
  type BreakpointsInput,
  CONTEXT_FIELD,
  type ConsoleResult,
  DEBUGGER_FIELDS,
  DEBUGGER_PANEL_NAMES,
  DEBUGGER_PANELS,
  type DebuggerContext,
  type DebuggerInstance,
  type DebuggerModels,
  type DebuggerPanel,
  type DebuggerTarget,
  debuggerFieldPath,
  type ExpandInput,
  type ForceInput,
  type PickInput,
  type QueryInput,
  type ReleaseInput,
  type RestartInput,
  type SeekInput,
  type StartInput,
  type StepInput,
  type WatchesInput,
  type WindowInput,
} from "./debugger-contract.ts";
import type { EngineApi } from "./engine-api.ts";
import { type InstanceInfo, runTree } from "./run-tree.ts";
import {
  celContextOf,
  type DebugSessionView,
  focusedProcess,
  type SessionChanges,
} from "./sessions.ts";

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

const inputOf = <T>(input: Record<string, unknown>): Partial<T> =>
  (typeof input.value === "object" && input.value !== null ? input.value : {}) as Partial<T>;

const instanceOf = (s: InstanceInfo): DebuggerInstance => ({
  instance: s.instance,
  process: s.process,
  hash: s.hash,
  status: s.status,
  path: [...s.machine.path],
  ...(s.parent ? { parent: s.parent } : {}),
});

/** What the connections of one Debug session share beside the session itself. */
type Shared = {
  connections: Set<Connection>;
  /** Whether these views attached the session (then they detach it with its last connection). */
  attached: boolean;
  /** The groups the run tree expands, with the member each page starts after. */
  expanded: Map<string, string | undefined>;
  results: ConsoleResult[];
  /** The run a Start (of a definition) or a Restart from here (of a run) created. */
  started: string | null;
};

class Connection {
  readonly hub: ViewHub;
  private readonly charts = new Map<string, JsonObject>();
  private running?: Promise<void>;
  private dirty = false;
  closed = false;
  private problem: string | undefined;
  private live = false;
  private process = "";

  constructor(
    private readonly api: EngineApi,
    readonly actor: Actor,
    readonly target: DebuggerTarget,
    readonly session: string | undefined,
    readonly shared: Shared,
    private readonly options: Required<DebuggerViewsOptions>,
    private readonly onSessionChange: () => void,
  ) {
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
      for (const action of Object.values(A[panel])) object.defineAction(action);
      this.hub.publish(object);
    }
    this.handlers();
  }

  private get run(): string | undefined {
    return "run" in this.target ? this.target.run : undefined;
  }

  // ── actions ──────────────────────────────────────────────────────────────────────────────

  private handle<T>(panel: DebuggerPanel, action: string, work: (input: Partial<T>) => unknown) {
    this.hub.handle(panelType(panel), action, async ({ input }) => {
      try {
        await work(inputOf<T>(input as Record<string, unknown>));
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

  /** The run this connection debugs (refused for a definition). */
  private needRun(): string {
    const run = this.run;
    if (!run || !this.session) throw new Error("no run: start the definition first");
    return run;
  }

  private sessionId(): string {
    this.needRun();
    return this.session as string;
  }

  /** Refused unless the run is live. */
  private async needLive(): Promise<{ run: string }> {
    const run = this.needRun();
    if (!this.live) throw new Error("the run is not live: it is read-only");
    return { run };
  }

  private async changeSession(changes: SessionChanges) {
    await this.api.updateSession(this.actor, this.sessionId(), changes);
    this.onSessionChange();
  }

  private reader(): PageReader {
    const run = this.needRun();
    return (query) => this.api.history(this.actor, run, query);
  }

  /** The instance commands focus on: the picked one, the focus, or the root. */
  private focusOf(view: DebugSessionView) {
    const instance =
      view.picked?.instance ??
      (view.focus && focusedProcess(view.focus) === undefined ? view.focus : ROOT_INSTANCE);
    const path = view.instances.find((i) => i.instance === instance)?.machine.path ?? [];
    return { instance, path: [...path] };
  }

  private handlers() {
    const T = A.toolbar;
    this.handle<StepInput>("toolbar", T.step, async ({ kind }) => {
      const run = this.needRun();
      const view = await this.api.session(this.actor, this.session as string);
      if (view.cursor === undefined && this.live) {
        const { instance } = this.focusOf(view);
        await this.api.step(this.actor, run, {
          ...(kind ? { kind } : {}),
          ...(kind && kind !== "into" ? { instance } : {}),
        });
        return;
      }
      const to = await cursorForward(this.reader(), view.cursor ?? view.stamp, {
        ...(kind ? { kind } : {}),
        ...this.focusOf(view),
      });
      // Past the last step: the live edge of a live run; a finished run stays at its end.
      if (to === undefined && !this.live) return;
      await this.changeSession({ cursor: to ?? null });
    });
    this.handle<StepInput>("toolbar", T.back, async ({ kind }) => {
      this.needRun();
      const view = await this.api.session(this.actor, this.session as string);
      const to = await cursorBack(this.reader(), view.cursor, {
        ...(kind ? { kind } : {}),
        ...this.focusOf(view),
      });
      if (to !== undefined) await this.changeSession({ cursor: to });
    });
    this.handle("toolbar", T.continue, async () => {
      const run = this.needRun();
      const view = await this.api.session(this.actor, this.session as string);
      if (view.cursor !== undefined) {
        // Behind the live edge: to it (the end of a finished run), firing nothing.
        await this.changeSession({ cursor: null });
        return;
      }
      if (!this.live) throw new Error("the run is not live: it is read-only");
      await this.api.continue(this.actor, run);
    });
    this.handle("toolbar", T.pause, async () => {
      const { run } = await this.needLive();
      await this.api.pause(this.actor, run);
    });
    this.handle("toolbar", T.cancel, async () => {
      const { run } = await this.needLive();
      await this.api.cancel(this.actor, run);
    });
    this.handle("toolbar", T.terminate, async () => {
      const { run } = await this.needLive();
      await this.api.terminate(this.actor, run);
    });
    this.handle<RestartInput>("toolbar", T.restart, async ({ runId }) => {
      const run = this.needRun();
      const view = await this.api.session(this.actor, this.session as string);
      // At the live edge: the run's last entry.
      const at = view.cursor ?? view.stamp ?? (await lastEntry(this.reader()));
      if (!at) throw new Error("the run has no history yet");
      const alternative = await this.api.restartFrom(this.actor, run, {
        at,
        ...(typeof runId === "string" ? { runId } : {}),
      });
      this.shared.started = alternative.run;
    });
    this.handle<StartInput>("toolbar", T.start, async ({ paused, parameters }) => {
      if (!("process" in this.target)) throw new Error("only a definition starts");
      const info = await this.api.start(this.actor, {
        process: this.target.process,
        ...(paused ? { paused: true } : {}),
        ...(parameters ? { parameters } : {}),
      });
      this.shared.started = info.run;
    });

    const seek = async ({ stamp }: Partial<SeekInput>) => {
      if (stamp !== null && !isStamp(stamp)) throw new RangeError("not a stamp");
      await this.changeSession({ cursor: stamp ?? null });
    };
    const pick = async ({ instance, state }: Partial<PickInput>) => {
      if (typeof instance !== "string") throw new RangeError("pick an instance");
      const view = await this.api.session(this.actor, this.sessionId());
      // An instance out of the session's view (another's focus, past its page) from the index.
      const snapshot =
        view.instances.find((i) => i.instance === instance) ??
        (await this.api.instanceIndex(this.actor, this.needRun())).find(
          (i) => i.instance === instance,
        );
      if (!snapshot) throw new RangeError(`no instance ${instance}`);
      // Its innermost active state; an ended instance's own (its process's root state).
      const path = snapshot.machine.path;
      const picked = state ?? path[path.length - 1] ?? snapshot.process;
      await this.changeSession({ picked: { instance, state: picked } });
    };
    this.handle<SeekInput>("timeline", A.timeline.seek, seek);
    this.handle<PickInput>("timeline", A.timeline.pick, pick);
    this.handle<SeekInput>("history", A.history.seek, seek);
    this.handle<WindowInput>("history", A.history.window, async (window) => {
      await this.changeSession({ window: window as WindowInput });
    });
    this.handle<PickInput>("tree", A.tree.pick, pick);
    this.handle<PickInput>("chart", A.chart.pick, pick);
    this.handle<ExpandInput>("tree", A.tree.expand, async ({ group, after }) => {
      if (typeof group !== "string") throw new RangeError("name a group");
      this.shared.expanded.set(group, typeof after === "string" ? after : undefined);
      this.onSessionChange();
    });
    this.handle<ExpandInput>("tree", A.tree.collapse, async ({ group }) => {
      if (typeof group === "string") this.shared.expanded.delete(group);
      this.onSessionChange();
    });
    this.handle<WatchesInput>("watches", A.watches.set, async ({ watches }) => {
      if (!Array.isArray(watches) || !watches.every((w) => typeof w === "string")) {
        throw new RangeError("not a list of expressions");
      }
      await this.changeSession({ watches });
    });
    this.handle<BreakpointsInput>("breakpoints", A.breakpoints.set, async ({ breakpoints }) => {
      const { run } = await this.needLive();
      await this.api.setBreakpoints(this.actor, run, breakpoints ?? []);
    });
    this.handle<ReleaseInput>("held", A.held.release, async ({ instance }) => {
      const { run } = await this.needLive();
      await this.api.step(this.actor, run, {
        ...(typeof instance === "string" ? { instance } : {}),
      });
    });
    this.handle<ForceInput>("held", A.held.force, async ({ event, instance }) => {
      const { run } = await this.needLive();
      if (typeof event !== "string" || !event) throw new RangeError("name an event");
      await this.api.force(this.actor, run, {
        event,
        ...(typeof instance === "string" ? { instance } : {}),
      });
    });
    this.handle<QueryInput>("console", A.console.query, async ({ expression }) => {
      if (typeof expression !== "string") throw new RangeError("not an expression");
      const view = await this.api.session(this.actor, this.sessionId());
      let result: ConsoleResult;
      try {
        const program = compileCel(expression);
        result = {
          expression,
          values: view.instances.map((i) => {
            try {
              return { instance: i.instance, value: program(celContextOf(i)) };
            } catch (error) {
              return { instance: i.instance, error: message(error) };
            }
          }),
        };
      } catch (error) {
        result = { expression, error: message(error) };
      }
      this.shared.results.push(result);
      this.onSessionChange();
    });
    this.handle("console", A.console.clear, async () => {
      this.shared.results.length = 0;
      this.onSessionChange();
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

  private async chartsOf(hashes: Iterable<string>, run?: string) {
    for (const hash of hashes) {
      if (this.charts.has(hash)) continue;
      const def = await this.api
        .definition(this.actor, hash, run ? { run } : {})
        .catch(() => undefined);
      if (def) this.charts.set(hash, def.chart as unknown as JsonObject);
    }
    return Object.fromEntries(
      [...new Set(hashes)].flatMap((h) => (this.charts.has(h) ? [[h, this.charts.get(h)]] : [])),
    ) as Record<string, unknown>;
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
    if ("process" in this.target) return this.loadDefinition(this.target.process);
    const run = this.target.run;
    const id = this.session as string;
    const info = await this.api.run(this.actor, run);
    this.live = info.live;
    this.process = info.process;
    const view = await this.api.session(this.actor, id);
    const control = info.live ? await this.api.control(this.actor, run).catch(() => null) : null;
    const behind = view.cursor !== undefined;
    this.writeContext({
      mode: info.live && !behind ? "live" : "recorded",
      process: info.process,
      run,
      session: id,
      live: info.live,
      ...(view.cursor !== undefined ? { cursor: view.cursor } : { cursor: undefined }),
      ...(view.stamp !== undefined ? { stamp: view.stamp } : { stamp: undefined }),
      focus: view.focus,
      picked: view.picked,
    });
    const page = await this.api.historyWindow(this.actor, id);
    const expand = [...this.shared.expanded.keys()];
    const after = Object.fromEntries(
      [...this.shared.expanded].flatMap(([k, v]) => (v === undefined ? [] : [[k, v]])),
    );
    const treeOptions = { expand, after, limit: this.options.groupPage };
    // Every instance's place, without its data (#279): the tree, and the chart's tokens.
    const index = await this.api.instanceIndex(
      this.actor,
      run,
      behind && view.cursor !== undefined ? { at: view.cursor } : {},
    );
    const tree = runTree(index, treeOptions);
    const pickedInstance = view.picked?.instance ?? ROOT_INSTANCE;
    // The chart draws the picked instance's process, a token per instance at its active state:
    // the root, the picked one and those with an active path.
    const instances = index
      .filter(
        (i) =>
          i.instance === ROOT_INSTANCE || i.instance === pickedInstance || i.machine.path.length,
      )
      .map(instanceOf);
    const charts = await this.chartsOf(
      instances.map((i) => i.hash),
      run,
    );
    const picked = view.instances.find((i) => i.instance === pickedInstance);
    this.model("toolbar", { control, started: this.shared.started });
    this.model("history", { entries: page.entries, window: view.window, next: page.next ?? null });
    this.model("tree", { tree, expanded: expand });
    this.model("chart", { instances, charts });
    this.model("data", {
      instance: picked ? { ...instanceOf(picked), variables: picked.variables } : null,
    });
    this.model("watches", {
      watches: view.watches,
      page: { shown: view.instances.length, total: view.total },
    });
    this.model("breakpoints", { breakpoints: control?.breakpoints ?? [] });
    this.model("held", { held: control?.held ?? [] });
    this.model("console", { results: [...this.shared.results] });
    // The timeline last, apart: folding the visits open at the window's start can take seconds on
    // a run's first open (statewalker-fsm#246), and the other panels do not wait for it.
    this.readTimeline(id);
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
          const options = { maxTracks: this.options.maxTracks };
          const timeline = await this.api.timeline(this.actor, id, options);
          if (!this.closed) this.model("timeline", { timeline });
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

  private async loadDefinition(process: string) {
    const def = await this.api.definition(this.actor, process);
    this.process = def.name;
    this.writeContext({ mode: "definition", process: def.name, live: false });
    this.charts.set(def.hash, def.chart as unknown as JsonObject);
    this.model("toolbar", {
      control: null,
      started: this.shared.started,
      parameters: (def.parameters ?? null) as unknown as JsonObject | null,
    });
    this.model("chart", { instances: [], charts: { [def.hash]: def.chart } });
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

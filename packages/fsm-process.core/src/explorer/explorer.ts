// The explorer's surfaces: the engine API projected as view objects (src/view-objects) for
// one actor per connection (ADR engine-api-and-ui-projection: the A2UI profile is the one wire to
// UI subscribers). Every connection has its own hub; what it shows is what the engine API gives
// its actor, so the access policy decides it. Answering requests stays with each run's state views.
//
//   library   /processes          the processes the actor may start; action `choose` {process}
//   start     /process            the chosen process; /draft/<parameter> an input per parameter;
//                                 action `start` (a submit) starts a run and opens it
//   runs      /runs               the runs the actor may read, with status and open requests;
//                                 action `open` {run}
//   run       /run /instances /requests /charts
//                                 one run: its instances (active paths), open requests and the
//                                 charts of its processes by hash; actions `cancel`, `terminate`
//
// Projection fields are written by the engine only (writer `engine`); a subscriber writes drafts.
// The engine refreshes the projections whenever the engine moves, so `choose`, `open` and
// `cancel` (which names its run) carry no `base` (a base would be refused `stale` by any refresh after it); only the
// Start form's submit, on drafts the person filled, carries the version it was filled on.

import type {
  AccessPolicy,
  Actor,
  Engine,
  EngineEvents,
  InstanceSnapshot,
  JsonSchema,
  RequestProperty,
} from "../core/index.ts";
import type { ActorApi, EngineApi, ProcessDefinition, RunInfo } from "../debug/index.ts";
import type { ProcessState } from "../definitions/index.ts";
import { SURFACE_ROOT, surfaceIdOf } from "../hitl/index.ts";
import {
  type A2uiComponent,
  type ActionHandler,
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
import { requestSurfaces } from "../views/index.ts";
import {
  EXPLORER_ACTIONS as A,
  draftPath,
  EXPLORER_COMPONENTS,
  EXPLORER_FIELDS,
  EXPLORER_SURFACES,
  type ExplorerModels,
  fieldPath,
  type LibraryProcess,
  type OpenRequest,
  type ProjectedSurface,
  RUNS_PAGE,
  type RunInstance,
  type RunListEntry,
  type RunsPage,
  type StartProcess,
} from "./contract.ts";

export type ExplorerOptions = {
  api: EngineApi;
  /**
   * The engine whose events refresh the surfaces, and whose policy prechecks the actions. Without
   * it (an API spanning objects, statewalker/statewalker-root#770), give `policy`, and tell the
   * explorer of changes with `changed()`.
   */
  engine?: Engine;
  /** The access policy the actions are prechecked with; the engine's when absent. */
  policy?: AccessPolicy;
  /** Runs the `runs` surface lists at first and adds per `more` ({@link RUNS_PAGE}). */
  runsPage?: number;
  /**
   * The engine's events refresh the surfaces at most once per this many milliseconds (100): reads
   * back to back slowed the runs they showed (statewalker-fsm#250). `refresh()` is not delayed.
   */
  refreshMs?: number;
};

export type Explorer = {
  /**
   * Serves the explorer to `actor` (as the host identified it) over `port`; returns the stop
   * (`close` waits for the reads a stopped connection had in flight).
   */
  connect(actor: Actor, port: Port): () => void;
  /** Re-reads everything for every connection (after a publish, say). */
  refresh(): void;
  /**
   * Something the connections show may have changed (an engine event elsewhere): they re-read as
   * after an engine event, the first at once, those after it together `refreshMs` later.
   */
  changed(): void;
  /** Stops every connection; resolves once their reads in flight are done. */
  close(): Promise<void>;
};

/** A run's place in the runs list (newest first, then by id): the cursor `more` names. */
const cursorOf = (r: RunInfo) => `${String(r.startedAt ?? 0).padStart(16, "0")}:${r.run}`;
const newestFirst = (a: RunInfo, b: RunInfo) => {
  const [x, y] = [cursorOf(a), cursorOf(b)];
  return x < y ? 1 : x > y ? -1 : 0;
};

/** The writer id of the explorer's own writes. */
const ENGINE = "engine";

/**
 * The engine events after which what an explorer shows may have changed: a run object tells its
 * run directory of them (statewalker/statewalker-root#770).
 */
export const EXPLORER_EVENTS = [
  "instance.started",
  "instance.ended",
  "step",
  "state.data",
  "state.data.removed",
  "run.committed",
  "run.terminated",
] as const satisfies ReadonlyArray<keyof EngineEvents>;

class Projection extends ViewObject {
  /** Adds a field the engine writes (read-only for subscribers). */
  project(name: string, schema: FieldSchema, value: unknown) {
    this.addField(name, schema, value);
  }
  defineAction(name: string, label: string, options: { submit?: boolean } = {}) {
    this.addAction(name, label, true, options);
  }
  defineDraft(name: string, schema: FieldSchema, value: unknown, required: boolean) {
    this.addField(name, schema, value, "draft", { required });
  }
}

/** A start form: the process and the parameter each draft holds. */
class StartForm extends Projection {
  definition!: ProcessDefinition;
  parameters: Array<{ key: string; property: JsonSchema; field: string; json: boolean }> = [];
}

const LIST: FieldSchema = { type: "array" };
const OBJECT: FieldSchema = { type: "object" };

/** Whether the request forms' drafts hold a parameter as it is (a scalar or an enum). */
const isScalar = (p: JsonSchema) =>
  p.type === "string" || p.type === "number" || p.type === "integer" || p.type === "boolean";

const asProperty = (p: JsonSchema) => p as unknown as RequestProperty;

const TITLES: Record<ProjectedSurface, string | undefined> = {
  library: "## Processes",
  runs: "## Runs",
  run: undefined,
};

/** The view type of a projected surface: its fields at their paths, bound to its component's
 * props of the same names (the contract's EXPLORER_FIELDS). */
function projectedType(surface: ProjectedSurface): ViewType<Projection> {
  const fields = Object.keys(EXPLORER_FIELDS[surface]);
  const title = TITLES[surface];
  return defineViewType<Projection>({
    type: `explorer.${surface}`,
    create: (id) => new Projection(id),
    a2ui: {
      fields: Object.fromEntries(fields.map((f) => [fieldPath(f), f])),
      components: () => [
        ui.card(SURFACE_ROOT, "body"),
        ui.column("body", title ? ["title", "view"] : ["view"]),
        ...(title ? [ui.text("title", title)] : []),
        {
          id: "view",
          component: EXPLORER_COMPONENTS[surface],
          ...Object.fromEntries(fields.map((f) => [f, bind(fieldPath(f))])),
        },
      ],
    },
  });
}

/** A projected surface's object, its fields empty. */
function projection(surface: ProjectedSurface): Projection {
  const object = new Projection(EXPLORER_SURFACES[surface]);
  object.type = `explorer.${surface}`;
  for (const [field, kind] of Object.entries(EXPLORER_FIELDS[surface])) {
    object.project(field, kind === "array" ? LIST : OBJECT, kind === "array" ? [] : {});
  }
  return object;
}

/** The view types of the explorer's surfaces. */
function viewTypes(): Record<string, ViewType<Projection>> {
  return {
    "explorer.library": projectedType("library"),
    "explorer.runs": projectedType("runs"),
    "explorer.run": projectedType("run"),
  };
}

/** The view type of a process's Start form: a draft field per parameter at /draft/<key>. */
function startType(type: string, form: StartForm): ViewType<Projection> {
  return defineViewType<StartForm>({
    type,
    create: (id) => new StartForm(id),
    a2ui: {
      fields: Object.fromEntries(form.parameters.map(({ key, field }) => [draftPath(key), field])),
      data: (f) => ({
        process: {
          name: f.definition.name,
          hash: f.definition.hash,
          version: f.definition.version,
          description: f.definition.description,
        } satisfies StartProcess,
      }),
      components: (f) => startComponents(f),
    },
  }) as unknown as ViewType<Projection>;
}

/** A Start form's components: an input per parameter, as request forms show them. */
function startComponents(form: StartForm): A2uiComponent[] {
  const { definition } = form;
  const required = new Set(definition.parameters?.required ?? []);
  const ids: string[] = [];
  const inputs: A2uiComponent[] = [];
  for (const { key, property, json } of form.parameters) {
    const id = ui.id(`input_${key}`);
    const path = draftPath(key);
    const label = property.title ?? key;
    ids.push(id);
    if (json) {
      inputs.push(
        ui.textField(
          id,
          path,
          `${label} (JSON)`,
          { type: "string" },
          {
            required: required.has(key),
            long: true,
            ...(property.description ? { placeholder: property.description } : {}),
          },
        ),
      );
    } else if (property.enum) {
      inputs.push(
        ui.choicePicker(
          id,
          path,
          label,
          property.enum.map((value) => ({ value: String(value) })),
          { required: required.has(key) },
        ),
      );
    } else if (property.type === "boolean") {
      inputs.push(ui.checkBox(id, path, label));
    } else {
      inputs.push(
        ui.textField(id, path, label, requestSurfaces.draft.schema(asProperty(property)), {
          required: required.has(key),
          ...(property.description ? { placeholder: property.description } : {}),
        }),
      );
    }
  }
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", ["heading", "description", ...ids, "start", "startError"]),
    ui.text("heading", `## Start ${definition.name}`),
    ui.text("description", definition.description),
    ...inputs,
    ...ui.button("start", "Start", A.start, { primary: true }),
    ui.notice("startError", `/meta/actions/${A.start}/error`),
  ];
}

/** The parameters of a Start form, read from its drafts; undefined values are left out. */
function parametersOf(form: StartForm): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const { key, property, field, json } of form.parameters) {
    const raw = form.value(field);
    let value: unknown;
    if (json) {
      if (typeof raw === "string" && raw.trim()) {
        try {
          value = JSON.parse(raw);
        } catch {
          throw new RangeError(`${property.title ?? key} is not JSON`);
        }
      }
    } else value = requestSurfaces.draft.fromInput(asProperty(property), raw);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** One connection: its hub, its actor's engine API, the run it opened. */
class Connection {
  /** The view types: the fixed ones, and a Start form's per process. */
  private readonly types: Record<string, ViewType<Projection>> = viewTypes();
  readonly hub = new ViewHub(this.types, {
    access: {
      // Subscribers write drafts only; the projections are the engine's.
      canWrite: (by, _object, field) => by === ENGINE || field.startsWith("draft_"),
    },
  });
  private readonly api: ActorApi;
  private opened?: string;
  private readonly charts = new Map<string, ProcessState>();
  private running?: Promise<void>;
  private dirty = false;
  private closed = false;
  /** The cursor of the oldest run a `more` reached: rows down to it stay shown. */
  private floor?: string;
  /** Every run as the last read listed them, newest first: `more` finds its page in it. */
  private listed?: RunInfo[];
  /** Work an action left running (a cancel waiting for the run's end). */
  private readonly pending = new Set<Promise<unknown>>();

  constructor(
    api: EngineApi,
    private readonly policy: () => AccessPolicy,
    readonly actor: Actor,
    private readonly runsPage: number = RUNS_PAGE,
  ) {
    this.api = api.as(actor);
    const library = projection("library");
    library.defineAction(A.choose, "Choose");
    const runs = projection("runs");
    runs.defineAction(A.open, "Open");
    runs.defineAction(A.more, "More");
    this.hub.publish(library);
    this.hub.publish(runs);
    this.handle("explorer.library", A.choose, ({ input }) => this.choose(input));
    this.handle("explorer.runs", A.open, ({ input }) => this.open(input));
    this.handle("explorer.runs", A.more, ({ input }) => this.more(input));
    this.handle("explorer.run", A.cancel, ({ input }) => this.end("cancel", input));
    this.handle("explorer.run", A.terminate, ({ input }) => this.end("terminate", input));
  }

  private handle(type: string, action: string, run: ActionHandler) {
    this.hub.handle(type, action, async (context) => {
      try {
        return await run(context);
      } catch (error) {
        return { refusal: "invalid", detail: message(error) };
      }
    });
  }

  /** Writes a projected surface's fields, typed by the contract. */
  private model<S extends ProjectedSurface>(surface: S, values: ExplorerModels[S]) {
    for (const field of Object.keys(EXPLORER_FIELDS[surface])) {
      this.write(EXPLORER_SURFACES[surface], field, (values as Record<string, unknown>)[field]);
    }
  }

  private write(id: string, field: string, value: unknown) {
    const object = this.hub.get(id);
    if (!object || JSON.stringify(object.value(field)) === JSON.stringify(value)) return;
    this.hub.write({ id, field, value, by: ENGINE });
  }

  /** Re-reads what the connection shows; refreshes asked while one runs coalesce into one more. */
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
          await this.read();
        } catch {
          // A read racing a run's commit is tried again at the next event.
        }
      } while (this.dirty && !this.closed);
      this.running = undefined;
    })();
    return this.running;
  }

  private async read() {
    const processes: LibraryProcess[] = [];
    for (const entry of await this.api.processes()) {
      const newest = entry.hashes[entry.hashes.length - 1];
      const def = await this.api.definition(newest).catch(() => undefined);
      if (!def) continue;
      processes.push({
        name: entry.name,
        hash: newest,
        hashes: entry.hashes,
        version: def.version,
        description: def.description,
      });
    }
    this.model("library", { processes });

    await this.readRuns();
    if (this.opened) await this.readRun(this.opened);
  }

  /**
   * The `runs` surface: the newest runs, a page of them or down to where `more` reached (rows a
   * `more` added stay while newer runs come in on top), and where they stand in every run.
   */
  private async readRuns() {
    const all = (await this.api.runs()).sort(newestFirst);
    this.listed = all;
    let shown = Math.min(all.length, this.runsPage);
    const floor = this.floor;
    if (floor !== undefined) {
      const below = all.findIndex((r) => cursorOf(r) < floor);
      shown = Math.max(shown, below < 0 ? all.length : below);
    }
    const runs: RunListEntry[] = [];
    for (const info of all.slice(0, shown)) {
      // Requests are read for the live runs shown only.
      const requests = info.live ? await this.requests(info.run) : [];
      runs.push({ ...info, requests });
    }
    const page: RunsPage = { total: all.length };
    if (shown < all.length && shown > 0) page.next = cursorOf(all[shown - 1]);
    this.model("runs", { runs, page });
  }

  /** `more {cursor}`: adds the page of runs after the cursor. */
  private async more(input: JsonObject) {
    const cursor = (input as { cursor?: unknown } | null)?.cursor;
    if (typeof cursor !== "string") return { refusal: "invalid" as const, detail: "no cursor" };
    // The list the last read saw: listing again revalidates the whole run index (#256), and the
    // refresh below lists anyway. Listed afresh only when that list has nothing past the cursor.
    let all = this.listed ?? [];
    let after = all.findIndex((r) => cursorOf(r) < cursor);
    if (after < 0) {
      all = (await this.api.runs()).sort(newestFirst);
      after = all.findIndex((r) => cursorOf(r) < cursor);
    }
    if (after >= 0) {
      const floor = cursorOf(all[Math.min(after + this.runsPage, all.length) - 1]);
      if (this.floor === undefined || floor < this.floor) this.floor = floor;
    }
    // Through the refresh queue: a refresh in flight (which read the floor before) runs once more
    // after it, so it never writes the list over this one with an older floor or older runs.
    await this.refresh();
    return undefined;
  }

  /** A live run's open requests. */
  private async requests(run: string): Promise<OpenRequest[]> {
    const items = await this.api.stateData(run).catch(() => []);
    return items.flatMap(({ instance, record }) =>
      record.type === "request" && record.request.status === "open"
        ? [
            {
              instance,
              state: record.state,
              visit: record.visit,
              key: record.key,
              kind: record.request.kind,
              message: record.request.message,
              surface: surfaceIdOf(instance, record),
            },
          ]
        : [],
    );
  }

  private async readRun(run: string) {
    const info = await this.api.run(run);
    const instances = (await this.api.instances(run)).map(runInstanceOf);
    for (const hash of new Set(instances.map((i) => i.hash))) {
      if (this.charts.has(hash)) continue;
      const def = await this.api.definition(hash, { run }).catch(() => undefined);
      if (def) this.charts.set(hash, def.chart);
    }
    const charts = Object.fromEntries(
      [...new Set(instances.map((i) => i.hash))].flatMap((h) =>
        this.charts.has(h) ? [[h, this.charts.get(h) as ProcessState]] : [],
      ),
    );
    const requests = info.live ? await this.requests(run) : [];
    if (this.opened !== run) return;
    this.model("run", { run: info, instances, requests, charts });
  }

  /** `choose`: the Start form of a process the actor may start. */
  private async choose(input: JsonObject) {
    const process = (input as { process?: unknown } | null)?.process;
    if (typeof process !== "string") return { refusal: "invalid" as const, detail: "no process" };
    const definition = await this.api.definition(process);
    // The process already on the form: kept as it is, with what the person typed into it (a
    // second click on the same process, after a refused submit say, never wipes the drafts).
    const shown = this.hub.get(EXPLORER_SURFACES.start) as StartForm | undefined;
    if (shown?.definition?.hash === definition.hash) return undefined;
    const form = new StartForm(EXPLORER_SURFACES.start);
    form.definition = definition;
    const required = new Set(definition.parameters?.required ?? []);
    for (const [key, property] of Object.entries(definition.parameters?.properties ?? {})) {
      const field = `draft_${key}`;
      const json = !isScalar(property);
      const schema: FieldSchema = json
        ? { type: "string", ...(property.title ? { title: property.title } : {}) }
        : requestSurfaces.draft.schema(asProperty(property));
      const initial = json
        ? property.default === undefined
          ? ""
          : JSON.stringify(property.default)
        : requestSurfaces.draft.toInput(asProperty(property), property.default);
      form.defineDraft(field, schema, initial, required.has(key));
      form.parameters.push({ key, property, field, json });
    }
    form.defineAction(A.start, "Start", { submit: true });
    form.type = `explorer.start/${definition.hash}`;
    this.types[form.type] ??= startType(form.type, form);
    this.handle(form.type, A.start, ({ object }) => this.start(object as StartForm));
    this.hub.remove(form.id);
    this.hub.publish(form);
    return undefined;
  }

  /** `start`: starts a run from the form's drafts, then opens it. */
  private async start(form: StartForm) {
    const parameters = parametersOf(form);
    const info = await this.api.start({ process: form.definition.hash, parameters });
    await this.open({ run: info.run });
    return undefined;
  }

  /** `open`: shows one run the actor may read. */
  private async open(input: JsonObject) {
    const run = (input as { run?: unknown } | null)?.run;
    if (typeof run !== "string") return { refusal: "invalid" as const, detail: "no run" };
    await this.api.run(run);
    this.opened = run;
    if (!this.hub.get(EXPLORER_SURFACES.run)) {
      const view = projection("run");
      view.defineAction(A.cancel, "Cancel the run");
      view.defineAction(A.terminate, "Terminate the run");
      this.hub.publish(view);
    }
    await this.readRun(run);
    return undefined;
  }

  /**
   * `cancel {run}` and `terminate {run}`: end the run shown, which the input names (`run.cancel`,
   * `run.terminate`; neither carries a base, so naming the run keeps one opened meanwhile from
   * being ended). A cancel resolves once the run ended, after its grace period: the act is checked
   * first, so a refusal is the action's outcome (the API refuses it again, and audits it, once).
   */
  private async end(how: "cancel" | "terminate", input: JsonObject) {
    const named = (input as { run?: unknown } | null)?.run;
    const run = this.opened;
    if (!run) return { refusal: "invalid" as const, detail: "no run is open" };
    if (named !== run) {
      return {
        refusal: "invalid" as const,
        detail: `the run shown is ${run}, not ${String(named)}`,
      };
    }
    const info = await this.api.run(run);
    if (!info.live) return { refusal: "invalid" as const, detail: `run ${run} is not live` };
    const target = { run, process: info.process };
    if (!(await this.policy().can(this.actor, `run.${how}`, target))) {
      await this.api[how](run);
    }
    const ended = this.api[how](run);
    const after = ended.catch(() => {}).then(() => this.refresh());
    this.pending.add(after);
    void after.then(() => this.pending.delete(after));
    return undefined;
  }

  /** Stops refreshing; resolves once a read in flight is done. */
  close(): Promise<void> {
    this.closed = true;
    return Promise.all([this.running, ...this.pending]).then(() => undefined);
  }
}

/**
 * The explorer over an engine API: each connection gets its own hub of the explorer's surfaces,
 * projected for its actor and refreshed on the engine's events.
 */
export function createExplorer(options: ExplorerOptions): Explorer {
  const connections = new Set<{ connection: Connection; stop: () => void }>();
  /** Reads still in flight on stopped connections. */
  const closing = new Set<Promise<void>>();
  const refreshMs = options.refreshMs ?? 100;
  let scheduled: ReturnType<typeof setTimeout> | undefined;
  let reading = false;
  let again = false;
  let last = Number.NEGATIVE_INFINITY;
  /** Refreshes every connection `wait` ms from now, or once the reads in flight end. */
  let closed = false;
  const schedule = (wait: number) => {
    if (closed) return;
    if (reading) {
      again = true;
      return;
    }
    if (scheduled !== undefined) return;
    scheduled = setTimeout(() => {
      scheduled = undefined;
      reading = true;
      const reads = [...connections].map(({ connection }) => connection.refresh());
      void Promise.allSettled(reads).then(() => {
        reading = false;
        last = performance.now();
        if (again) {
          again = false;
          changed();
        }
      });
    }, wait);
  };
  /** Asked for (`refresh()`): every connection at once; each coalesces with a read it runs. */
  const refreshAll = () => {
    for (const { connection } of connections) void connection.refresh();
  };
  /** An engine event: the first at once, those after it together `refreshMs` after the reads end. */
  const changed = () => schedule(Math.max(0, last + refreshMs - performance.now()));
  const { engine } = options;
  if (!options.policy && !engine) throw new Error("the explorer needs an engine or a policy");
  /** The policy the actions are prechecked with, read when an action needs it. */
  const policy = () => options.policy ?? (engine as Engine).ports.policy;
  const offs = engine ? EXPLORER_EVENTS.map((name) => engine.bus.on(name, () => changed())) : [];
  return {
    connect(actor, port) {
      const connection = new Connection(options.api, policy, actor, options.runsPage);
      const stopServing = serve(connection.hub, port);
      const entry = {
        connection,
        stop: () => {
          if (!connections.delete(entry)) return;
          const closed = connection.close();
          closing.add(closed);
          void closed.then(() => closing.delete(closed));
          stopServing();
        },
      };
      connections.add(entry);
      void connection.refresh();
      return entry.stop;
    },
    refresh: refreshAll,
    changed,
    async close() {
      closed = true;
      for (const off of offs) off();
      clearTimeout(scheduled);
      for (const { stop } of [...connections]) stop();
      await Promise.all([...closing]);
    },
  };
}

/**
 * A run's instance as the explorer shows it: its status, active path and parent, and the cleanups
 * that failed for good (statewalker-root#695), with their errors.
 */
export function runInstanceOf(s: InstanceSnapshot): RunInstance {
  const failed = (s.cleanups ?? []).filter((c) => c.failed);
  return {
    instance: s.instance,
    process: s.process,
    hash: s.hash,
    status: s.status,
    path: s.machine.path,
    ...(s.parent ? { parent: s.parent } : {}),
    ...(failed.length
      ? {
          failedCleanups: failed.map((c) => ({
            state: c.state,
            visit: c.visit,
            key: c.key,
            kind: c.kind,
            error: c.error ?? "",
          })),
        }
      : {}),
  };
}

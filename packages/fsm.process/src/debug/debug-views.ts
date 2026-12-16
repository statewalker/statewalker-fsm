// Debug surfaces: the debug objects as A2UI surfaces over the view objects' A2UI profile, for
// debuggers that speak only A2UI. One connection is one debugger: it gets its own hub, holding its
// Debug session (`session`) and the run's Run control (`control`), so nothing of its session is
// ever shown to another connection. Connecting needs `run.debug`; Run control's acts need
// `run.control`, Restart from here `run.restore`: the engine API checks each act as the
// connection's actor. Moving the cursor only reads.
//
// The `session` object:  /cursor /focus /watches /window   fields the debugger writes
//                        /view     the session at its cursor (instances, watches' values)
//                        /history  the entries of its window   /timeline  its visits
//                        /problem  why the last change was refused, or null
//                        action restart {value: {runId?, agents?}}: Restart from here at the cursor
// The `control` object:  /control  Run control's state (null once the run is not live)
//                        actions pause, continue, step {value: StepRequest}

import {
  type A2uiComponent,
  type ActionRefusal,
  bind,
  defineViewType,
  type FieldSchema,
  type FieldWrite,
  type Outcome,
  type Port,
  serve,
  ui,
  ViewHub,
  ViewObject,
  type ViewType,
} from "@statewalker/webrun-views";
import type { Actor } from "../core/index.ts";
import { isStamp } from "../history/index.ts";
import { ENGINE_WRITER, SURFACE_ROOT } from "../hitl/index.ts";
import type { EngineApi, RestartRequest } from "./engine-api.ts";
import type { StepRequest } from "./run-control.ts";
import type { SessionChanges } from "./sessions.ts";

export type DebugViewsOptions = {
  /** The catalog the surfaces name (the view objects' default when absent). */
  catalogId?: string;
};

export type DebugViews = {
  /**
   * Connects a debugger, as the host identified it, to a run's debug surfaces over `port` (the
   * A2UI profile): attaches its Debug session (`run.debug`, rejected otherwise). Returns the
   * function that disconnects and detaches the session.
   */
  connect(run: string, actor: Actor, port: Port): Promise<() => void>;
};

/** The session's fields the debugger writes, and their schemas. */
const SESSION_FIELDS: Record<string, FieldSchema> = {
  cursor: { type: "string", title: "Cursor", nullable: true },
  focus: { type: "string", title: "Focus", nullable: true },
  watches: { type: "array", title: "Watches" },
  window: { type: "object", title: "History window" },
};
const SESSION_DATA = ["view", "history", "timeline", "problem"] as const;

class DebugObject extends ViewObject {
  defineField(name: string, schema: FieldSchema, value: unknown) {
    this.addField(name, schema, value, "draft");
  }
  defineAction(name: string, label: string) {
    this.addAction(name, label);
  }
}

/** Why a change is refused at once (the engine API checks the rest). */
function problemOf(field: string, value: unknown): string | undefined {
  if (field === "cursor" && value !== null && !isStamp(value)) return "not a stamp";
  if (field === "focus" && value !== null && typeof value !== "string") return "not a string";
  if (field === "watches" && !(Array.isArray(value) && value.every((v) => typeof v === "string")))
    return "not a list of expressions";
  if (field === "window" && (typeof value !== "object" || value === null || Array.isArray(value)))
    return "not a window";
  return undefined;
}

const refusalOf = (error: unknown): ActionRefusal => ({
  refusal: "invalid",
  detail: `${(error as Error).name}: ${(error as Error).message}`,
});

function sessionComponents(): A2uiComponent[] {
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", ["heading", "cursor", "focus", "restartRow", "restartError", "problem"]),
    ui.text("heading", "## Debug session"),
    ui.textField("cursor", "/cursor", "Cursor (a stamp; empty: now)", { type: "string" }),
    ui.textField("focus", "/focus", "Focus (an instance or process:<name>)", { type: "string" }),
    ui.row("restartRow", ["restart"]),
    ...ui.button("restart", "Restart from here", "restart"),
    ui.notice("restartError", "/meta/actions/restart/error"),
    ui.notice("problem", "/problem"),
  ];
}

function controlComponents(): A2uiComponent[] {
  const names = ["pause", "continue", "step"];
  return [
    ui.card(SURFACE_ROOT, "body"),
    ui.column("body", ["heading", "status", "buttons", ...names.map((n) => `${n}Error`)]),
    ui.text("heading", "## Run control"),
    ui.text("status", bind("/control/status"), { variant: "caption" }),
    ui.row("buttons", names),
    ...names.flatMap((n) => ui.button(n, n[0].toUpperCase() + n.slice(1), n)),
    ...names.map((n) => ui.notice(`${n}Error`, `/meta/actions/${n}/error`)),
  ];
}

/** The debug surfaces of an engine API. */
export function createDebugViews(api: EngineApi, options: DebugViewsOptions = {}): DebugViews {
  return {
    async connect(run, actor, port) {
      const attached = await api.attach(actor, run);
      const id = attached.id;
      const abort = new AbortController();
      const fieldPaths = (names: readonly string[]) =>
        Object.fromEntries(names.map((n) => [`/${n}`, n]));

      const types: Record<string, ViewType> = {
        "fsm.debug.session": defineViewType<DebugObject>({
          type: "fsm.debug.session",
          create: (oid) => new DebugObject(oid),
          a2ui: {
            fields: fieldPaths([...Object.keys(SESSION_FIELDS), ...SESSION_DATA]),
            components: sessionComponents,
          },
        }),
        "fsm.debug.control": defineViewType<DebugObject>({
          type: "fsm.debug.control",
          create: (oid) => new DebugObject(oid),
          a2ui: { fields: fieldPaths(["control"]), components: controlComponents },
        }),
      };

      /** Serializes the session's changes: each applied after the one before. */
      let changes: Promise<unknown> = Promise.resolve();

      class DebugHub extends ViewHub {
        override write(w: FieldWrite): Outcome {
          if (w.by === ENGINE_WRITER || !(w.field in SESSION_FIELDS)) return super.write(w);
          const problem = problemOf(w.field, w.value);
          if (problem) return { accepted: false, refusal: "invalid", detail: problem };
          const before = this.get(w.id)?.fields[w.field]?.value;
          const outcome = super.write(w);
          if (outcome.accepted) {
            changes = changes.then(() =>
              change({ [w.field]: w.value } as SessionChanges, w.field, before),
            );
          }
          return outcome;
        }
      }
      const hub = new DebugHub(types, {
        access: {
          canWrite: (client, object, field) =>
            client === ENGINE_WRITER || (object.id === "session" && field in SESSION_FIELDS),
        },
      });

      const session = new DebugObject("session");
      session.type = "fsm.debug.session";
      session.title = "Debug session";
      for (const [name, schema] of Object.entries(SESSION_FIELDS)) {
        const value = name === "watches" ? [] : name === "window" ? attached.window : null;
        session.defineField(name, schema, value);
      }
      for (const name of SESSION_DATA) session.defineField(name, { nullable: true }, null);
      session.defineAction("restart", "Restart from here");
      const control = new DebugObject("control");
      control.type = "fsm.debug.control";
      control.title = "Run control";
      control.defineField("control", { nullable: true }, null);
      for (const name of ["pause", "continue", "step"]) control.defineAction(name, name);

      /** Writes an engine-owned field when its value changed. */
      const put = (object: string, field: string, value: unknown) => {
        const current = hub.get(object)?.fields[field]?.value;
        if (JSON.stringify(current) === JSON.stringify(value ?? null)) return;
        hub.write({ id: object, field, value: value ?? null, by: ENGINE_WRITER });
      };

      /** Reads the session and Run control into the surfaces' engine-owned fields. */
      const load = async () => {
        if (abort.signal.aborted) return;
        const view = await api.session(actor, id);
        const { id: _id, run: _run, cursor: _c, focus: _f, picked: _p, window: _w, ...seen } = view;
        put("session", "view", seen);
        put("session", "history", (await api.historyWindow(actor, id)).entries);
        put("session", "timeline", await api.timeline(actor, id));
        put("control", "control", await api.control(actor, run).catch(() => null));
      };
      /**
       * `load`, never failing: a read the API refuses (access revoked meanwhile) leaves the
       * surfaces as they were, so the chain of changes after it goes on.
       */
      const refresh = () => load().catch(() => {});

      const change = async (changes: SessionChanges, field: string, before: unknown) => {
        try {
          await api.updateSession(actor, id, changes);
          put("session", "problem", null);
        } catch (error) {
          put("session", field, before);
          put("session", "problem", `${(error as Error).name}: ${(error as Error).message}`);
        }
        await refresh();
      };

      /** Runs an act of the engine API; refused with its error. */
      const act = async (work: () => Promise<unknown>): Promise<ActionRefusal | undefined> => {
        try {
          await work();
        } catch (error) {
          return refusalOf(error);
        }
        changes = changes.then(refresh);
        await changes;
        return undefined;
      };
      const inputOf = (input: Record<string, unknown>) =>
        (typeof input.value === "object" && input.value !== null ? input.value : {}) as Record<
          string,
          unknown
        >;
      hub.handle("fsm.debug.control", "pause", () => act(() => api.pause(actor, run)));
      hub.handle("fsm.debug.control", "continue", () => act(() => api.continue(actor, run)));
      hub.handle("fsm.debug.control", "step", ({ input }) =>
        act(() => api.step(actor, run, inputOf(input) as StepRequest)),
      );
      hub.handle("fsm.debug.session", "restart", async ({ input }) => {
        const { runId, agents } = inputOf(input) as Partial<RestartRequest>;
        let view: Awaited<ReturnType<typeof api.session>>;
        try {
          view = await api.session(actor, id);
        } catch (error) {
          return refusalOf(error);
        }
        const at =
          view.cursor ?? view.stamp ?? (await api.historyWindow(actor, id)).entries.at(-1)?.stamp;
        if (!at) return { refusal: "invalid", detail: "the run has no history yet" };
        return act(() =>
          api.restartFrom(actor, run, {
            at,
            ...(typeof runId === "string" ? { runId } : {}),
            ...(agents === "live" || agents === "recorded" ? { agents } : {}),
          }),
        );
      });

      hub.publish(session);
      hub.publish(control);
      await load();

      // A live run's changes refresh both surfaces.
      void (async () => {
        try {
          for await (const _event of api.watch(actor, run, { signal: abort.signal })) {
            changes = changes.then(refresh).catch(() => {});
          }
          changes = changes.then(refresh).catch(() => {});
        } catch {
          // Not live (ended, or advanced elsewhere): the surfaces show it as it is.
        }
      })();

      const stop = serve(hub, port, {
        ...(options.catalogId ? { catalogId: options.catalogId } : {}),
      });
      return () => {
        abort.abort();
        stop();
        void api.detach(actor, id).catch(() => {});
      };
    },
  };
}

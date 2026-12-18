// An FSM process as a Cloudflare Workflow (statewalker/statewalker-root#884): its runs are driven
// through the Workflow instance API, `create`, `get`, `status`, `pause`, `resume`, `terminate`,
// `restart` and `sendEvent`, with the shapes, status values and errors of workerd's engine
// (src/workerd/server/workflows/workflows.js v1.20261207.1, "W:<lines>"; types/defines/
// workflows.d.ts). No Workflows engine is involved: a run is the engine's own, on its own records.
//
// How a run maps onto an instance:
//   - the instance id is the run id; `params` are the root instance's initial variables;
//   - `status()`: `paused` while the run's gate is held, `running` while the engine is at work on
//     it, `waiting` while it rests (an open request, a timer, a step's sleep or event wait), then
//     `complete` (output: the root's variables), `errored` (a failed run) or `terminated` (a
//     terminated or cancelled one);
//   - `pause()` and `resume()` hold and release the run's gate;
//   - `sendEvent({type, payload})` answers the open input request whose id is `type`, accepting
//     `payload` as its value; with no such request, it goes to the step API's waits
//     (`step.waitForEvent`, `RunHandle.sendEvent`);
//   - `restart()` resets the root's variables to the params and moves the root back to the path it
//     started on; `restart({from: {name}})` moves it to the state `name`, keeping its data. Either
//     way the states that enter start new visits, whose steps run afresh;
//   - `terminate()` terminates the run: its states unwind, their exit handlers run (the FSM's own
//     compensation, so `{rollback}` asks nothing more).
// Errors reach the caller as across workerd's RPC: `Error: WorkflowError: (<code>) <message>`.
// Differences: an ended run is known only to the engine that ran it (the binding does not read
// the run history), and it cannot be restarted; `params` must be an object.
import type { ProcessState } from "../definitions/index.ts";
import {
  acrossRpc,
  type InstanceStatus,
  namedError,
  validInstanceId,
  type Workflow,
  type WorkflowInstance,
  type WorkflowInstanceCreateOptions,
  workflowError,
} from "../workflows/index.ts";
import { AccessDeniedError, type Engine, type RunHandle, RunIdError } from "./engine.ts";
import type { InstanceEnd } from "./instance.ts";
import { ROOT_INSTANCE } from "./layout.ts";
import type { Actor } from "./ports.ts";

export type FsmWorkflowOptions = {
  /** The definition hash of the process its instances run. */
  process: string;
  /** Who acts: starts the runs, answers their requests, pauses, restarts and terminates them. */
  actor: Actor;
};

type Known = {
  params: Record<string, unknown>;
  /** The root's active path once started: where `restart()` goes back to. */
  startPath: string[];
  end?: { end: InstanceEnd; variables: Record<string, unknown> };
};

/** The runs each engine's bindings created or reached, shared by them. */
const knownRuns = new WeakMap<Engine, Map<string, Known>>();

const STATUS: Record<InstanceEnd["status"], InstanceStatus["status"]> = {
  completed: "complete",
  failed: "errored",
  cancelled: "terminated",
  terminated: "terminated",
};

/** The path from the chart's root to the state `name`, if it has one. */
function pathTo(chart: ProcessState, name: string): string[] | undefined {
  if (chart.key === name) return [chart.key];
  for (const child of chart.states ?? []) {
    const rest = pathTo(child, name);
    if (rest) return [chart.key, ...rest];
  }
  return undefined;
}

/** The runs of an FSM process, as a Workflow binding (workflows.d.ts `Workflow`). */
export function fsmWorkflow(engine: Engine, options: FsmWorkflowOptions): Workflow {
  const { actor } = options;
  let known = knownRuns.get(engine);
  if (!known) {
    known = new Map();
    knownRuns.set(engine, known);
  }
  const runs = known;

  /** Follows a run's end, once. */
  const follow = (handle: RunHandle, record: Known) => {
    void handle.finished.then((end) => {
      record.end = { end, variables: structuredClone(handle.snapshot()[0]?.variables ?? {}) };
    });
  };
  const allowed = async (act: "run.control" | "run.change", id: string, what: string) => {
    if (!(await engine.allowed(actor, act, { run: id }))) {
      throw new AccessDeniedError(`${actor.kind}:${actor.id} may not ${what} run ${id}`);
    }
  };

  function statusOf(id: string): InstanceStatus {
    const record = runs.get(id);
    if (record?.end) {
      const { end, variables } = record.end;
      const status = STATUS[end.status];
      return {
        status,
        output: status === "complete" ? variables : null,
        error:
          status === "errored"
            ? { name: "Error", message: `the run failed (${end.event})` }
            : undefined,
      };
    }
    const handle = engine.handle(id);
    if (!handle) throw workflowError("instance.not_found", "Instance does not exist");
    const status = handle.control.isHeld
      ? "paused"
      : engine.isBusy(id) || engine.working(id).length > 0
        ? "running"
        : "waiting";
    return { status, output: null, error: undefined };
  }

  /** The live handle of a run, or the error its status calls for. */
  function live(id: string, code: string, message: (status: string) => string): RunHandle {
    const handle = engine.handle(id);
    if (handle && !runs.get(id)?.end) return handle;
    throw workflowError(code, message(statusOf(id).status));
  }

  function instance(id: string): WorkflowInstance {
    return overRpc({
      id,
      async status() {
        return statusOf(id);
      },
      async pause() {
        // A finished instance stays as it is (W:1283-1291).
        if (runs.get(id)?.end) return;
        const handle = engine.handle(id);
        if (!handle) throw workflowError("instance.not_found", "Instance does not exist");
        await allowed("run.control", id, "pause");
        if (!handle.control.isHeld) handle.control.hold();
      },
      async resume() {
        const handle = engine.handle(id);
        const status = statusOf(id).status;
        if (!handle || status !== "paused") {
          throw workflowError(
            "instance.cannot_resume",
            `Cannot resume instance with status "${status}"`,
          );
        }
        await allowed("run.control", id, "resume");
        handle.control.release();
      },
      async terminate() {
        const handle = live(
          id,
          "instance.cannot_terminate",
          () => "Cannot terminate instance since its on a finite state",
        );
        await handle.terminate({ actor });
      },
      async restart(restart = {}) {
        const handle = live(
          id,
          "instance.cannot_restart",
          (status) => `Cannot restart instance with status "${status}"`,
        );
        await allowed("run.change", id, "restart");
        const record = runs.get(id) as Known;
        const from = restart.from?.name;
        let path = record.startPath;
        if (from !== undefined) {
          const { bundle } = await engine.ports.loader.load(options.process);
          const found = pathTo(bundle.chart, from);
          if (!found || found.length < 2) {
            throw workflowError(
              "instance.cannot_restart",
              `Step "${from}" not found in execution history`,
            );
          }
          path = found;
        } else {
          const variables = handle.snapshot()[0]?.variables ?? {};
          const unset = Object.keys(variables).filter((k) => !(k in record.params));
          await handle.control.edit(
            ROOT_INSTANCE,
            { variables: { set: structuredClone(record.params), unset } },
            { actor },
          );
        }
        await handle.control.move(ROOT_INSTANCE, path, { actor });
      },
      async sendEvent({ type, payload }) {
        const handle = engine.handle(id);
        if (!handle || runs.get(id)?.end) {
          if (!runs.has(id)) throw workflowError("instance.not_found", "Instance does not exist");
          return;
        }
        const data = engine.data(id);
        const open = data
          ?.list()
          .find(
            (item) =>
              item.record.type === "request" &&
              item.record.key === type &&
              item.record.request.status === "open",
          );
        if (data && open) {
          const address = { instance: open.instance, state: open.record.state, key: type };
          const value = (payload ?? {}) as Record<string, unknown>;
          const outcome = await data.answer(address, { action: "accept", value }, actor);
          if (!outcome.accepted) {
            throw workflowError(
              "instance.event_refused",
              `The request "${type}" refused the event: ${outcome.refusal}${outcome.detail ? ` (${outcome.detail})` : ""}`,
            );
          }
          return;
        }
        await handle.sendEvent({ type, payload }, { actor });
      },
    });
  }

  return overRpc({
    async create(create: WorkflowInstanceCreateOptions = {}) {
      const id = "id" in create && create.id !== undefined ? create.id : crypto.randomUUID();
      if (!validInstanceId(id))
        throw namedError("WorkflowError", "Workflow instance has invalid id");
      const exists = () =>
        workflowError(
          "instance.already_exists",
          `Workflow instance with id "${id}" already exists`,
        );
      if (runs.has(id) || engine.handle(id)) throw exists();
      const params = create.params ?? {};
      if (typeof params !== "object" || params === null || Array.isArray(params)) {
        throw workflowError("body", "The params of an FSM run are its variables: an object");
      }
      let handle: RunHandle;
      try {
        handle = await engine.start({
          process: options.process,
          actor,
          parameters: structuredClone(params) as Record<string, unknown>,
          runId: id,
        });
      } catch (error) {
        if (error instanceof RunIdError) throw exists();
        throw error;
      }
      const record: Known = {
        params: structuredClone(params) as Record<string, unknown>,
        startPath: handle.activePath(),
      };
      runs.set(id, record);
      follow(handle, record);
      return instance(id);
    },
    async get(id: string) {
      if (!runs.has(id)) {
        const handle = engine.handle(id);
        if (!handle) throw new Error("instance.not_found");
        const record: Known = { params: {}, startPath: handle.activePath() };
        runs.set(id, record);
        follow(handle, record);
      }
      return instance(id);
    },
  });
}

/**
 * The methods of `target`, throwing what a caller sees across workerd's RPC (`acrossRpc`): an
 * `Error` whose message names a `WorkflowError` and its code, as on `workerd serve` and CellB.
 */
function overRpc<T extends object>(target: T): T {
  const out = {} as Record<string, unknown>;
  for (const [key, value] of Object.entries(target)) {
    out[key] =
      typeof value === "function"
        ? async (...args: unknown[]) => {
            try {
              return await value(...args);
            } catch (e) {
              throw acrossRpc(e);
            }
          }
        : value;
  }
  return out as T;
}

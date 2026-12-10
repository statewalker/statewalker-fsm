// Spawns as recorded jobs (statewalker-root#696, decision 5 of #687): `ctx.spawn(key, request)` is
// a job of kind `spawn` whose key the author sets. Its executor records the child's id (the job's
// handle) before it creates the child, and a retry reuses that id, so a crash between the two
// gives one child. The job's outcome is the child's end, delivered when the child ends; its
// recovery is `probe`: whether the child exists, runs, or ended.
import type { ChildEnd } from "./context.ts";
import type { JobRequest } from "./job-records.ts";
import { DEFERRED, type JobExecutor } from "./jobs.ts";

/** The job kind of spawns: the engine's own executor runs it. */
export const SPAWN_JOB = "spawn";

/** What `ctx.spawn` takes: a process the state declares, its parameters, and the child's item. */
export type SpawnRequest = {
  process: string;
  parameters?: Record<string, unknown>;
  item?: unknown;
};

/** A spawn's job input, as stored in its record. */
export type SpawnInput = {
  process: string;
  parameters: Record<string, unknown>;
  item?: unknown;
};

/** The job request of a spawn. */
export function spawnJob(request: SpawnRequest): JobRequest & { input: SpawnInput } {
  return spawnJobWith(request, SPAWN_JOB);
}

/** The mapping, self-contained (generated, context-runtime.ts): the job kind is given to it. */
export function spawnJobWith(
  request: SpawnRequest,
  kind: string,
): JobRequest & { input: SpawnInput } {
  const input: SpawnInput = {
    process: request.process,
    parameters: structuredClone(request.parameters ?? {}),
    ...(request.item !== undefined ? { item: structuredClone(request.item) } : {}),
  };
  return { kind, input, recovery: "probe" };
}

/** What the spawn executor needs of the engine, for one parent instance. */
export type SpawnPort = {
  /** A new child id of the parent (never one created or recorded before). */
  allocate(): string;
  /** Creates the child with this id, unless it exists: once per id. */
  create(child: string, input: SpawnInput, by: { state: string; visit: number }): Promise<void>;
  /** The job of `key` is done with its start (its child created, or not): its place is freed. */
  settle(key: string): void;
  /** The child: absent, running (or waiting its turn), or how it ended. */
  status(child: string): "absent" | "running" | ChildEnd;
};

export function spawnExecutor(port: SpawnPort): JobExecutor {
  return {
    handsOver: true,
    async run(record, { started, signal }) {
      try {
        const child = (record.handle as string | undefined) ?? port.allocate();
        // Recorded durably before the child exists: a retry creates this one, never another.
        await started(child);
        // Cancelled meanwhile (its visit exited): no child is created.
        if (signal.aborted) return DEFERRED;
        await port.create(child, record.input as SpawnInput, record.by);
        return DEFERRED;
      } finally {
        port.settle(record.key);
      }
    },
    dropped(record) {
      port.settle(record.key);
    },
    async probe(record) {
      const child = record.handle as string | undefined;
      if (!child) return { happened: false };
      const status = port.status(child);
      if (status === "absent") return { happened: false };
      if (status === "running") return { happened: true, pending: true };
      return { happened: true, outcome: status };
    },
  };
}

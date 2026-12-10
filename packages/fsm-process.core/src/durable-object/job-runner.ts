// Jobs on workerd run outside the run's object (statewalker-root#696, decision 11 of #687): run
// inline, a long effect holds the object's event, and the object cannot hibernate while it waits.
// The run object's executor only hands the job to a runner object (`runnerExecutor`), which runs
// it from its alarm (`JobRunner`) and posts the outcome back to the run object's `deliver` route;
// the run object, evicted meanwhile, is created again by that delivery, resumes the run, and
// records the outcome once (`Jobs.complete` drops a repeat or a superseded generation).
//
// The one owner of the task and delivery shapes that cross between the two objects.
import { DEFERRED, type JobExecutor, type JobRecord } from "../core/index.ts";
import type { DurableObjectStateLike } from "./types.ts";

/** A job handed to a runner: where it comes from, and its record when it was handed over. */
export type JobTask = { run: string; instance: string; record: JobRecord };

/** A job's outcome (or failure), as a runner posts it back to the run's object. */
export type JobDelivery = {
  instance: string;
  key: string;
  digest: string;
} & ({ outcome: unknown } | { error: string });

/** The id of a task: one per job generation, so handing it over again is idempotent. */
export const taskId = (task: JobTask) =>
  `${task.run}/${task.instance}/${task.record.key}/${task.record.digest}`;

/** The delivery of a task's result. */
export function deliveryOf(
  task: JobTask,
  result: { outcome: unknown } | { error: string },
): JobDelivery {
  return {
    instance: task.instance,
    key: task.record.key,
    digest: task.record.digest,
    ...result,
  } as JobDelivery;
}

/** Encodes a task or a delivery for its request body. */
export const encodeMessage = (message: JobTask | JobDelivery): string => JSON.stringify(message);

/** Decodes a task's request body; throws when it is not one. */
export function decodeTask(text: string): JobTask {
  const value = JSON.parse(text) as Partial<JobTask> | null;
  if (
    typeof value?.run !== "string" ||
    typeof value.instance !== "string" ||
    typeof value.record?.key !== "string" ||
    typeof value.record.digest !== "string"
  ) {
    throw new Error("not a job task");
  }
  return value as JobTask;
}

/** Decodes a delivery's request body; throws when it is not one. */
export function decodeDelivery(text: string): JobDelivery {
  const value = JSON.parse(text) as Partial<JobDelivery> | null;
  if (
    typeof value?.instance !== "string" ||
    typeof value.key !== "string" ||
    typeof value.digest !== "string" ||
    !("outcome" in value || typeof (value as { error?: unknown }).error === "string")
  ) {
    throw new Error("not a job delivery");
  }
  return value as JobDelivery;
}

/**
 * The run object's executor of a job kind run elsewhere: it hands the job over with `send` (to a
 * runner object, a queue) and records `runner` as the job's handle; the outcome comes back
 * through the run object's `deliver` route. Handed over again after a crash (`retry`), the
 * runner gets the same task id.
 */
export function runnerExecutor(send: (task: JobTask) => Promise<void>): JobExecutor {
  return {
    handsOver: true,
    async run(record, { run, instance, started }) {
      await send({ run, instance, record });
      await started("runner");
      return DEFERRED;
    },
  };
}

export type JobRunnerOptions = {
  /** The executors the runner runs, by job kind. */
  executors: Record<string, JobExecutor>;
  /** Posts a task's result back to its run's object. */
  deliver(task: JobTask, delivery: JobDelivery): Promise<void>;
};

const TASK_PREFIX = "job-task:";

/** How long a runner waits before it delivers a result again (ms). */
const RETRY_MS = 1000;

/** A task as the runner stores it: with its result once its effect ran. */
type StoredTask = JobTask & { result?: { outcome: unknown } | { error: string } };

type StorageLike = {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<boolean>;
  list(options: { prefix: string }): Promise<Map<string, unknown>>;
  setAlarm(time: number): Promise<void>;
};

/**
 * A runner object: keeps the tasks handed to it in its storage and runs them from its alarm, one
 * by one, posting each result back. A result is stored before it is delivered, and a task is
 * removed once its result is delivered: a failed delivery is retried from a later alarm without
 * running the effect again. A runner evicted mid-effect runs it again from its next alarm (the
 * job's executor decides what a repeat does, with the record's `dedupeKey`).
 */
export class JobRunner {
  private readonly storage: StorageLike;

  constructor(
    ctx: DurableObjectStateLike,
    private readonly options: JobRunnerOptions,
  ) {
    this.storage = ctx.storage as unknown as StorageLike;
  }

  /** `POST` a task (its body as `encodeMessage` makes it): stored once, run from the alarm. */
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("POST a job task", { status: 405 });
    let task: JobTask;
    try {
      task = decodeTask(await request.text());
    } catch (error) {
      return new Response((error as Error).message, { status: 400 });
    }
    const key = `${TASK_PREFIX}${taskId(task)}`;
    if (!(await this.storage.get(key))) await this.storage.put(key, task);
    await this.storage.setAlarm(Date.now() + 1);
    return new Response("queued", { status: 202 });
  }

  async alarm(): Promise<void> {
    const tasks = await this.storage.list({ prefix: TASK_PREFIX });
    let undelivered = false;
    for (const [key, value] of tasks) {
      const entry = value as StoredTask;
      const { result: kept, ...task } = entry;
      // A result is kept until it is delivered: a failed delivery never runs the effect again.
      const result = kept ?? (await this.runTask(task));
      if (!kept) await this.storage.put(key, { ...task, result });
      try {
        await this.options.deliver(task, deliveryOf(task, result));
        await this.storage.delete(key);
      } catch {
        // The run's object did not take it (it may be starting again): the next alarm retries.
        undelivered = true;
      }
    }
    if (undelivered) await this.storage.setAlarm(Date.now() + RETRY_MS);
  }

  /** Runs a task's effect once; its error is its result. */
  private async runTask(task: JobTask): Promise<{ outcome: unknown } | { error: string }> {
    const executor = this.options.executors[task.record.kind];
    if (!executor) return { error: `no executor for job kind "${task.record.kind}"` };
    try {
      const outcome = await executor.run(structuredClone(task.record), {
        signal: new AbortController().signal,
        run: task.run,
        instance: task.instance,
        started: async () => {},
      });
      return outcome === DEFERRED ? { error: "a runner's job cannot defer" } : { outcome };
    } catch (error) {
      return { error: String((error as Error)?.message ?? error) };
    }
  }
}

// PROTOTYPE (statewalker-root#687, recorded jobs). Executors of the job kinds: agent calls (over the
// agent-adapter port), HTTP calls, notifications, spawns, and a task queue (the "queue" option:
// the job becomes a task with a callId, a worker runs it and delivers the outcome).
import type { AgentAdapter, AgentCall, AgentEvent } from "../agents/index.ts";
import type { RunFiles } from "../core/index.ts";
import { DEFERRED, type JobExecutor } from "./jobs.ts";
import type { JobRecord } from "./records.ts";

/**
 * An agent call as a job. Its input is data: the prompt and the output schema the engine built
 * from the state's data. Its outcome: the adapter's result (outputs, summary, usage) and the text
 * of its events. The adapter is never told to retry: an agent call is not idempotent (policy
 * `fail` or `ask`), unless the adapter is a session that dedupes by `dedupeKey`.
 */
export function agentExecutor(options: {
  adapter: AgentAdapter;
  files: RunFiles;
  source(record: JobRecord): AgentCall["source"];
}): JobExecutor {
  return {
    async run(record, { signal }) {
      const input = record.input as { prompt: string; outputs: AgentCall["outputs"] };
      const call: AgentCall = {
        prompt: input.prompt,
        outputs: input.outputs,
        files: options.files,
        tools: [],
        ownTools: [],
        agent: {},
        source: options.source(record),
      };
      let result: Extract<AgentEvent, { type: "result" }> | undefined;
      const text: string[] = [];
      for await (const event of options.adapter.run(call, { signal })) {
        if (event.type === "text") text.push(event.text);
        if (event.type === "result") result = event;
      }
      if (!result) throw new Error("the agent ended without a result");
      const { type: _type, ...outcome } = result;
      return { ...outcome, text: text.join("") };
    },
  };
}

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string; signal?: AbortSignal },
) => Promise<{ status: number; text(): Promise<string> }>;

/**
 * An HTTP call as a job: `Idempotency-Key` carries the record's `dedupeKey`, so a retry after a
 * crash is safe when the server honours it. Outcome: status and body. A 5xx fails the job.
 */
export function httpExecutor(fetch: FetchLike): JobExecutor {
  return {
    async run(record, { signal }) {
      const input = record.input as {
        method?: string;
        url: string;
        headers?: Record<string, string>;
        body?: string;
      };
      const headers = { ...input.headers };
      if (record.dedupeKey) headers["idempotency-key"] = record.dedupeKey;
      const response = await fetch(input.url, {
        method: input.method ?? "POST",
        headers,
        ...(input.body !== undefined ? { body: input.body } : {}),
        signal,
      });
      if (response.status >= 500) throw new Error(`HTTP ${response.status}`);
      return { status: response.status, body: await response.text() };
    },
  };
}

/** A notification as a job (not idempotent: a crash mid-send fails or asks, never resends). */
export function notifyExecutor(
  send: (to: string, message: string) => Promise<string>,
): JobExecutor {
  return {
    async run(record) {
      const { to, message } = record.input as { to: string; message: string };
      return { id: await send(to, message) };
    },
  };
}

/** What a spawn executor needs of the engine. */
export type SpawnPort = {
  /** A new child id for the parent's instance (never reused). */
  allocate(): string;
  /** Creates the child, unless it exists: exactly once per id. */
  create(child: string, process: string, parameters: Record<string, unknown>): Promise<void>;
  /** The child's state: absent, running, or its end. */
  status(child: string): Promise<"absent" | "running" | { ended: string; status: string }>;
};

/**
 * A spawn as a job. The child id is recorded (`started(handle)`) before the child is created, and a
 * retry reuses it: a child is created once per key. The outcome is the child's end, delivered by
 * the engine (`jobs.complete`) when the child ends: the parent's trigger observes it as data.
 */
export function spawnExecutor(port: SpawnPort): JobExecutor {
  return {
    async run(record, { started }) {
      const { process, parameters } = record.input as {
        process: string;
        parameters?: Record<string, unknown>;
      };
      const child = (record.handle as string | undefined) ?? port.allocate();
      await started(child);
      await port.create(child, process, parameters ?? {});
      return DEFERRED;
    },
    async probe(record) {
      const child = record.handle as string | undefined;
      if (!child) return { happened: false };
      const status = await port.status(child);
      if (status === "absent") return { happened: false };
      if (status === "running") return { happened: true, pending: true };
      return { happened: true, outcome: { child, ...status } };
    },
  };
}

/** A task of the queue option (statewalker-root ADR 2026-11-23: tasks carry a callId). */
export type JobTask = {
  callId: string;
  kind: string;
  input: Record<string, unknown>;
  /** Where the outcome goes back: the job's key and generation. */
  reply: { run: string; instance: string; key: string; digest: string };
};

/**
 * The queue option: the job is enqueued as a task (its callId the dedupe key, or the record's
 * key and digest) and its outcome comes back through `jobs.complete`. Enqueueing is idempotent by
 * callId, so a hand-off interrupted by a crash is redone whatever the job's policy; the policy
 * applies in the worker, which records the effect's start and outcome under the callId.
 */
export function queueExecutor(enqueue: (task: JobTask) => Promise<void>): JobExecutor {
  return {
    handoff: true,
    async run(record, { jobs, started }) {
      const callId =
        record.dedupeKey ??
        `${jobs.scope.run}/${jobs.scope.instance}/${record.key}/${record.digest}`;
      await enqueue({
        callId,
        kind: record.kind,
        input: record.input,
        reply: { ...jobs.scope, key: record.key, digest: record.digest },
      });
      await started(callId); // handed over: `running` until the outcome is delivered
      return DEFERRED;
    },
  };
}

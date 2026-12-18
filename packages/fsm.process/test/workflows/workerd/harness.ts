// workerd's Workflows engine (workflows.js v1.20261207.1) hosted in-process, test-only: one
// `Engine` per instance over a storage in memory, as workerd and CellB host it; errors between
// the engine and `run()` cross as over workerd's RPC. `Date` is the
// tests' (vi.useFakeTimers): `advance` moves it and fires the instance's alarm when due.
import { vi } from "vitest";
import {
  acrossRpc,
  type WorkflowCode,
  type WorkflowStep,
  type WorkflowStepEvent,
} from "../../../src/workflows/index.ts";
import type { Observed, Scenario } from "../scenarios.ts";
// @ts-expect-error: plain JavaScript, Cloudflare's, without types.
import { Engine } from "./workflows.js";

type Kv = Map<string, unknown>;

type Fn = (...args: never[]) => unknown;
/** `fn` called across workerd's RPC: what it throws arrives as `acrossRpc` makes it. */
const overRpc =
  <F extends Fn>(fn: F) =>
  async (...args: Parameters<F>) => {
    try {
      return await fn(...args);
    } catch (e) {
      throw acrossRpc(e);
    }
  };

/**
 * The engine's `step` as `run()` gets it on workerd: over the loopback RPC between the engine and
 * the Worker, both ways (the step's errors to `run()`, a callback's to the engine).
 */
function stepOverRpc(step: WorkflowStep): WorkflowStep {
  const call = step as unknown as Record<string, (...args: unknown[]) => Promise<unknown>>;
  return {
    do: overRpc((name: string, ...rest: unknown[]) => {
      if (typeof rest[0] === "function") rest = [{}, ...rest];
      const [config, callback, rollback] = rest as [Record<string, unknown>, Fn, unknown];
      const retries = config?.retries as { delay?: unknown } | undefined;
      const cfg =
        typeof retries?.delay === "function"
          ? { ...config, retries: { ...retries, delay: overRpc(retries.delay as Fn) } }
          : config;
      return call.do(name, cfg, overRpc(callback), ...(rollback ? [rollback] : []));
    }) as WorkflowStep["do"],
    sleep: overRpc((name: string, d: unknown) => call.sleep(name, d)) as WorkflowStep["sleep"],
    sleepUntil: overRpc((name: string, t: unknown) =>
      call.sleepUntil(name, t),
    ) as WorkflowStep["sleepUntil"],
    waitForEvent: overRpc((name: string, o: unknown) =>
      call.waitForEvent(name, o),
    ) as WorkflowStep["waitForEvent"],
  };
}

function storage(kv: Kv, alarm: { at: number | null }) {
  const sorted = () => [...kv.keys()].sort();
  return {
    kv: {
      get: (k: string) => (kv.has(k) ? structuredClone(kv.get(k)) : undefined),
      put: (k: string, v: unknown) => void kv.set(k, structuredClone(v)),
      delete: (k: string) => kv.delete(k),
      list({
        prefix = "",
        start,
        limit,
      }: {
        prefix?: string;
        start?: string;
        limit?: number;
      } = {}) {
        const keys = sorted().filter((k) => k.startsWith(prefix) && (!start || k >= start));
        return keys.slice(0, limit ?? keys.length).map((k) => [k, structuredClone(kv.get(k))]);
      },
    },
    get sql(): never {
      throw new Error("the reference harness keeps no SQL: no stream results");
    },
    setAlarm(at: number) {
      alarm.at = at;
    },
    deleteAlarm() {
      alarm.at = null;
    },
    deleteAll: () => kv.clear(),
    sync: async () => {},
  };
}

/** One instance of `code` on workerd's engine, created at the current (faked) time. */
export async function referenceInstance(
  code: WorkflowCode,
  options: { id: string; params?: unknown; workflowName?: string },
) {
  const kv: Kv = new Map();
  const alarm = { at: null as number | null };
  const pending: Promise<unknown>[] = [];
  const ctx = {
    id: { name: options.id },
    storage: storage(kv, alarm),
    waitUntil: (p: Promise<unknown>) => void pending.push(p.catch(() => {})),
    abort: () => {},
    props: {
      workflowClass: {
        run: overRpc(async (event: unknown, step: unknown) =>
          code.run(event as never, stepOverRpc(step as WorkflowStep)),
        ),
      },
      workflowName: options.workflowName ?? "test",
    },
  };
  const engine = new Engine(ctx, {});
  const settle = async () => {
    for (let i = 0; i < 10; i++) await new Promise((r) => setImmediate(r));
  };
  engine.create(options.params ?? {}, undefined);
  await settle();
  return {
    engine,
    settle,
    /** Moves the clock by `ms`, firing the alarm each time it comes due. */
    async advance(ms: number) {
      const end = Date.now() + ms;
      for (;;) {
        await settle();
        if (alarm.at === null || alarm.at > end) break;
        vi.setSystemTime(Math.max(Date.now(), alarm.at));
        alarm.at = null;
        await engine.alarm();
      }
      vi.setSystemTime(end);
      await settle();
    },
    async send(type: string, payload: unknown) {
      engine.sendEvent({ type, payload });
      await settle();
    },
    status: () => engine.status(),
    /** The instance's step events, without ids and times (`subscribe()`'s, from storage). */
    steps(): WorkflowStepEvent[] {
      return [...kv.entries()]
        .filter(([k]) => k.startsWith("l:"))
        .sort(([a], [b]) => (a < b ? -1 : 1))
        .map(([, e]) => {
          const { instanceId, eventId, timestamp, ...rest } = e as Record<string, unknown>;
          return rest as WorkflowStepEvent;
        })
        .filter((e) => /^(step|attempt|sleep|wait)_/.test(e.type));
    },
  };
}

/** The scenario on workerd's engine. */
export async function onReference(s: Scenario): Promise<Observed> {
  const instance = await referenceInstance(s.code, { id: "i1", params: s.params ?? {} });
  await s.drive(instance);
  await instance.settle();
  const { status, output, error } = instance.status();
  return {
    status,
    ...(status === "complete" ? { output } : {}),
    ...(error ? { error } : {}),
    steps: instance.steps(),
  };
}

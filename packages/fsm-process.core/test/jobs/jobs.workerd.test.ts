// PROTOTYPE (statewalker-root#687): recorded jobs in workerd. A long job pending elsewhere must not
// keep the run's Durable Object loaded: evicted mid-job, the object is created again by the
// outcome's delivery and finds the job's record. Run with --config test/jobs/vitest.jobs-workerd.config.ts.
import { fileURLToPath } from "node:url";
import { Miniflare, Response } from "miniflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { bundleWorker } from "../workerd/harness.ts";

const releases: (() => void)[] = [];
let slowCalls = 0;
let mf: Miniflare;

beforeAll(async () => {
  const script = await bundleWorker(fileURLToPath(new URL("./jobs-worker.ts", import.meta.url)));
  mf = new Miniflare({
    name: "jobs",
    modules: [{ type: "ESModule", path: "worker.js", contents: script }],
    compatibilityDate: "2025-09-01",
    durableObjects: {
      RUN: { className: "JobRun", useSQLite: true },
      RUNNER: { className: "JobRunner", useSQLite: true },
    },
    serviceBindings: {
      // The long job: answers only when the test releases it.
      SLOW: async () => {
        slowCalls++;
        await new Promise<void>((r) => releases.push(r));
        return new Response("the draft");
      },
    },
  });
  await mf.ready;
});
afterAll(() => mf?.dispose());

const call = async (path: string) =>
  (await (await mf.dispatchFetch(`http://w${path}`, { method: "POST" })).json()) as {
    boot: string;
    view?: { status: string; outcome?: unknown; error?: string };
    record?: { status: string; attempts: unknown[] };
  };
const evict = (name: string) =>
  mf.unsafeEvictDurableObject("jobs", "JobRun", { name, webSockets: "hibernate" } as never);
const until = async (check: () => Promise<boolean>, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await check()) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return false;
};

describe("a long job in workerd", () => {
  it("outbound: the object is evicted while the job runs elsewhere; the delivery wakes it", async () => {
    const started = await call("/start?run=out&mode=outbound");
    expect(started.view?.status).toBe("pending");
    expect(await until(async () => releases.length === 1)).toBe(true);
    await evict("out"); // nothing of the run's object is held: the job lives in the runner
    const after = await call("/status?run=out&mode=outbound");
    expect(after.boot).not.toBe(started.boot); // a new object: the old one was dropped
    expect(after.record?.status).toBe("running");
    releases.shift()?.();
    expect(await until(async () => (await call("/status?run=out")).view?.status === "done")).toBe(
      true,
    );
    const done = await call("/status?run=out");
    expect(done.view?.outcome).toBe("the draft");
    expect(slowCalls).toBe(1);
  });

  it("inline: the object cannot be evicted while it holds the job's call", async () => {
    slowCalls = 0;
    const started = await call("/start?run=in&mode=inline");
    expect(started.view?.status).toBe("pending");
    expect(await until(async () => releases.length === 1)).toBe(true);
    // Miniflare waits up to 30 s for the object's references to drop, then gives up.
    await expect(evict("in")).rejects.toThrow(/active references/);
    releases.shift()?.();
    expect(
      await until(async () => (await call("/status?run=in&mode=inline")).view?.status === "done"),
    ).toBe(true);
    const final = await call("/status?run=in&mode=inline");
    expect(final.boot).toBe(started.boot); // the same object: it was never evicted
    expect(final.view?.status).toBe("done");
    expect(slowCalls).toBe(1);
  });
});

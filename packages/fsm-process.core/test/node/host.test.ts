// The Node host: a home folder with the run store, the published bundles and the run leases.
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, singleUserPolicy } from "../../src/index.ts";
import {
  createNodeHost,
  type NodeHost,
  nodeBundler,
  RunLockedError,
} from "../../src/node/index.ts";

const me = { kind: "person" as const, id: "me" };
const roots: string[] = [];
const hosts: NodeHost[] = [];
afterEach(async () => {
  for (const host of hosts.splice(0)) await host.close();
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
});

async function home() {
  const dir = await mkdtemp(join(tmpdir(), "fsm-host-"));
  roots.push(dir);
  return dir;
}

// The ttl of the hosts' run leases: long enough that a host on a busy runner keeps them (a renewal
// lands every ttl / 3, and must before ttl / 4 of expiry). The one test waiting a lease out gives
// its host a short one of its own (`shortLease`).
const leaseTtl = 1_000;
const shortLease = 400;

async function host(dir: string, options: { resumeRuns?: boolean; lease?: { ttl: number } } = {}) {
  const h = await createNodeHost({
    home: dir,
    actor: me,
    policy: singleUserPolicy(me),
    lease: { ttl: leaseTtl },
    ...options,
  });
  hosts.push(h);
  return h;
}

async function published(dir: string, options: Parameters<typeof host>[1] = {}) {
  const built = await buildLibrary(expenseLibrary(), { bundler: nodeBundler() });
  expect(built.valid).toBe(true);
  const h = await host(dir, options);
  await h.publish(built.bundles);
  return { h, built };
}

const accept = (value: Record<string, unknown>) => ({ action: "accept" as const, value });

describe("createNodeHost", { timeout: 20_000 }, () => {
  it("publishes bundles by hash with an index by name, and starts a process by name", async () => {
    const dir = await home();
    const { h, built } = await published(dir);
    const hash = built.bundles[0].manifest.hash;
    expect(await h.resolve("Expense")).toBe(hash);
    expect(await h.resolve(hash)).toBe(hash);
    await expect(h.resolve("Nope")).rejects.toThrow(/Nope/);

    const run = await h.start("Expense", { runId: "r1" });
    expect(await run.settle({ idle: 100 })).toBe("waiting");
    expect(run.openRequests().map((r) => r.key)).toEqual(["details"]);
  });

  it("keeps no reflog in its run repositories (decision 16)", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const run = await h.start("Expense", { runId: "r1" });
    await run.settle({ idle: 100 });
    expect(existsSync(join(dir, "runs", "r1", ".git", "HEAD"))).toBe(true);
    expect(existsSync(join(dir, "runs", "r1", ".git", "logs"))).toBe(false);
  });

  it("answers a request through the A2UI profile and advances to the next one", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const run = await h.start("Expense", { runId: "r1" });
    await run.settle({ idle: 100 });
    const outcome = await run.answer("details", accept({ title: "Taxi", amount: 12 }));
    expect(outcome.accepted).toBe(true);
    await run.settle({ idle: 100 });
    expect(run.openRequests().map((r) => r.key)).toEqual(["ok"]);
    expect((await run.answer("ok", accept({ decision: "approve" }))).accepted).toBe(true);
    expect(await run.settle({ idle: 100 })).toBe("ended");
  });

  it("refuses an answer to an unknown request", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const run = await h.start("Expense", { runId: "r1" });
    await run.settle({ idle: 100 });
    await expect(run.answer("nope", accept({}))).rejects.toThrow(/nope/);
  });

  it("does not let a second host advance a run the first holds, but lets it read the run", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const run = await h.start("Expense", { runId: "r1" });
    await run.settle({ idle: 100 });
    const other = await host(dir);
    await expect(other.open("r1")).rejects.toBeInstanceOf(RunLockedError);
    const state = await other.history.restore("r1");
    expect(state.run.status).toBe("running");
  });

  it("a stopped run is opened by the next host, which answers and finishes it", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const first = await h.start("Expense", { runId: "r1" });
    await first.settle({ idle: 100 });
    await h.close();
    const next = await host(dir);
    const run = await next.open("r1");
    await run.settle({ idle: 100 });
    expect(run.openRequests().map((r) => r.key)).toEqual(["details"]);
    await run.answer("details", accept({ title: "Taxi", amount: 12 }));
    await run.settle({ idle: 100 });
    await run.answer("ok", accept({ decision: "reject" }));
    expect(await run.settle({ idle: 100 })).toBe("ended");
    expect((await next.history.restore("r1")).run.status).toBe("completed");
  });

  it("opens a stopped run paused: its proposals wait for a debugger", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const first = await h.start("Expense", { runId: "r1" });
    await first.settle({ idle: 100 });
    await h.close();
    const next = await host(dir);
    const run = await next.open("r1", { paused: true });
    await run.settle({ idle: 100 });
    await run.answer("details", accept({ title: "Taxi", amount: 12 }));
    // The answer's proposal is held (settle would wait idle × 10 with no request open).
    for (let i = 0; i < 200 && !(await next.api.control(me, "r1")).held.length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    // The answer's proposal waits: the next request does not open.
    expect(run.openRequests().map((r) => r.key)).toEqual([]);
    expect((await next.api.control(me, "r1")).status).toBe("paused");
    await next.api.continue(me, "r1");
    for (let i = 0; i < 200 && !run.openRequests().length; i++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
    expect(run.openRequests().map((r) => r.key)).toEqual(["ok"]);
  });

  it("opens a stopped run through its engine API, taking the run's lease", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const first = await h.start("Expense", { runId: "r1" });
    await first.settle({ idle: 100 });
    const next = await host(dir);
    // The first host holds the lease: the engine API of the next one cannot open the run.
    await expect(next.api.open(me, "r1", { paused: true })).rejects.toBeInstanceOf(RunLockedError);
    await h.close();
    const opened = await next.api.open(me, "r1", { paused: true });
    expect(opened).toMatchObject({ run: "r1", live: true, status: "running" });
    expect(next.runs().map((r) => r.id)).toEqual(["r1"]);
    expect(next.runs()[0].lease.held).toBe(true);
    expect((await next.api.control(me, "r1")).status).toBe("paused");
    const [root] = await next.api.instances(me, "r1");
    expect(root.machine.path).toEqual(["Expense", "Collect"]);
  });

  it("hosts an alternative made through its engine API, under its own lease", async () => {
    const dir = await home();
    const { h } = await published(dir);
    const first = await h.start("Expense", { runId: "r1" });
    await first.settle({ idle: 100 });
    const page = await h.api.history(me, "r1");
    const step0 = page.entries.find((e) => e.type === "step") as { stamp: string };
    await h.api.restartFrom(me, "r1", { at: step0.stamp, runId: "r2" });
    const alt = h.runs().find((r) => r.handle.id === "r2");
    expect(alt).toBeDefined();
    await alt?.settle({ idle: 100 });
    expect(alt?.openRequests().map((r) => r.key)).toEqual(["details"]);
    // Another host cannot advance it.
    const other = await host(dir);
    await expect(other.open("r2")).rejects.toBeInstanceOf(RunLockedError);
  });

  it("resumes the unfinished runs whose lease is free when it starts (the scan at start)", async () => {
    const dir = await home();
    const { h } = await published(dir);
    await (await h.start("Expense", { runId: "r1" })).settle({ idle: 100 });
    await (await h.start("Expense", { runId: "r2" })).settle({ idle: 100 });
    const done = await h.start("Expense", { runId: "r3" });
    await done.settle({ idle: 100 });
    await done.answer("details", accept({ title: "Bus", amount: 2 }));
    await done.settle({ idle: 100 });
    await done.answer("ok", accept({ decision: "approve" }));
    expect(await done.settle({ idle: 100 })).toBe("ended");
    await h.close();
    const next = await host(dir, { resumeRuns: true });
    expect(
      next
        .runs()
        .map((r) => r.id)
        .sort(),
    ).toEqual(["r1", "r2"]);
  });

  it("holds a run's gate once its lease is lost: a run is never advanced by two hosts", async () => {
    const dir = await home();
    const { h } = await published(dir, { lease: { ttl: shortLease } });
    const run = await h.start("Expense", { runId: "r1" });
    await run.settle({ idle: 100 });
    run.lease.onLost(() => {});
    await h.abandon("r1");
    await new Promise((resolve) => setTimeout(resolve, shortLease * 1.5));
    const other = await host(dir);
    await other.open("r1");
    expect(run.lease.held).toBe(false);
    expect(run.handle.control.isHeld).toBe(true);
  });
});

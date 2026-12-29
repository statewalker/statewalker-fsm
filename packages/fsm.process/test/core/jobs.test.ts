// Recorded jobs (statewalker-root#696, decisions 7–9 of #687): the job-record owner module and an
// instance's job table, without the engine.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  branchJobRecord,
  branchPointOf,
  DEFERRED,
  decodeJobRecord,
  encodeJobRecord,
  type JobExecutor,
  type JobRecord,
  type JobRequest,
  Jobs,
  jobBranchPolicy,
  jobDigest,
  jobStore,
  parseRunPath,
  type RunFiles,
  runFolder,
  runningJobRecord,
  type SpawnPort,
  spawnExecutor,
  spawnJob,
} from "../../src/core/index.ts";

const memFiles = () => new MemFilesApi() as unknown as RunFiles;

/** An effect the test holds: every call is counted and waits until released. */
function held<T>(result: (input: Record<string, unknown>) => T) {
  const calls: Record<string, unknown>[] = [];
  const signals: AbortSignal[] = [];
  let release: () => void = () => {};
  let gate = new Promise<void>((r) => {
    release = r;
  });
  return {
    calls,
    signals,
    release: () => release(),
    open() {
      gate = Promise.resolve();
      release();
    },
    executor(extra: Partial<JobExecutor> = {}): JobExecutor {
      return {
        ...extra,
        run: async (record, ctx) => {
          calls.push(record.input);
          signals.push(ctx.signal);
          await gate;
          return result(record.input);
        },
      };
    },
  };
}

const by = { state: "Send", visit: 1 };
const notify = (to = "ann", extra: Partial<JobRequest> = {}): JobRequest => ({
  kind: "notify",
  input: { to, message: "hello" },
  ...extra,
});

async function table(
  files: RunFiles,
  executors: Record<string, JobExecutor>,
  changes: string[] = [],
) {
  return Jobs.load({
    files,
    run: "r1",
    instance: "root",
    executors,
    now: () => 1000,
    onChange: (key) => changes.push(key),
  });
}

describe("job records", () => {
  it("live at instances/<instance>/jobs/<key>.json, versioned, behind their owner", async () => {
    const files = memFiles();
    const effect = held(() => "sent");
    effect.open();
    const jobs = await table(files, { notify: effect.executor() });
    jobs.job("notify", notify(), by);
    await jobs.idle();
    const path = `${runFolder("r1")}/instances/root/jobs/notify.json`;
    expect(await files.exists(path)).toBe(true);
    expect(parseRunPath("instances/root/jobs/notify.json")).toEqual({
      kind: "job",
      instance: "root",
      key: "notify",
    });
    const [record] = await jobStore(files, "r1", "root").list();
    expect(record).toMatchObject({
      version: 2,
      key: "notify",
      kind: "notify",
      status: "done",
      outcome: "sent",
      by,
    });
    expect(decodeJobRecord(encodeJobRecord(record))).toEqual(record);
    expect(() => decodeJobRecord('{"version":3}')).toThrow(/version 3/);
  });

  it("fail, and report it, when their record cannot be stored (statewalker-fsm#216)", async () => {
    const files = memFiles();
    const refusing: RunFiles = {
      read: (path, options) => files.read(path, options),
      list: (path, options) => files.list(path, options),
      exists: (path) => files.exists(path),
      remove: (path) => files.remove(path),
      write: (path) => Promise.reject(new Error(`ENAMETOOLONG: name too long, open '${path}'`)),
    };
    const effect = held(() => "sent");
    effect.open();
    const changes: string[] = [];
    // What the executor set aside for the job (a spawn's reservation) is given back.
    const dropped: string[] = [];
    const executor = effect.executor({ dropped: (r) => dropped.push(r.key) });
    const jobs = await table(refusing, { notify: executor }, changes);
    jobs.job("notify", notify(), by);
    await jobs.idle();
    expect(jobs.get("notify")).toMatchObject({ status: "failed", error: /ENAMETOOLONG/ });
    expect(await jobs.whenEnded("notify")).toMatchObject({ status: "failed" });
    expect(changes).toEqual(["notify"]);
    // The effect never began: its write-ahead record was refused.
    expect(effect.calls).toEqual([]);
    expect(dropped).toEqual(["notify"]);
  });

  it("identify a job by its key and the digest of its input, whatever the key order", () => {
    const a = jobDigest({ kind: "k", input: { a: 1, b: [1, { c: 2, d: 3 }] } });
    const b = jobDigest({ kind: "k", input: { b: [1, { d: 3, c: 2 }], a: 1 } });
    expect(a).toBe(b);
    expect(a).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(jobDigest({ kind: "k", input: { a: 2 } })).not.toBe(a);
  });

  it("refuse keys that are not plain names", async () => {
    const jobs = await table(memFiles(), {});
    for (const key of ["", "../x", "a/b", ".hidden"]) {
      expect(() => jobs.job(key, notify(), by)).toThrow(/not a job key/);
    }
  });
});

describe("a job table", () => {
  it("starts a job once however often it is requested (a handler re-run 10 times)", async () => {
    const files = memFiles();
    const effect = held(() => "sent");
    const changes: string[] = [];
    const jobs = await table(files, { notify: effect.executor() }, changes);
    for (let i = 0; i < 10; i++) expect(jobs.job("notify", notify(), by).status).toBe("pending");
    effect.release();
    await jobs.idle();
    expect(effect.calls).toHaveLength(1);
    expect(jobs.get("notify")).toEqual({ status: "done", outcome: "sent" });
    expect(changes).toEqual(["notify"]);
    // Reloaded: the outcome is read back, nothing starts again.
    const again = held(() => "again");
    again.open();
    const reloaded = await table(files, { notify: again.executor() });
    expect(reloaded.job("notify", notify(), by)).toEqual({ status: "done", outcome: "sent" });
    await reloaded.idle();
    expect(again.calls).toHaveLength(0);
  });

  it("writes `started` before the effect begins", async () => {
    const files = memFiles();
    let seen: unknown;
    const jobs = await table(files, {
      notify: {
        run: async () => {
          seen = (await jobStore(files, "r1", "root").read("notify"))?.status;
          return "sent";
        },
      },
    });
    jobs.job("notify", notify(), by);
    await jobs.idle();
    expect(seen).toBe("started");
  });

  it("supersedes a job when its input changes: the new one runs, the old outcome is dropped", async () => {
    const files = memFiles();
    const first = held(() => "first");
    const jobs = await table(files, { notify: first.executor() });
    jobs.job("notify", notify("ann"), by);
    await new Promise((r) => setTimeout(r, 0));
    const view = jobs.job("notify", notify("bob"), by);
    expect(view.status).toBe("pending");
    first.open();
    await jobs.idle();
    expect(first.calls.map((c) => c.to)).toEqual(["ann", "bob"]);
    expect(first.signals[0].aborted).toBe(true);
    const record = jobs.record("notify");
    expect(record?.input.to).toBe("bob");
    expect(record?.superseded).toEqual([jobDigest(notify("ann"))]);
    // A late delivery of the old generation is dropped.
    expect(await jobs.complete("notify", jobDigest(notify("ann")), { outcome: "late" })).toBe(
      false,
    );
    expect(jobs.get("notify")).toEqual({ status: "done", outcome: "first" });
  });

  it("fails a job without an executor for its kind", async () => {
    const jobs = await table(memFiles(), {});
    jobs.job("x", { kind: "nobody", input: {} }, by);
    await jobs.idle();
    expect(jobs.get("x")).toEqual({
      status: "failed",
      error: 'no executor for job kind "nobody"',
    });
  });

  it("records an executor's error as the job's failure", async () => {
    const jobs = await table(memFiles(), {
      notify: {
        run: async () => {
          throw new Error("refused");
        },
      },
    });
    jobs.job("notify", notify(), by);
    await jobs.idle();
    expect(jobs.get("notify")).toEqual({ status: "failed", error: "refused" });
  });

  it("delivers a deferred outcome once, through complete", async () => {
    const changes: string[] = [];
    const jobs = await table(memFiles(), { later: { run: async () => DEFERRED } }, changes);
    jobs.job("later", { kind: "later", input: {} }, by);
    await jobs.idle();
    expect(jobs.get("later")?.status).toBe("pending");
    const digest = jobDigest({ kind: "later", input: {} });
    expect(await jobs.complete("later", digest, { outcome: 42 })).toBe(true);
    expect(await jobs.complete("later", digest, { outcome: 43 })).toBe(false);
    expect(jobs.get("later")).toEqual({ status: "done", outcome: 42 });
    expect(changes).toEqual(["later"]);
  });

  it("cancels the pending jobs of a visit that ended: aborted, late outcome dropped", async () => {
    const effect = held(() => "sent");
    const changes: string[] = [];
    const jobs = await table(memFiles(), { notify: effect.executor() }, changes);
    jobs.job("notify", notify(), by);
    jobs.job("other", notify("bob"), { state: "Other", visit: 1 });
    await new Promise((r) => setTimeout(r, 0));
    await jobs.cancelVisit("Send", 1);
    expect(effect.signals[0].aborted).toBe(true);
    expect(jobs.get("notify")).toEqual({ status: "cancelled" });
    effect.release();
    await jobs.idle();
    expect(jobs.get("notify")).toEqual({ status: "cancelled" });
    expect(jobs.get("other")).toEqual({ status: "done", outcome: "sent" });
    // Requested again by a later visit: it starts again.
    expect(jobs.job("notify", notify(), { state: "Send", visit: 2 }).status).toBe("pending");
    await jobs.idle();
    expect(effect.calls).toHaveLength(3);
    expect(jobs.get("notify")).toEqual({ status: "done", outcome: "sent" });
  });
});

describe("a job table's handles (statewalker-fsm#272)", () => {
  /** Counts the records the table walks: a lookup by handle should walk none. */
  function countWalks(jobs: Jobs) {
    const records = (jobs as unknown as { records: Map<string, unknown> }).records;
    const walked = { count: 0 };
    const values = records.values.bind(records);
    records.values = () => {
      const it = values();
      return {
        [Symbol.iterator]() {
          return this;
        },
        next() {
          const step = it.next();
          if (!step.done) walked.count++;
          return step;
        },
      } as MapIterator<unknown>;
    };
    return walked;
  }

  it("finds a job by its handle without walking the table, and not once the handle is gone", async () => {
    const started = {
      handsOver: true,
      run: async (record: JobRecord, ctx: { started(handle: unknown): Promise<void> }) => {
        await ctx.started(`child-${record.key}`);
        return DEFERRED;
      },
    };
    const jobs = await table(memFiles(), { spawn: started });
    const n = 200;
    for (let i = 0; i < n; i++) jobs.job(`k${i}`, { kind: "spawn", input: { i } }, by);
    await jobs.idle();
    const walked = countWalks(jobs);
    for (let i = 0; i < n; i++) {
      expect(jobs.byHandle("spawn", `child-k${i}`)?.key).toBe(`k${i}`);
    }
    expect(jobs.byHandle("spawn", "child-none")).toBeUndefined();
    expect(jobs.byHandle("notify", "child-k0")).toBeUndefined();
    expect(walked.count).toBe(0);
    // Superseded by another request: its handle is gone with it.
    jobs.job("k0", { kind: "spawn", input: { i: "other" } }, by);
    expect(jobs.byHandle("spawn", "child-k0")).toBeUndefined();
    await jobs.idle();
    expect(jobs.byHandle("spawn", "child-k0")?.key).toBe("k0");
  });

  it("finds the handles recorded before a reload", async () => {
    const files = memFiles();
    const started = {
      handsOver: true,
      run: async (record: JobRecord, ctx: { started(handle: unknown): Promise<void> }) => {
        await ctx.started(`child-${record.key}`);
        return DEFERRED;
      },
      probe: async () => ({ happened: true, pending: true }) as const,
    };
    const first = await table(files, { spawn: started });
    first.job("a", { kind: "spawn", input: {} }, by);
    await first.idle();
    const second = await table(files, { spawn: started });
    expect(second.byHandle("spawn", "child-a")?.key).toBe("a");
  });
});

describe("recovery after a crash between start and outcome", () => {
  /** Starts a job and drops the table without its outcome, as a host that died would. */
  async function crashed(request: JobRequest, executor?: JobExecutor) {
    const files = memFiles();
    const effect = held(() => "first");
    const jobs = await table(files, { [request.kind]: executor ?? effect.executor() });
    jobs.job("j", request, by);
    await new Promise((r) => setTimeout(r, 5));
    jobs.abandon();
    effect.release();
    if (!executor) await jobs.idle();
    expect((await jobStore(files, "r1", "root").read("j"))?.status).toMatch(/started|running/);
    return files;
  }

  it("fails a job that is neither idempotent nor deduplicated (the default)", async () => {
    const files = await crashed(notify());
    const again = held(() => "second");
    again.open();
    const jobs = await table(files, { notify: again.executor() });
    expect(jobs.job("j", notify(), by).status).toBe("failed");
    expect(jobs.get("j")?.error).toMatch(/interrupted/);
    expect(again.calls).toHaveLength(0);
  });

  it("retries an idempotent job once", async () => {
    const files = await crashed(notify("ann", { idempotent: true }));
    const again = held(() => "second");
    again.open();
    const jobs = await table(files, { notify: again.executor() });
    await jobs.idle();
    expect(again.calls).toHaveLength(1);
    expect(jobs.get("j")).toEqual({ status: "done", outcome: "second" });
    expect(jobs.record("j")?.attempts.map((a) => a.error ?? "ok")).toEqual(["interrupted", "ok"]);
  });

  it("retries a deduplicated job with the same dedupe key", async () => {
    const keys: (string | undefined)[] = [];
    const executor: JobExecutor = {
      run: async (record) => {
        keys.push(record.dedupeKey);
        return new Promise(() => {});
      },
    };
    const files = await crashed(notify("ann", { dedupe: true }), executor);
    const jobs = await table(files, {
      notify: {
        run: async (record) => {
          keys.push(record.dedupeKey);
          return "ok";
        },
      },
    });
    await jobs.idle();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBeTypeOf("string");
    expect(keys[1]).toBe(keys[0]);
  });

  it("blocks a job of policy ask until a person decides", async () => {
    const files = await crashed(notify("ann", { recovery: "ask" }));
    const again = held(() => "second");
    again.open();
    const jobs = await table(files, { notify: again.executor() });
    expect(jobs.get("j")?.status).toBe("blocked");
    jobs.job("j", notify("ann", { recovery: "ask" }), by);
    await jobs.idle();
    expect(again.calls).toHaveLength(0);
    await jobs.decide("j", "retry");
    await jobs.idle();
    expect(again.calls).toHaveLength(1);
    expect(jobs.get("j")).toEqual({ status: "done", outcome: "second" });
  });

  it("counts as work under way until its end is stored and told", async () => {
    // An instance unloaded in between would go on twice (statewalker-fsm#535).
    const files = await crashed(notify("ann", { recovery: "ask" }));
    const changes: string[] = [];
    const jobs = await table(files, {}, changes);
    changes.length = 0;
    const decided = jobs.decide("j", "fail");
    expect([jobs.get("j")?.status, jobs.starting, changes]).toEqual(["failed", 1, []]);
    await decided;
    expect([jobs.starting, changes]).toEqual([0, ["j"]]);
  });

  it("probes a job of policy probe: the effect happened, is under way, or starts again", async () => {
    for (const [answer, expected, calls] of [
      [{ happened: true, outcome: "found" }, { status: "done", outcome: "found" }, 0],
      [{ happened: true, pending: true }, { status: "pending" }, 0],
      [{ happened: false }, { status: "done", outcome: "second" }, 1],
    ] as const) {
      const files = await crashed(notify("ann", { recovery: "probe" }));
      const again = held(() => "second");
      again.open();
      const jobs = await table(files, {
        notify: again.executor({ probe: async () => answer }),
      });
      await jobs.idle();
      expect(jobs.get("j")).toEqual(expected);
      expect(again.calls).toHaveLength(calls);
    }
  });

  it("keeps a handle recorded before the effect, and reuses it on a retry", async () => {
    const handles: unknown[] = [];
    const executor: JobExecutor = {
      run: async (record, { started }) => {
        handles.push(record.handle);
        await started(record.handle ?? "child-1");
        return new Promise(() => {});
      },
      probe: async () => ({ happened: false }),
    };
    const files = await crashed(notify("ann", { recovery: "probe" }), executor);
    expect((await jobStore(files, "r1", "root").read("j"))?.handle).toBe("child-1");
    const jobs = await table(files, { notify: executor });
    await new Promise((r) => setTimeout(r, 0));
    expect(handles).toEqual([undefined, "child-1"]);
    jobs.abandon();
  });
});

describe("the spawn executor", () => {
  /** A port that records what it is asked; `gate` holds `allocate` until released. */
  function port() {
    const log: string[] = [];
    const p: SpawnPort = {
      allocate: () => {
        log.push("allocate");
        return "root.1";
      },
      create: async (child) => {
        log.push(`create ${child}`);
      },
      settle: (key) => {
        log.push(`settle ${key}`);
      },
      status: () => "absent",
    };
    return { log, port: p };
  }
  const request = spawnJob({ process: "Kid" });

  it("records the child's id before it creates the child, then frees its place", async () => {
    const { log, port: p } = port();
    const jobs = await table(memFiles(), { spawn: spawnExecutor(p) });
    jobs.job("kid", request, by);
    await jobs.idle();
    expect(log).toEqual(["allocate", "create root.1", "settle kid"]);
    expect(jobs.record("kid")).toMatchObject({ status: "running", handle: "root.1" });
  });

  it("frees the place of a spawn cancelled before its executor ran, and creates no child", async () => {
    const { log, port: p } = port();
    const jobs = await table(memFiles(), { spawn: spawnExecutor(p) });
    jobs.job("kid", request, by);
    await jobs.cancelVisit(by.state, by.visit); // during its write-ahead
    await jobs.idle();
    expect(log).toEqual(["settle kid"]);
    expect(jobs.get("kid")).toEqual({ status: "cancelled" });
  });

  it("creates no child once cancelled while the child's id was being recorded, and frees its place", async () => {
    const { log, port: p } = port();
    let jobs: Jobs | undefined;
    jobs = await Jobs.load({
      files: memFiles(),
      run: "r1",
      instance: "root",
      executors: { spawn: spawnExecutor(p) },
      now: () => 1000,
      // The visit exits while the record with the child's id is written.
      onRecord: (record) => {
        if (record.status === "running") void jobs?.cancelVisit(by.state, by.visit);
      },
    });
    jobs.job("kid", request, by);
    await jobs.idle();
    expect(log).toEqual(["allocate", "settle kid"]);
    expect(jobs.get("kid")).toEqual({ status: "cancelled" });
  });
});

describe("an alternative's job records", () => {
  const record = (over: Partial<JobRecord>): JobRecord => ({
    version: 1,
    key: "j",
    kind: "notify",
    input: {},
    digest: "sha256:0",
    recovery: "fail",
    by,
    status: "done",
    attempts: [{ startedAt: 10, endedAt: 20 }],
    outcome: "sent",
    ...over,
  });
  it("keep an outcome recorded before the branch point, and drop a job requested after it", () => {
    expect(branchJobRecord(record({}), { requested: true, ended: true })).toEqual(record({}));
    expect(branchJobRecord(record({}), { requested: false, ended: false })).toBeUndefined();
  });
  it("drop a job under way at the point or requested after it (live), or copy its outcome (recorded)", () => {
    const point = { requested: true, ended: false };
    const later = { requested: false, ended: false };
    expect(branchJobRecord(record({}), later, "recorded")).toEqual(record({}));
    expect(branchJobRecord(record({}), point)).toBeUndefined();
    expect(branchJobRecord(record({}), point, "recorded")).toEqual(record({}));
    const pending = record({
      status: "started",
      attempts: [{ startedAt: 10 }],
      outcome: undefined,
    });
    expect(branchJobRecord(pending, point, "recorded")).toBeUndefined();
  });
  it("count a job of a visit still active at the point as ended when its outcome came before it", () => {
    const done = record({ attempts: [{ startedAt: 10, endedAt: 20 }] });
    const active = { count: 1, active: true };
    expect(branchPointOf(done, { ...active, time: 25 })).toEqual({ requested: true, ended: true });
    // At the same time or before its end: still under way at the point.
    expect(branchPointOf(done, { ...active, time: 20 })).toEqual({ requested: true, ended: false });
    const pending = record({ status: "started", attempts: [{ startedAt: 10 }] });
    expect(branchPointOf(pending, { ...active, time: 25 })).toEqual({
      requested: true,
      ended: false,
    });
    // Its visit ended, or a later one is active: ended; its state not visited yet: not requested.
    expect(branchPointOf(pending, { count: 1, active: false, time: 5 }).ended).toBe(true);
    expect(branchPointOf(pending, { count: 2, active: true, time: 5 }).ended).toBe(true);
    expect(branchPointOf(pending, { count: 0, active: false, time: 5 }).requested).toBe(false);
    expect(branchPointOf(pending, { ...active, time: 5, called: true }).ended).toBe(true);
  });

  it("turn a spawn whose child runs at the point into a running record, with no outcome", () => {
    const spawn = record({ kind: "spawn", handle: "root.1", outcome: { status: "completed" } });
    const kept = runningJobRecord(spawn);
    expect(kept).toMatchObject({
      status: "running",
      handle: "root.1",
      attempts: [{ startedAt: 10 }],
    });
    expect(kept).not.toHaveProperty("outcome");
  });
});

describe("jobBranchPolicy (statewalker/statewalker-fsm#160)", () => {
  it("takes a mode per kind", () => {
    expect(jobBranchPolicy({})).toEqual({});
    expect(jobBranchPolicy({ notify: "recorded", mail: "live" })).toEqual({
      notify: "recorded",
      mail: "live",
    });
  });

  it("refuses what is not a policy with a RangeError", () => {
    for (const value of [
      undefined,
      null,
      "recorded",
      ["recorded"],
      1,
      { notify: "sometimes" },
      { notify: 1 },
    ]) {
      expect(() => jobBranchPolicy(value)).toThrow(RangeError);
    }
  });
});

// PROTOTYPE tests (statewalker-root#687, recorded jobs): exactly-once starts across handler re-runs,
// re-entry and crashes, under each recovery policy; spawns as jobs; agent states as jobs; the
// ctx.job style against chart-declared jobs; the engine-run runner against a task queue.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { scriptedAdapter } from "../../src/agents/index.ts";
import type { RunFiles } from "../../src/core/index.ts";
import {
  agentExecutor,
  DEFERRED,
  decodeJobRecord,
  httpExecutor,
  type JobExecutor,
  type JobRequest,
  Jobs,
  type JobTask,
  jobStore,
  notifyExecutor,
  queueExecutor,
  type RecoveryPolicy,
  spawnExecutor,
} from "../../src/jobs/index.ts";
import { Host, type HostOptions, type ProcessDef } from "./driver.ts";

const memFiles = () => new MemFilesApi() as unknown as RunFiles;

/** An effect the test holds: every call is counted and waits until released. */
function held<T>(result: (input: Record<string, unknown>) => T) {
  const calls: Record<string, unknown>[] = [];
  let release: () => void = () => {};
  let gate = new Promise<void>((r) => {
    release = r;
  });
  return {
    calls,
    release: () => release(),
    rearm: () => {
      gate = new Promise<void>((r) => {
        release = r;
      });
    },
    open: () => {
      gate = Promise.resolve();
    },
    async call(input: Record<string, unknown>): Promise<T> {
      calls.push(input);
      await gate;
      return result(input);
    },
  };
}

/** The same notification process in both declaration styles. */
function notifyProcess(style: "ctx.job" | "chart", policy?: RecoveryPolicy): ProcessDef {
  const request = (v: Record<string, unknown>): JobRequest => ({
    kind: "notify",
    input: { to: String(v.to), message: `Hello ${v.name}` },
    ...(policy ? { recovery: policy } : {}),
  });
  const key = style === "ctx.job" ? "notify" : "Send.notify";
  return {
    initial: "Send",
    states: {
      Send: {
        ...(style === "ctx.job"
          ? { handler: (ctx) => void ctx.job("notify", request(ctx.variables)) }
          : { jobs: { notify: request } }),
        observe: (ctx) => {
          const job = ctx.jobs.get(key);
          return job?.status === "done" ? "sent" : job?.status === "failed" ? "failed" : undefined;
        },
        on: { sent: "Done", failed: "Failed" },
      },
      Done: { on: {} },
      Failed: { on: {} },
    },
  };
}

function notifyHost(
  files: RunFiles,
  style: "ctx.job" | "chart",
  effect: ReturnType<typeof held<string>>,
  policy?: RecoveryPolicy,
): HostOptions {
  return {
    files,
    run: "r1",
    processes: { Notify: notifyProcess(style, policy) },
    executors: { notify: notifyExecutor((to, message) => effect.call({ to, message })) },
  };
}

const VARS = { to: "ann@example.org", name: "Ann" };

describe.each(["ctx.job", "chart"] as const)("jobs declared by %s", (style) => {
  it("re-running the handler 10 times starts the job once", async () => {
    const files = memFiles();
    const effect = held(() => "msg-1");
    const host = await Host.start(notifyHost(files, style, effect), "Notify", VARS);
    const root = host.get();
    for (let i = 0; i < 10; i++) await root.evaluate();
    expect(root.handlerRuns).toBeGreaterThanOrEqual(11);
    effect.release();
    await host.settle();
    expect(effect.calls).toHaveLength(1);
    expect(root.cp.state).toBe("Done");
    expect(root.jobs.effects).toBe(1);
    expect(root.jobs.writes).toBe(2); // started (write-ahead) + done
    const store = jobStore(files, "r1", "root");
    expect((await store.list()).map((r) => [r.status, r.attempts.length])).toEqual([["done", 1]]);
  });

  it("a crash mid-call, policy fail (the default of a non-idempotent job): never resent", async () => {
    const files = memFiles();
    const effect = held(() => "msg-1");
    const host = await Host.start(notifyHost(files, style, effect), "Notify", VARS);
    host.crash();
    effect.release(); // the call returns after the host died: nothing records it
    const again = held(() => "msg-2");
    const reloaded = await Host.open(notifyHost(files, style, again));
    expect(reloaded.get().cp.state).toBe("Failed");
    expect(again.calls).toHaveLength(0);
    const record = (await jobStore(files, "r1", "root").list())[0];
    expect(record).toMatchObject({ status: "failed", recovery: "fail" });
    expect(record.error).toMatch(/interrupted/);
  });

  it("a crash mid-call, policy ask: blocked until a person decides; retry sends once more", async () => {
    const files = memFiles();
    const effect = held(() => "msg-1");
    const host = await Host.start(notifyHost(files, style, effect, "ask"), "Notify", VARS);
    host.crash();
    const again = held(() => "msg-2");
    again.open();
    const reloaded = await Host.open(notifyHost(files, style, again, "ask"));
    const root = reloaded.get();
    const key = style === "ctx.job" ? "notify" : "Send.notify";
    expect(root.cp.state).toBe("Send");
    expect(root.jobs.get(key)?.status).toBe("blocked");
    for (let i = 0; i < 5; i++) await root.evaluate(); // re-runs while blocked start nothing
    expect(again.calls).toHaveLength(0);
    await root.jobs.decide(key, "retry");
    await reloaded.settle();
    expect(again.calls).toHaveLength(1);
    expect(root.cp.state).toBe("Done");
    expect(root.jobs.record(key)?.attempts.map((a) => a.error ?? "ok")).toEqual([
      "interrupted",
      "ok",
    ]);
  });

  it("a crash mid-call, policy retry (idempotent): started again once", async () => {
    const files = memFiles();
    const effect = held(() => "msg-1");
    await Host.start(notifyHost(files, style, effect, "retry"), "Notify", VARS).then((h) =>
      h.crash(),
    );
    const again = held(() => "msg-2");
    again.open();
    const reloaded = await Host.open(notifyHost(files, style, again, "retry"));
    expect(again.calls).toHaveLength(1);
    expect(reloaded.get().cp.state).toBe("Done");
  });
});

describe("re-entering a state", () => {
  const draft = (calls: string[]): HostOptions["processes"] => ({
    Doc: {
      initial: "Draft",
      states: {
        Draft: {
          handler: (ctx) => {
            delete ctx.variables.decision; // idempotent: consumes the review's decision
            ctx.job("draft", {
              kind: "write",
              input: { topic: ctx.variables.topic, feedback: ctx.variables.feedback ?? null },
            });
          },
          observe: (ctx) => {
            const j = ctx.jobs.get("draft");
            if (j?.status !== "done") return undefined;
            ctx.variables.text = j.outcome;
            return "drafted";
          },
          on: { drafted: "Review" },
        },
        Review: {
          observe: (ctx) => ctx.variables.decision as string | undefined,
          on: { revise: "Draft", approve: "Done" },
        },
        Done: { on: {} },
      },
    },
  });
  it("never repeats a job whose outcome is recorded; new input is a new generation", async () => {
    const files = memFiles();
    const calls: string[] = [];
    const options: HostOptions = {
      files,
      run: "r1",
      processes: draft(calls),
      executors: {
        write: {
          run: async (r) => {
            calls.push(String(r.input.feedback));
            return `text(${r.input.feedback})`;
          },
        },
      },
    };
    const host = await Host.start(options, "Doc", { topic: "jobs" });
    const root = host.get();
    expect(root.cp.state).toBe("Review");
    // Sent back with no new feedback: the recorded draft stands.
    root.cp.variables.decision = "revise";
    await root.evaluate();
    await host.settle();
    expect(root.cp).toMatchObject({ state: "Review", visit: 2 });
    expect(calls).toEqual(["null"]);
    // New feedback: a new generation of the same key, started once.
    root.cp.variables.decision = "revise";
    root.cp.variables.feedback = "shorter";
    await root.evaluate();
    await host.settle();
    expect(calls).toEqual(["null", "shorter"]);
    expect(root.cp.variables.text).toBe("text(shorter)");
    expect(root.jobs.record("draft")?.superseded).toHaveLength(1);
  });
});

describe("HTTP calls with a dedupe key", () => {
  it("a retry after a lost response is applied once by a server honouring Idempotency-Key", async () => {
    const files = memFiles();
    const applied = new Map<string, string>();
    let requests = 0;
    let dropResponse = true;
    const server = async (
      _url: string,
      init: { headers: Record<string, string>; body?: string },
    ) => {
      requests++;
      const key = init.headers["idempotency-key"];
      if (!applied.has(key)) applied.set(key, `order-${applied.size + 1}`);
      if (dropResponse) await new Promise(() => {}); // the host dies before the answer
      return { status: 201, text: async () => applied.get(key) as string };
    };
    const processes: HostOptions["processes"] = {
      Order: {
        initial: "Place",
        states: {
          Place: {
            handler: (ctx) =>
              void ctx.job("order", {
                kind: "http",
                input: { url: "https://shop.example/orders", body: String(ctx.variables.item) },
                dedupe: true,
              }),
            observe: (ctx) => (ctx.jobs.get("order")?.status === "done" ? "placed" : undefined),
            on: { placed: "Done" },
          },
          Done: { on: {} },
        },
      },
    };
    const options = { files, run: "r1", processes, executors: { http: httpExecutor(server) } };
    const host = await Host.start(options, "Order", { item: "book" });
    host.crash();
    dropResponse = false;
    const reloaded = await Host.open(options);
    expect(requests).toBe(2);
    expect(applied.size).toBe(1);
    expect(reloaded.get().cp.state).toBe("Done");
    const record = reloaded.get().jobs.record("order");
    expect(record?.dedupeKey).toMatch(/^r1\/root\/order\/[0-9a-f]{16}$/);
    expect(record?.outcome).toEqual({ status: 201, body: "order-1" });
  });
});

describe("spawns as jobs", () => {
  const processes = (work: ReturnType<typeof held<string>>): HostOptions["processes"] => ({
    Parent: {
      initial: "Fan",
      states: {
        Fan: {
          handler: (ctx) =>
            void ctx.job("review", {
              kind: "spawn",
              input: { process: "Child", parameters: { doc: ctx.variables.doc } },
              recovery: "probe",
            }),
          observe: (ctx) => (ctx.jobs.get("review")?.status === "done" ? "joined" : undefined),
          on: { joined: "Done" },
        },
        Done: { on: {} },
      },
    },
    Child: {
      initial: "Work",
      states: {
        Work: {
          handler: (ctx) => void ctx.job("work", { kind: "work", input: {}, idempotent: true }),
          observe: (ctx) => (ctx.jobs.get("work")?.status === "done" ? "ok" : undefined),
          on: { ok: "#end" },
        },
      },
    },
  });
  const options = (files: RunFiles, work: ReturnType<typeof held<string>>): HostOptions => ({
    files,
    run: "r1",
    processes: processes(work),
    executors: { work: { run: (r) => work.call(r.input) } },
  });

  it("creates a child once per key across re-runs and a crash; its end is the job's outcome", async () => {
    const files = memFiles();
    const work = held(() => "worked");
    const host = await Host.start(options(files, work), "Parent", { doc: "d1" });
    for (let i = 0; i < 10; i++) await host.get().evaluate();
    await host.settle();
    expect(host.childCreates).toBe(1);
    expect(host.get().jobs.record("review")).toMatchObject({ status: "running", handle: "root.1" });
    host.crash();

    const again = held(() => "worked");
    again.open();
    const reloaded = await Host.open(options(files, again));
    await reloaded.settle();
    expect(reloaded.childCreates).toBe(0);
    expect(reloaded.get("root.1").cp.ended).toBe("ok");
    expect(reloaded.get().cp.state).toBe("Done");
    expect(reloaded.get().jobs.get("review")?.outcome).toEqual({
      child: "root.1",
      ended: "ok",
      status: "completed",
    });
  });

  it("a child that ended while no host was loaded is seen on reload (the spawn job is probed)", async () => {
    const files = memFiles();
    const work = held(() => "worked");
    const host = await Host.start(options(files, work), "Parent", { doc: "d1" });
    // The child ends and checkpoints, but the parent never hears it (the host dies in between).
    const child = host.get("root.1");
    const parent = host.get();
    parent.jobs.abandon();
    (parent.jobs as unknown as { complete: () => Promise<boolean> }).complete = async () => false;
    work.release();
    await host.settle();
    expect(child.cp.ended).toBe("ok");
    expect(parent.cp.state).toBe("Fan");
    host.crash();
    const reloaded = await Host.open(
      options(
        files,
        held(() => "x"),
      ),
    );
    expect(reloaded.get().cp.state).toBe("Done");
  });

  it("a crash between recording the child's id and creating it: the retry reuses the id", async () => {
    const files = memFiles();
    const created: string[] = [];
    let ids = 0;
    let hang = true;
    const port = {
      allocate: () => `root.${++ids}`,
      create: async (child: string) => {
        if (hang) await new Promise(() => {});
        created.push(child);
      },
      status: async (child: string) =>
        created.includes(child) ? ("running" as const) : ("absent" as const),
    };
    const store = () => jobStore(files, "r1", "root");
    const jobs = await Jobs.load({
      store: store(),
      executors: { spawn: spawnExecutor(port) },
      now: () => 0,
    });
    jobs.job(
      "c",
      { kind: "spawn", input: { process: "Child" }, recovery: "probe" },
      { state: "S", visit: 1 },
    );
    await new Promise((r) => setTimeout(r, 0));
    jobs.abandon();
    hang = false;
    const again = await Jobs.load({
      store: store(),
      executors: { spawn: spawnExecutor(port) },
      now: () => 0,
    });
    await again.idle();
    expect(created).toEqual(["root.1"]);
    expect(again.record("c")).toMatchObject({ status: "running", handle: "root.1" });
  });
});

describe("agent states as jobs", () => {
  const standIn = { calls: 0, hang: false };
  const adapter = scriptedAdapter({
    standIns: {
      Draft: async (call) => {
        standIn.calls++;
        if (standIn.hang) await new Promise(() => {});
        return { outputs: { text: `draft of: ${call.prompt}` }, summary: "drafted" };
      },
    },
  });
  const options = (files: RunFiles, recovery?: RecoveryPolicy): HostOptions => ({
    files,
    run: "r1",
    processes: {
      Writer: {
        initial: "Draft",
        states: {
          Draft: {
            agent: {
              prompt: (v) => `write about ${v.topic}`,
              outputs: ["text"],
              ...(recovery ? { recovery } : {}),
            },
            on: { done: "Done", failed: "Failed" },
          },
          Done: { on: {} },
          Failed: { on: {} },
        },
      },
    },
    executors: {
      agent: agentExecutor({
        adapter,
        files,
        source: (r) => ({
          run: "r1",
          instance: "root",
          process: "Writer",
          hash: "h",
          state: r.key.split(".")[0],
          visit: r.by.visit,
          call: r.attempts.length,
        }),
      }),
    },
  });

  it("runs the agent call once; its outputs land in the variables", async () => {
    standIn.calls = 0;
    standIn.hang = false;
    const files = memFiles();
    const host = await Host.start(options(files), "Writer", { topic: "jobs" });
    for (let i = 0; i < 10; i++) await host.get().evaluate();
    expect(standIn.calls).toBe(1);
    expect(host.get().cp).toMatchObject({
      state: "Done",
      variables: { text: "draft of: write about jobs" },
    });
    const record = host.get().jobs.record("Draft.agent");
    expect(record).toMatchObject({ kind: "agent", recovery: "fail", status: "done" });
  });

  it("a crash mid-call fails the state (policy fail); with ask, a person retries it", async () => {
    standIn.calls = 0;
    standIn.hang = true;
    const files = memFiles();
    (await Host.start(options(files), "Writer", { topic: "jobs" })).crash();
    standIn.hang = false;
    const failed = await Host.open(options(files));
    expect(failed.get().cp.state).toBe("Failed");
    expect(standIn.calls).toBe(1);

    standIn.calls = 0;
    standIn.hang = true;
    const files2 = memFiles();
    (await Host.start(options(files2, "ask"), "Writer", { topic: "jobs" })).crash();
    standIn.hang = false;
    const asked = await Host.open(options(files2, "ask"));
    expect(asked.get().jobs.get("Draft.agent")?.status).toBe("blocked");
    await asked.get().jobs.decide("Draft.agent", "retry");
    await asked.settle();
    expect(standIn.calls).toBe(2);
    expect(asked.get().cp.state).toBe("Done");
  });
});

describe("who runs a job: engine-run against a task queue", () => {
  /** A queue that dedupes by callId; `hold` makes the next enqueue store the task, then hang. */
  function taskQueue() {
    const tasks = new Map<string, JobTask>();
    const q = { tasks, enqueues: 0, hold: false };
    const enqueue = async (task: JobTask) => {
      q.enqueues++;
      if (!tasks.has(task.callId)) tasks.set(task.callId, task);
      if (q.hold) await new Promise(() => {});
    };
    return { q, enqueue };
  }
  const options = (files: RunFiles, enqueue: (t: JobTask) => Promise<void>): HostOptions => ({
    files,
    run: "r1",
    processes: { Notify: notifyProcess("ctx.job") }, // policy fail: a notification
    executors: { notify: queueExecutor(enqueue) },
  });
  /** The worker: runs each task once by callId, delivers its outcome to the run. */
  async function work(tasks: Map<string, JobTask>, host: Host, done: Set<string>) {
    for (const task of tasks.values()) {
      if (done.has(task.callId)) continue;
      done.add(task.callId);
      await host.get().jobs.complete(task.reply.key, task.reply.digest, { outcome: { id: "m" } });
    }
    await host.settle();
  }

  it("handed over before a crash: the job stays running, and the worker's delivery lands", async () => {
    const files = memFiles();
    const { q, enqueue } = taskQueue();
    const host = await Host.start(options(files, enqueue), "Notify", VARS);
    for (let i = 0; i < 10; i++) await host.get().evaluate();
    expect(q.enqueues).toBe(1);
    expect(host.get().jobs.record("notify")?.status).toBe("running");
    host.crash();
    const reloaded = await Host.open(options(files, enqueue));
    expect(q.enqueues).toBe(1);
    const done = new Set<string>();
    await work(q.tasks, reloaded, done);
    expect(done.size).toBe(1);
    expect(reloaded.get().cp.state).toBe("Done");
    expect(reloaded.get().jobs.writes).toBe(1); // this host only wrote the outcome
  });

  it("a crash mid hand-off: handed over again on reload (deduped by callId), even with policy fail", async () => {
    const files = memFiles();
    const { q, enqueue } = taskQueue();
    q.hold = true;
    (await Host.start(options(files, enqueue), "Notify", VARS)).crash();
    q.hold = false;
    const reloaded = await Host.open(options(files, enqueue));
    expect([q.enqueues, q.tasks.size]).toEqual([2, 1]);
    const done = new Set<string>();
    await work(q.tasks, reloaded, done);
    expect(done.size).toBe(1);
    expect(reloaded.get().cp.state).toBe("Done");
  });
});

describe("the stored shape", () => {
  it("one file per key under instances/<instance>/jobs, versioned", async () => {
    const files = memFiles();
    const effect = held(() => "msg-1");
    effect.open();
    await Host.start(notifyHost(files, "ctx.job", effect), "Notify", VARS);
    const names: string[] = [];
    for await (const e of files.list("/runs/r1/instances/root/jobs")) names.push(e.name);
    expect(names).toEqual(["notify.json"]);
    let text = "";
    for await (const b of files.read("/runs/r1/instances/root/jobs/notify.json"))
      text += new TextDecoder().decode(b);
    const record = decodeJobRecord(text);
    expect(record.version).toBe(1);
    console.log(`SAMPLE RECORD\n${text}`);
    expect(() => decodeJobRecord(JSON.stringify({ ...record, version: 2 }))).toThrow(/version 2/);
  });
});

export { DEFERRED, type JobExecutor };

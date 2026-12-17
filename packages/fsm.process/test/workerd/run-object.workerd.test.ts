// The run object end to end in workerd: a Durable Object per run on the SQLite store, the run
// directory (published bundles and the run index), processes through the Worker Loader, the
// alarm clock, and A2UI clients and the engine API over hibernating WebSockets.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ClientStub } from "@statewalker/webrun-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, fileTransfersClient, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { answerForm } from "./answer-form.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(
    {
      ...expenseLibrary(),
      ...timerLibrary(),
      ...draftLibrary(),
      ...bossLibrary(),
      ...noteLibrary(),
    },
    {
      bundler: nodeBundler(),
    },
  );
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles satisfies ProcessBundle[] });
});
afterAll(() => workerd?.dispose());

/**
 * A run id of a test on the file's shared workerd, the test's own on each attempt: a test the time
 * budget retries starts its runs again instead of finding them taken (statewalker/statewalker-fsm#252).
 */
const runId = (name: string) => (testAttempt() === 0 ? name : `${name}-${testAttempt()}`);

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Note: its one leaf writes a file, then the run ends. */
function noteLibrary(): Record<string, string> {
  return {
    "Note/process.json": file({ name: "Note", version: 1, description: "Write a note." }),
    "Note/process.fsm.json": file({
      key: "Note",
      description: "Write a note.",
      outcome: "Noted.",
      transitions: [
        ["", "*", "Write"],
        ["Write", "done", ""],
      ],
      states: [
        {
          key: "Write",
          description: "Write the note.",
          outcome: "Written.",
          outputs: { files: [{ path: "note.txt", description: "The note." }] },
          events: { done: "Written." },
        },
      ],
    }),
    "Note/handlers/main/write.ts":
      'export async function Write(ctx: any) {\n  await ctx.files.write("note.txt", "noted");\n}\n',
    "Note/triggers/write.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Write = observe({ watch: [] }, () => "done");`,
      ``,
    ].join("\n"),
  };
}

/** Draft: its one leaf asks for a long job (`slow`, run by the runner object) and ends with it. */
function draftLibrary(): Record<string, string> {
  return {
    "Draft/process.json": file({ name: "Draft", version: 1, description: "Draft a text." }),
    "Draft/process.fsm.json": file({
      key: "Draft",
      description: "Draft a text.",
      outcome: "Drafted.",
      transitions: [
        ["", "*", "Write"],
        ["Write", "drafted", ""],
      ],
      states: [
        {
          key: "Write",
          description: "Write it.",
          outcome: "Written.",
          outputs: { variables: [{ name: "draft", description: "The text." }] },
          events: { drafted: "The text is written." },
        },
      ],
    }),
    "Draft/handlers/main/write.ts":
      'export function Write(ctx: any) {\n  ctx.job("draft", { kind: "slow", input: { topic: "tides" } });\n}\n',
    "Draft/triggers/write.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Write = observe({ watch: ["job:draft"] }, (d) => {`,
      `  const job = d.get("job:draft") as any;`,
      `  return job?.status === "done" ? { event: "drafted", assign: { draft: job.outcome } } : undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

/**
 * The timer the processes below wait on: long enough for a test to evict the run's object while it
 * waits, short enough to keep each test within the CI test budget.
 */
const napMs = 800;
const nap = `${napMs}ms`;

/** Nap: its one leaf waits `napMs` (an `after` timer), then the run ends. */
function timerLibrary(): Record<string, string> {
  return {
    "Nap/process.json": file({ name: "Nap", version: 1, description: "Wait a moment." }),
    "Nap/process.fsm.json": file({
      key: "Nap",
      description: "Wait a moment.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait.",
          outcome: "Waited.",
          after: { [nap]: "done" },
          events: { done: "The time is up." },
        },
      ],
    }),
    "Nap/triggers/wait.ts": "export const Wait = { watch: [], observe: () => undefined };\n",
    // Doze: shows a note while it waits `napMs`.
    "Doze/process.json": file({ name: "Doze", version: 1, description: "Wait, showing a note." }),
    "Doze/process.fsm.json": file({
      key: "Doze",
      description: "Wait, showing a note.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "done", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait.",
          outcome: "Waited.",
          after: { [nap]: "done" },
          // Its handler only shows a note: no output it must change.
          outputs: { variables: [{ name: "note", required: false }] },
          events: { done: "The time is up." },
        },
      ],
    }),
    "Doze/handlers/main/wait.ts":
      'export function Wait(ctx: any) {\n  ctx.show("note", "Waiting.");\n}\n',
    "Doze/triggers/wait.ts": "export const Wait = { watch: [], observe: () => undefined };\n",
  };
}

/** Boss: spawns a Kid, which waits `napMs`, and ends once the Kid has ended. */
function bossLibrary(): Record<string, string> {
  return {
    "Boss/process.json": file({ name: "Boss", version: 1, description: "Wait for a kid." }),
    "Boss/process.fsm.json": file({
      key: "Boss",
      description: "Wait for a kid.",
      outcome: "The kid ended.",
      transitions: [
        ["", "*", "Watch"],
        ["Watch", "joined", ""],
      ],
      states: [
        {
          key: "Watch",
          description: "Spawn the kid and wait for it.",
          outcome: "The kid ended.",
          spawns: ["Kid"],
          outputs: { variables: [{ name: "joined", required: false }] },
          events: { joined: "The kid ended." },
        },
      ],
    }),
    "Boss/handlers/main/watch.ts":
      'export function Watch(ctx: any) {\n  ctx.spawn("kid", { process: "Kid" });\n}\n',
    "Boss/triggers/watch.ts": [
      `import { observe } from "@statewalker/fsm.process/triggers";`,
      `export const Watch = observe({ watch: ["job:kid"] }, (d) => {`,
      `  const job = d.get("job:kid") as any;`,
      `  return job?.status === "done" ? "joined" : undefined;`,
      `});`,
      ``,
    ].join("\n"),
    "Kid/process.json": file({ name: "Kid", version: 1, description: "Wait a moment." }),
    "Kid/process.fsm.json": file({
      key: "Kid",
      description: "Wait a moment.",
      outcome: "Waited.",
      transitions: [
        ["", "*", "Rest"],
        ["Rest", "done", ""],
      ],
      states: [
        {
          key: "Rest",
          description: "Rest.",
          outcome: "Rested.",
          after: { [nap]: "done" },
          events: { done: "The time is up." },
        },
      ],
    }),
    "Kid/triggers/rest.ts": "export const Rest = { watch: [], observe: () => undefined };\n",
  };
}

/** Mailbox: its one leaf waits for a file in its inbox (a subscription), then the run ends. */
function mailboxLibrary(): Record<string, string> {
  return {
    "Mailbox/process.json": file({ name: "Mailbox", version: 1, description: "Wait for mail." }),
    "Mailbox/process.fsm.json": file({
      key: "Mailbox",
      description: "Wait for mail.",
      outcome: "Mail arrived.",
      transitions: [
        ["", "*", "Wait"],
        ["Wait", "received", ""],
      ],
      states: [
        {
          key: "Wait",
          description: "Wait for a file.",
          outcome: "A file arrived.",
          events: { received: "A file arrived in the inbox." },
        },
      ],
    }),
    "Mailbox/triggers/wait.ts": [
      `import { watchFolder } from "@statewalker/fsm.process/triggers";`,
      `export const Wait = watchFolder("/inbox", { added: "received" });`,
      ``,
    ].join("\n"),
  };
}

const until = async (cond: () => boolean | Promise<boolean>, ms = 5_000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await cond()) return true;
    await new Promise((r) => setTimeout(r, 20));
  }
  return cond();
};

type IndexEntry = { run: string; status: string };
const listed = (status?: string) =>
  workerd.call<IndexEntry[]>("/directory/runs", status ? { status } : {});
const statusOf = async (run: string) => (await listed()).find((e) => e.run === run)?.status;

async function connect(run: string, w: Workerd = workerd): Promise<Connection> {
  return connectChannels(await webSocketTo(w, `/runs/${run}/connect`));
}

/**
 * How long an eviction of an idle object may take (ms). An object something holds (a call or a
 * stub into its loaded worker) is evicted only once that ends: the run's end, or never.
 */
const EVICTS_WITHIN = 1_000;

/**
 * Evicts a run's object while the run waits (statewalker-root#697): the eviction returns at once,
 * and the run, still running, did not end to let its object go.
 */
async function evictMidWait(run: string, w: Workerd = workerd, due?: number) {
  const began = Date.now();
  await w.evict("RUN", run);
  expect(Date.now() - began).toBeLessThan(EVICTS_WITHIN);
  const index = await w.call<IndexEntry[]>("/directory/runs", {});
  const status = index.find((e) => e.run === run)?.status;
  // A run waiting on a timer due at `due` may have ended once it is due (a slow runner), never
  // before: its own waiting condition, not its status at an instant (statewalker-fsm#432).
  if (due !== undefined && status === "completed") expect(Date.now()).toBeGreaterThanOrEqual(due);
  else expect(status).toBe("running");
}

describe("run object in workerd", () => {
  it("starts a published process in the run's own object, listed in the run directory", async () => {
    const started = await workerd.call<{ run: string }>(`/runs/${runId("s1")}/start`, {
      process: "Expense",
    });
    expect(started.run).toBe(runId("s1"));
    expect(await until(async () => (await statusOf(runId("s1"))) === "running")).toBe(true);
    expect((await listed("running")).some((e) => e.run === runId("s1"))).toBe(true);
    const status = await workerd.call<{ status: string; process: string }>(
      `/runs/${runId("s1")}/status`,
    );
    expect(status).toMatchObject({ status: "running", process: "Expense" });
  });

  it("the run directory resolves names, also one spelled like its routes", async () => {
    const { hash } = await workerd.call<{ hash: string }>("/directory/resolve/Expense");
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    await expect(workerd.call("/directory/resolve/runs")).rejects.toThrow(/404/);
    await expect(workerd.call("/runs/u1/start", { process: "Nothing" })).rejects.toThrow(/404/);
  });

  it("of two starts at once, one starts the run and the other is refused", async () => {
    const both = await Promise.allSettled([
      workerd.call(`/runs/${runId("c1")}/start`, { process: "Expense" }),
      workerd.call(`/runs/${runId("c1")}/start`, { process: "Expense" }),
    ]);
    expect(both.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const refused = both.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(String(refused.reason)).toMatch(/409/);
    const status = await workerd.call<{ status: string }>(`/runs/${runId("c1")}/status`);
    expect(status.status).toBe("running");
  });

  it("refuses a run id that is not one path segment of safe characters", async () => {
    await expect(workerd.call("/runs/a%2Fb/start", { process: "Expense" })).rejects.toThrow(/400/);
    await expect(workerd.call("/runs/.hidden/start", { process: "Expense" })).rejects.toThrow(
      /400/,
    );
  });

  it("the run directory serves its routes without a path prefix too", async () => {
    const entries = await workerd.call<unknown[]>("/bare-directory/runs", {});
    expect(Array.isArray(entries)).toBe(true);
    await workerd.call("/bare-directory/publish", { bundles: [] });
  });

  it("refuses to start a run that is already there", async () => {
    await workerd.call(`/runs/${runId("s2")}/start`, { process: "Expense" });
    await expect(
      workerd.call(`/runs/${runId("s2")}/start`, { process: "Expense" }),
    ).rejects.toThrow(/409/);
  });

  it("an A2UI client over a WebSocket answers the run's requests", async () => {
    await workerd.call(`/runs/${runId("h1")}/start`, { process: "Expense" });
    const connection = await connect(runId("h1"));
    // The engine may still change a request's surface after it appears (its status fields, its
    // filled display): a write against the version seen before is refused `stale`, and a client
    // writes again once it has the newer version (answerForm).
    await answerForm(connection, runId("h1"), "details", { title: "Taxi", amount: 12 });
    await answerForm(connection, runId("h1"), "ok", { decision: "approve" });
    expect(await until(async () => (await statusOf(runId("h1"))) === "completed")).toBe(true);
    await connection.close();
  });

  it("hands the api channel to the host's engine API, and refuses unknown channels", async () => {
    await workerd.call(`/runs/${runId("a1")}/start`, { process: "Expense" });
    const connection = await connect(runId("a1"));
    const api = await connection.open("api");
    const replies: unknown[] = [];
    api.addEventListener("message", (e) => replies.push(e.data));
    api.postMessage("ping");
    expect(await until(() => replies.length === 1)).toBe(true);
    expect(replies).toEqual([{ echo: "ping", actor: "me" }]);
    const refused = await connection.open("nope");
    expect(await until(() => refused.closeSignal?.aborted === true)).toBe(true);
    const otherRun = await connection.open("a2ui:another-run");
    expect(await until(() => otherRun.closeSignal?.aborted === true)).toBe(true);
    await connection.close();
  });

  it("keeps serving a client across hibernation: changes reach it, and its messages are served", async () => {
    await workerd.call(`/runs/${runId("z1")}/start`, { process: "Doze" });
    const connection = await connect(runId("z1"));
    const client = new ClientStub("tester");
    client.connect(await connection.open(`a2ui:${runId("z1")}`));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/note")))).toBe(true);

    // Idle (only a timer pending), the object is evicted; the socket stays open.
    await evictMidWait(runId("z1"));

    // A message wakes it: the connection is taken over (a channel opened after the wake works).
    const api = await connection.open("api");
    const replies: unknown[] = [];
    api.addEventListener("message", (e) => replies.push(e.data));
    api.postMessage("after");
    expect(await until(() => replies.length === 1)).toBe(true);
    expect(replies).toEqual([{ echo: "after", actor: "me" }]);

    // Evicted again, the alarm wakes it: the state exits, and its surface leaves the client.
    await evictMidWait(runId("z1"));
    expect(await until(async () => (await statusOf(runId("z1"))) === "completed", 10_000)).toBe(
      true,
    );
    expect(await until(() => !client.surfaceIds().some((id) => id.endsWith("/note")))).toBe(true);
    await connection.close();
  });

  it("a new object over the same state takes the run over (CellB's hibernation, statewalker-fsm#114)", async () => {
    await workerd.call(`/runs/${runId("k1")}/start`, { process: "Doze" });
    expect(await until(async () => (await statusOf(runId("k1"))) === "running")).toBe(true);
    const status = await workerd.call<{ status: string }>(`/runs/${runId("k1")}/rehydrate`);
    expect(status.status).toBe("running");
    expect(await until(async () => (await statusOf(runId("k1"))) === "completed", 10_000)).toBe(
      true,
    );
  });

  it("a job runs in a runner object: the run's object is evicted while it is pending, and the outcome is recorded once", async () => {
    await workerd.call(`/runs/${runId("j1")}/start`, { process: "Draft" });
    expect(await until(async () => workerd.slow.calls === 1)).toBe(true);
    // Nothing of the run's object waits for the job: it is evicted, and created again by the
    // next request, which finds the run still waiting for its job.
    await evictMidWait(runId("j1"));
    expect((await workerd.call<{ status: string }>(`/runs/${runId("j1")}/status`)).status).toBe(
      "running",
    );
    workerd.slow.release("the draft");
    expect(await until(async () => (await statusOf(runId("j1"))) === "completed", 10_000)).toBe(
      true,
    );
    expect(workerd.slow.calls).toBe(1);
  });

  it("a timer wakes an evicted run through the object's alarm", async () => {
    await workerd.call(`/runs/${runId("t1")}/start`, { process: "Nap" });
    await evictMidWait(runId("t1"));
    expect(await until(async () => (await statusOf(runId("t1"))) === "completed", 10_000)).toBe(
      true,
    );
  });

  it("a run waiting for a person is evicted, and goes on with the answer", async () => {
    await workerd.call(`/runs/${runId("f1")}/start`, { process: "Expense" });
    const connection = await connect(runId("f1"));
    const client = new ClientStub("tester");
    client.connect(await connection.open(`a2ui:${runId("f1")}`));
    expect(await until(() => client.surfaceIds().some((id) => id.endsWith("/details")))).toBe(true);
    await evictMidWait(runId("f1"));
    await answerForm(connection, runId("f1"), "details", { title: "Taxi", amount: 12 });
    await evictMidWait(runId("f1"));
    await answerForm(connection, runId("f1"), "ok", { decision: "approve" });
    expect(await until(async () => (await statusOf(runId("f1"))) === "completed", 10_000)).toBe(
      true,
    );
    await connection.close();
  });

  it("archives an ended run to its host's archive store, and reloads it from there", async () => {
    // statewalker/statewalker-fsm#451: the run object's history has the host's archive store (here
    // a folder of the object's own storage, the apps' local default).
    const run = runId("v1");
    await workerd.call(`/runs/${run}/start`, { process: "Note" });
    expect(await until(async () => (await statusOf(run)) === "completed", 10_000)).toBe(true);
    const archived = await workerd.call<{ bytes: number; path: string }>(`/runs/${run}/archive`);
    expect(archived.path).toBe(`/runs/${run}.bundle`);
    expect(archived.bytes).toBeGreaterThan(0);
    const entryOf = async () =>
      (
        await workerd.call<Array<IndexEntry & { archived?: { path: string } }>>(
          "/directory/runs",
          {},
        )
      ).find((e) => e.run === run);
    expect((await entryOf())?.archived?.path).toBe(archived.path);
    // Its folder left the object: nothing to read until it is reloaded.
    await expect(workerd.call(`/runs/${run}/status`)).rejects.toThrow(/404/);
    await workerd.call(`/runs/${run}/reload`);
    expect((await entryOf())?.archived).toBeUndefined();
    const status = await workerd.call<{ status: string }>(`/runs/${run}/status`);
    expect(status.status).toBe("completed");
    const connection = await connect(run);
    const files = fileTransfersClient(await connection.open(`a2ui:${run}`));
    try {
      const opened = await files.openFile("run:root/data/note.txt");
      let text = "";
      for await (const part of opened.content) text += new TextDecoder().decode(part);
      expect(text).toBe("noted");
    } finally {
      await connection.close();
    }
  });

  it("an ended run's files download over its views channel once its object let it go", async () => {
    // statewalker/statewalker-fsm#389: the object refused `a2ui:<run>` without a live run.
    const run = runId("e1");
    await workerd.call(`/runs/${run}/start`, { process: "Note" });
    expect(await until(async () => (await statusOf(run)) === "completed", 10_000)).toBe(true);
    await workerd.evict("RUN", run);
    const connection = await connect(run);
    const files = fileTransfersClient(await connection.open(`a2ui:${run}`));
    try {
      const opened = await files.openFile("run:root/data/note.txt");
      let text = "";
      for await (const part of opened.content) text += new TextDecoder().decode(part);
      expect(text).toBe("noted");
      const archive = await files.openArchive("run:root", { format: "zip" });
      expect(archive.archive.name).toBe(`${run}-root.zip`);
      for await (const _ of archive.content);
      // Read only: there is no request to answer.
      const late = files.uploadFile(
        { surface: `${run}/root/x`, field: "/draft/x", name: "x", type: "text/plain", size: 1 },
        (async function* () {
          yield new Uint8Array([1]);
        })(),
      );
      const code = await late.then(
        () => "accepted",
        (error: { code?: string }) => error.code,
      );
      expect(["gone", "not-writable"]).toContain(code);
    } finally {
      files.close();
      await connection.close();
    }
  });

  it("a run waiting for a child is evicted, and ends once the child has", async () => {
    await workerd.call(`/runs/${runId("b1")}/start`, { process: "Boss" });
    expect(await until(async () => (await statusOf(runId("b1"))) === "running")).toBe(true);
    await evictMidWait(runId("b1"));
    expect(await until(async () => (await statusOf(runId("b1"))) === "completed", 10_000)).toBe(
      true,
    );
  });
});

describe("run object across a workerd restart", () => {
  it("a file written into a run's storage while workerd was down fires its trigger once the run is loaded again", async () => {
    const persist = await mkdtemp(join(tmpdir(), "fsm-process-workerd-"));
    const built = await buildLibrary(mailboxLibrary(), { bundler: nodeBundler() });
    expect(built.issues).toEqual([]);
    const first = await startWorkerd({ persist });
    let second: Workerd | undefined;
    try {
      await first.call("/directory/publish", { bundles: built.bundles });
      await first.call("/runs/m1/start", { process: "Mailbox" });
      const status = () => first.call<{ status: string }>("/runs/m1/status");
      expect((await status()).status).toBe("running");
      await first.dispose();
      // workerd is down; on its restart, the run's storage holds a new file before the run loads.
      second = await startWorkerd({
        persist,
        inject: { run: "m1", path: "inbox/a.txt", content: "mail" },
      });
      const restarted = second;
      const ended = () =>
        until(
          async () =>
            (await restarted.call<{ status: string }>("/runs/m1/status")).status === "completed",
          10_000,
        );
      expect(await ended()).toBe(true);
    } finally {
      await second?.dispose();
      await rm(persist, { recursive: true, force: true });
    }
  });

  it("runs waiting on a form, a job, a timer and a child survive a real restart and complete", async () => {
    const persist = await mkdtemp(join(tmpdir(), "fsm-process-workerd-"));
    const built = await buildLibrary(
      {
        ...expenseLibrary(),
        ...timerLibrary(),
        ...draftLibrary(),
        ...bossLibrary(),
        ...noteLibrary(),
      },
      { bundler: nodeBundler() },
    );
    expect(built.issues).toEqual([]);
    const first = await startWorkerd({ persist });
    let second: Workerd | undefined;
    try {
      await first.call("/directory/publish", { bundles: built.bundles });
      for (const [run, process] of [
        ["rf", "Expense"],
        ["rj", "Draft"],
      ]) {
        await first.call(`/runs/${run}/start`, { process });
      }
      expect(await until(async () => first.slow.calls === 1)).toBe(true);
      // Each object lets go at once: nothing holds it while its run waits.
      for (const run of ["rf", "rj"]) await evictMidWait(run, first);
      // The timer runs last and evicted at once, so their timers usually still wait across the
      // restart; one due before the eviction may have ended (#432).
      const due = Date.now() + napMs;
      for (const [run, process] of [
        ["rt", "Nap"],
        ["rc", "Boss"],
      ]) {
        await first.call(`/runs/${run}/start`, { process });
      }
      for (const run of ["rt", "rc"]) await evictMidWait(run, first, due);
      await first.dispose();

      second = await startWorkerd({ persist });
      const w = second;
      const status = async (run: string) =>
        (await w.call<{ status: string }>(`/runs/${run}/status`)).status;
      const completed = (run: string) =>
        until(async () => (await status(run)) === "completed", 15_000);
      // The timer and the child's timer fire from the objects' alarms after the restart.
      expect(await completed("rt")).toBe(true);
      expect(await completed("rc")).toBe(true);
      // The form is answered after the restart.
      const connection = await connect("rf", w);
      await answerForm(connection, "rf", "details", { title: "Taxi", amount: 12 });
      await answerForm(connection, "rf", "ok", { decision: "approve" });
      expect(await completed("rf")).toBe(true);
      await connection.close();
      // The job's runner runs it again after the restart; its outcome ends the run.
      expect(await until(async () => w.slow.calls === 1, 10_000)).toBe(true);
      w.slow.release("the draft");
      expect(await completed("rj")).toBe(true);
    } finally {
      await second?.dispose();
      await rm(persist, { recursive: true, force: true });
    }
  });

  it("a run a debugger left paused stays paused when its object loads it again (statewalker/statewalker-fsm#146)", async () => {
    const persist = await mkdtemp(join(tmpdir(), "fsm-process-workerd-"));
    const built = await buildLibrary(timerLibrary(), { bundler: nodeBundler() });
    expect(built.issues).toEqual([]);
    const first = await startWorkerd({ persist });
    let second: Workerd | undefined;
    try {
      await first.call("/directory/publish", { bundles: built.bundles });
      await first.call("/runs/rp/start", { process: "Nap" });
      await first.dispose();
      second = await startWorkerd({ persist, pause: "rp" });
      const w = second;
      expect((await w.call<{ status: string }>("/runs/rp/status")).status).toBe("running");
      // Its timer is due, but the run is held: it does not move.
      await new Promise((r) => setTimeout(r, napMs * 1.5));
      expect((await w.call<{ status: string }>("/runs/rp/status")).status).toBe("running");
    } finally {
      await second?.dispose();
      await rm(persist, { recursive: true, force: true });
    }
  });
});

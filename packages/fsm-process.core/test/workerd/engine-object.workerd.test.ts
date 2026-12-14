// The engine object end to end in workerd (statewalker/statewalker-root#768): one Durable Object
// hosting a whole engine (every run of a tenant) on its SQLite store, processes through the Worker
// Loader, timers on its alarm, and the explorer, the debugger, each run's views and the engine
// API over hibernating WebSockets: what the apps connect to on workerd.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, connectEngineApi, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let bundles: ProcessBundle[];
let workerd: Workerd;
beforeAll(async () => {
  const built = await buildLibrary(expenseLibrary(), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  bundles = built.bundles;
  workerd = await startWorkerd({ library: bundles });
});
afterAll(() => workerd?.dispose());

const until = async (ready: () => boolean | Promise<boolean>, ms = 5_000) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};

/** A connection to tenant `tenant`'s engine object. */
async function connect(tenant: string, w: Workerd = workerd): Promise<Connection> {
  return connectChannels(await webSocketTo(w, `/engine/${tenant}/connect`));
}

async function answerForm(connection: Connection, run: string, id: string, value: unknown) {
  const client = new ClientStub("tester");
  client.connect(await connection.open(`a2ui:${run}`));
  expect(await until(() => client.surfaceIds().some((s) => s.endsWith(`/${id}`)), 10_000)).toBe(
    true,
  );
  const surface = client.surfaceIds().find((s) => s.endsWith(`/${id}`)) as string;
  let outcome = await client.write(surface, "/answer", { action: "accept", value });
  for (let i = 0; i < 5 && !outcome.accepted && outcome.refusal === "stale"; i++) {
    const seen = client.version(surface);
    await until(() => client.version(surface) !== seen);
    outcome = await client.write(surface, "/answer", { action: "accept", value });
  }
  expect(JSON.stringify(outcome)).toContain('"accepted":true');
  client.close();
}

const runsOf = (client: ClientStub) =>
  ((client.model("runs") as { runs?: Array<{ run: string; status: string }> }).runs ?? []).map(
    (r) => `${r.run}:${r.status}`,
  );

describe("engine object in workerd", { timeout: 60_000 }, () => {
  it("serves the explorer with the library it published at start", async () => {
    const connection = await connect("t1");
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    const names = () =>
      ((explorer.model("library") as { processes?: Array<{ name: string }> }).processes ?? []).map(
        (p) => p.name,
      );
    expect(await until(() => names().length > 0)).toBe(true);
    expect(names()).toEqual(["Expense"]);
    await connection.close();
  });

  it("starts runs over the engine API, answers their requests, and lists them in the explorer", async () => {
    const connection = await connect("t2");
    const api = connectEngineApi(await connection.open("api"));
    await api.start({ process: "Expense", runId: "r1" });
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    expect(await until(() => runsOf(explorer).includes("r1:running"))).toBe(true);
    await answerForm(connection, "r1", "details", { title: "Taxi", amount: 12 });
    await answerForm(connection, "r1", "ok", { decision: "approve" });
    expect(await until(() => runsOf(explorer).includes("r1:completed"), 10_000)).toBe(true);
    await connection.close();
  });

  it("serves a debugger of a run, and refuses channels it does not serve", async () => {
    const connection = await connect("t3");
    const api = connectEngineApi(await connection.open("api"));
    await api.start({ process: "Expense", runId: "d1" });
    const debuggerClient = new ClientStub("debugger");
    debuggerClient.connect(await connection.open("debugger:run:d1"));
    const context = () =>
      (debuggerClient.model("toolbar") as { context?: { run?: string; live?: boolean } }).context;
    expect(await until(() => context()?.run === "d1")).toBe(true);
    const paused = await debuggerClient.run("toolbar", { name: "pause", context: {} as never });
    expect(paused.accepted, JSON.stringify(paused)).toBe(true);
    expect(await until(async () => (await api.control("d1")).status === "paused")).toBe(true);
    const definition = new ClientStub("definition");
    definition.connect(await connection.open("debugger:process:Expense"));
    expect(
      await until(
        () =>
          (definition.model("toolbar") as { context?: { mode?: string } }).context?.mode ===
          "definition",
      ),
    ).toBe(true);
    const refused = await connection.open("nope");
    expect(await until(() => refused.closeSignal?.aborted === true)).toBe(true);
    await connection.close();
  });

  it("keeps serving the explorer and a run's views across an eviction of the object", async () => {
    const connection = await connect("t4");
    const api = connectEngineApi(await connection.open("api"));
    await api.start({ process: "Expense", runId: "e1" });
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    expect(await until(() => runsOf(explorer).includes("e1:running"))).toBe(true);
    await workerd.evict("ENGINE", "t4");
    await answerForm(connection, "e1", "details", { title: "Taxi", amount: 12 });
    await answerForm(connection, "e1", "ok", { decision: "approve" });
    expect(await until(() => runsOf(explorer).includes("e1:completed"), 10_000)).toBe(true);
    await connection.close();
  });

  it("resumes the runs left running when workerd restarts on the same storage", async () => {
    const persist = await mkdtemp(join(tmpdir(), "fsm-engine-object-"));
    try {
      const first = await startWorkerd({ persist, library: bundles });
      const before = await connect("t5", first);
      await connectEngineApi(await before.open("api")).start({ process: "Expense", runId: "p1" });
      await answerForm(before, "p1", "details", { title: "Taxi", amount: 12 });
      await before.close();
      await first.dispose();
      const second = await startWorkerd({ persist, library: bundles });
      try {
        const after = await connect("t5", second);
        const api = connectEngineApi(await after.open("api"));
        expect((await api.run("p1")).live).toBe(true);
        await answerForm(after, "p1", "ok", { decision: "approve" });
        expect(await until(async () => (await api.run("p1")).status === "completed")).toBe(true);
        await after.close();
      } finally {
        await second.dispose();
      }
    } finally {
      await rm(persist, { recursive: true, force: true });
    }
  });
});

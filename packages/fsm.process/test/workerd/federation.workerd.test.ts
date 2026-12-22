// The run directory and the run objects end to end in workerd (statewalker/statewalker-root#770):
// the directory serves the explorer and the engine API spanning the run objects over a hibernating
// WebSocket; each run is started in, and answered by, its own object; the run objects tell the
// directory of their changes, and the explorer re-reads without an engine bus.

import { ClientStub } from "@statewalker/webrun-views";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import { buildLibrary, connectEngineApi, type ProcessBundle } from "../../src/index.ts";
import { type Connection, connectChannels, nodeBundler } from "../../src/node/index.ts";
import { answerForm } from "./answer-form.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Nap: its one leaf waits 300 ms (an `after` timer), then the run ends by itself. */
const napLibrary = (): Record<string, string> => ({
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
        after: { "300ms": "done" },
        events: { done: "The time is up." },
      },
    ],
  }),
  "Nap/triggers/wait.ts": "export const Wait = { watch: [], observe: () => undefined };\n",
});

let workerd: Workerd;
let library: ProcessBundle[];
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(
    { ...expenseLibrary(), ...napLibrary() },
    { bundler: nodeBundler() },
  );
  expect(built.issues).toEqual([]);
  library = built.bundles;
  await workerd.call("/directory/publish", { bundles: library });
});
afterAll(() => workerd?.dispose());

/** A run id of the test, its own on each attempt (the time budget retries a test). */
const runId = (name: string) => (testAttempt() === 0 ? name : `${name}-${testAttempt()}`);

const until = async (ready: () => boolean | Promise<boolean>, ms = 5_000) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};

const connect = async (w: Workerd = workerd): Promise<Connection> =>
  connectChannels(await webSocketTo(w, "/federation/connect"));

const runsOf = (client: ClientStub) =>
  ((client.model("runs") as { runs?: Array<{ run: string; status: string }> }).runs ?? []).map(
    (r) => `${r.run}:${r.status}`,
  );

describe("run directory and run objects in workerd", { timeout: 60_000 }, () => {
  it("archives an ended run through the engine API and reloads it, its object evicted between", async () => {
    // statewalker/statewalker-fsm#451: the run object's archive store (a folder of its own storage),
    // reached through the directory's engine API.
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("ar1");
    await api.start({ process: "Nap", runId: run });
    expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
    const before = (await api.history(run)).entries.map((e) => e.stamp);
    expect(before.length).toBeGreaterThan(0);
    const archived = await api.archive(run);
    expect(archived.archived).toMatchObject({ path: `/runs/${run}.bundle` });
    expect((await api.runs()).find((r) => r.run === run)?.archived).toBeDefined();
    // Archived again: refused, with the archive's error.
    await expect(api.archive(run)).rejects.toMatchObject({ name: "ArchiveRefusedError" });
    // The object goes while its run is archived; created again, it finds no run of its own.
    await workerd.evict("RUN", run);
    const reloaded = await api.reload(run);
    expect(reloaded.archived).toBeUndefined();
    expect(reloaded.status).toBe("completed");
    expect((await api.history(run)).entries.map((e) => e.stamp)).toEqual(before);
    // Reloaded again: refused, a refusal over the wire (409), not the object failing (500).
    await expect(api.reload(run)).rejects.toMatchObject({ name: "ReloadRefusedError" });
    const call = await workerd.mf.dispatchFetch(`http://workerd/runs/${run}/api`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ method: "reload", args: [run] }),
    });
    expect(call.status).toBe(409);
    await call.text();
    const status = await workerd.call<{ status: string }>(`/runs/${run}/status`);
    expect(status.status).toBe("completed");
    await connection.close();
  });

  it("archives an alternative, and restarts from an archived original (statewalker-fsm#458)", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("pa1");
    await api.start({ process: "Nap", runId: run });
    expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
    const into = (await api.history(run)).entries.find((e) => e.type === "step")?.stamp as string;
    // A shallow copy: the original waits for it until its copy completes (statewalker-fsm#492).
    const alt = runId("pa1-alt");
    await api.restartFrom(run, { at: into, runId: alt });
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    const altBefore = (await api.history(alt)).entries.map((e) => e.stamp);
    // Its copy of the original completes in the background first (statewalker-fsm#492): until
    // then its archive is refused.
    const copyComplete = async () => {
      const response = await workerd.mf.dispatchFetch(
        `http://workerd/runs/${alt}/copy-incomplete?run=${run}`,
      );
      return !((await response.json()) as { incomplete: boolean }).incomplete;
    };
    expect(await until(copyComplete)).toBe(true);
    // The alternative archives as a repository of its own; its object keeps no copy of its
    // original then. Reloaded, its history reads as before.
    const archived = await api.archive(alt);
    expect(archived.archived).toMatchObject({ path: `/runs/${alt}.bundle` });
    const held = await workerd.call<{ runs: string[] }>(`/runs/${alt}/run-folders`);
    expect(held.runs).toEqual([]);
    await workerd.evict("RUN", alt);
    const reloaded = await api.reload(alt);
    expect(reloaded).toMatchObject({ status: "completed", alternativeOf: { run } });
    expect(reloaded.archived).toBeUndefined();
    expect((await api.history(alt)).entries.map((e) => e.stamp)).toEqual(altBefore);
    // Restart from here of the archived original: its object serves the archived bundle, and the
    // original stays archived.
    await api.archive(run);
    const again = runId("pa1-again");
    await api.restartFrom(run, { at: into, runId: again });
    expect(await until(async () => (await api.run(again)).status === "completed")).toBe(true);
    expect((await api.run(run)).archived).toBeDefined();
    await connection.close();
  });

  it("refuses the archive of an original while an alternative is incomplete (statewalker-fsm#493)", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("pd1");
    await api.start({ process: "Nap", runId: run });
    expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
    // An alternative restarted from it, whose object begins reading the original's history (its
    // dependents client), and one that begun but never started (its object holds nothing).
    const into = (await api.history(run)).entries.find((e) => e.type === "step")?.stamp as string;
    const alt = runId("pd1-alt");
    // Its alarms held: its copy does not complete in the background meanwhile (#492).
    const hold = async (on: 0 | 1) =>
      (
        await workerd.mf.dispatchFetch(
          `http://workerd/runs/${alt}/${on ? "hold-alarms" : "release-alarms"}`,
        )
      ).text();
    await hold(1);
    await api.restartFrom(run, { at: into, runId: alt });
    const dependents = (op: string, alternative: string) =>
      workerd.call<{ state?: string }>("/dependents", { op, original: run, alternative });
    expect(await dependents("begin", alt)).toEqual({ state: "begun" });
    expect(await dependents("begin", runId("pd1-ghost"))).toEqual({ state: "begun" });
    // The original's archive is refused across the objects, naming the alternative still reading
    // it (the API's channel carries an error's name and message); nothing moved. The original
    // asked each alternative's object: the one that never started lost its entry
    // (statewalker-fsm#499).
    const refused = await api.archive(run).catch((e: Error) => e);
    expect(refused).toMatchObject({ name: "IncompleteAlternativesError" });
    expect((refused as Error).message).toContain(alt);
    expect((refused as Error).message).not.toContain(runId("pd1-ghost"));
    expect((await api.run(run)).archived).toBeUndefined();
    // The record outlives the object: evicted, it still refuses.
    await workerd.evict("RUN", run);
    await expect(api.archive(run)).rejects.toMatchObject({ name: "IncompleteAlternativesError" });
    // A restart that failed clears its entry; the completed alternative clears its own.
    await expect(dependents("failed restart", runId("pd1-alt2"))).rejects.toThrow(
      /the copy failed/,
    );
    await dependents("complete", alt);
    await hold(0);
    expect((await api.archive(run)).archived).toBeDefined();
    // Begun from the archived original: nothing recorded, the restart takes its bundle copy.
    expect(await dependents("begin", runId("pd1-alt3"))).toEqual({ state: "archived" });
    // The same from an object that kept no claim of its run (from before the claim): evicted, it
    // finds no run in its storage, and still answers for its archived run.
    await workerd.call(`/runs/${run}/forget-claim`);
    await workerd.evict("RUN", run);
    expect(await dependents("begin", runId("pd1-alt4"))).toEqual({ state: "archived" });
    await connection.close();
  });

  it("starts a run in its own object and answers its calls there", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("f1");
    const started = await api.start({ process: "Expense", runId: run });
    expect(started).toMatchObject({ run, process: "Expense", status: "running", live: true });
    // The run's object answers about its run; the directory lists it.
    expect((await api.run(run)).live).toBe(true);
    const [root] = await api.instances(run);
    expect(root.instance).toBe("root");
    expect((await api.stateData(run)).length).toBeGreaterThan(0);
    expect((await api.runs()).some((r) => r.run === run && r.live)).toBe(true);
    // Its own run object holds it, under its id.
    const status = await workerd.call<{ status: string }>(`/runs/${run}/status`);
    expect(status.status).toBe("running");
    // A Debug session lives in the run's object: its id names the run.
    const session = await api.attach(run);
    expect(session.id.startsWith(`${run}:`)).toBe(true);
    expect((await api.session(session.id)).run).toBe(run);
    await api.detach(session.id);
    await api.cancel(run);
    expect((await api.run(run)).status).toBe("cancelled");
    await connection.close();
  });

  it("refuses a second start of a run, and a start of what is not published", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("f2");
    await api.start({ process: "Expense", runId: run });
    await expect(api.start({ process: "Expense", runId: run })).rejects.toMatchObject({
      name: "RunIdError",
    });
    await expect(api.start({ process: "Nope", runId: runId("f2b") })).rejects.toThrow(
      /no published process/,
    );
    await api.cancel(run);
    await connection.close();
  });

  it("starts a run paused in its object, through its path or the engine API", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const byPath = runId("p1");
    await workerd.call(`/runs/${byPath}/start`, { process: "Nap", paused: true });
    const byApi = runId("p2");
    expect(await api.start({ process: "Nap", runId: byApi, paused: true })).toMatchObject({
      run: byApi,
      live: true,
    });
    for (const run of [byPath, byApi]) {
      // Its first proposal waits for a debugger: past the Nap's timer, it still runs.
      expect((await api.control(run)).status).toBe("paused");
      await new Promise((r) => setTimeout(r, 400));
      expect((await api.run(run)).status).toBe("running");
      await api.continue(run);
      expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
    }
    await expect(
      workerd.call(`/runs/${runId("p3")}/start`, { process: "Nap", paused: "yes" }),
    ).rejects.toThrow(/400/);
    // Paused needs run.control too: refused for an actor who may only start, and no run is left.
    const startAs = (actor: string, run: string, body: unknown) =>
      workerd.mf.dispatchFetch(`http://workerd/runs/${run}/start`, {
        method: "POST",
        headers: { "x-actor": actor, "content-type": "application/json" },
        body: JSON.stringify(body),
      });
    const refused = await startAs("starter", runId("p4"), { process: "Nap", paused: true });
    expect(refused.status).toBe(403);
    await refused.text();
    const allowed = await startAs("starter", runId("p4"), { process: "Nap" });
    expect(allowed.status).toBe(200);
    await allowed.text();
    await connection.close();
  });

  it("a run object's calls are about its own run only: no start or restart of another", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("o1");
    await api.start({ process: "Nap", runId: run });
    expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
    const call = (path: string, method: string, args: unknown[]) =>
      workerd.mf.dispatchFetch(`http://workerd/runs/${path}/api`, {
        method: "POST",
        body: JSON.stringify({ method, args }),
      });
    // Restart from here into the original's object: refused, its object still holds one run.
    const stamp = (await api.history(run)).entries[1].stamp;
    const restart = await call(run, "restartFrom", [run, { at: stamp, runId: runId("o1-alt") }]);
    expect(restart.status).toBe(409);
    expect(await restart.text()).toContain("RunIdError");
    // A start naming another run than the object's.
    const other = await call(runId("o2"), "start", [{ process: "Nap", runId: runId("o3") }]);
    expect(other.status).toBe(409);
    await other.text();
    // Nor over the object's own WebSocket, through the host's `api` hook.
    const socket = connectChannels(await webSocketTo(workerd, `/runs/${runId("o4")}/connect`));
    const hook = await socket.open("api");
    const replies: unknown[] = [];
    hook.addEventListener("message", (e) => replies.push(e.data));
    hook.postMessage({ start: { process: "Nap", runId: runId("o5") } });
    expect(await until(() => replies.length === 1)).toBe(true);
    expect(replies).toEqual([{ refused: "RunIdError" }]);
    await socket.close();
    await workerd.evict("RUN", run);
    expect((await workerd.call<{ status: string }>(`/runs/${run}/status`)).status).toBe(
      "completed",
    );
    await connection.close();
  });

  it("restarts a run from a step into an object of its own; the original is unchanged", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const original = runId("r1");
    await api.start({ process: "Expense", runId: original });
    // The original's object, over its own connection: its views are its own.
    const own = connectChannels(await webSocketTo(workerd, `/runs/${original}/connect`));
    await answerForm(own, original, "details", { title: "Taxi", amount: 12 });
    expect(
      await until(async () => (await api.instances(original))[0].machine.path.includes("Review")),
    ).toBe(true);
    const entries = (await api.history(original)).entries;
    const before = entries.length;
    // The step into Review: the alternative waits there for the review, as the original does.
    const into = entries.filter((e) => e.type === "step").at(-1)?.stamp as string;
    const alt = runId("r1-alt");
    const restarted = await api.restartFrom(original, { at: into, runId: alt });
    expect(restarted).toMatchObject({ run: alt, alternativeOf: { run: original }, live: true });
    // Its own object holds it; the original's object, its own run, unchanged.
    expect((await workerd.call<{ status: string }>(`/runs/${alt}/status`)).status).toBe("running");
    expect((await api.history(original)).entries.length).toBe(before);
    // The alternative goes on alone, across an eviction of its object (which keeps the copy of
    // its original beside it).
    await workerd.evict("RUN", alt);
    const altViews = connectChannels(await webSocketTo(workerd, `/runs/${alt}/connect`));
    await answerForm(altViews, alt, "ok", { decision: "approve" });
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    expect((await api.run(original)).status).toBe("running");
    // Restarted paused: it waits for a debugger.
    const paused = runId("r1-paused");
    await api.restartFrom(original, { at: into, runId: paused, paused: true });
    expect((await api.control(paused)).status).toBe("paused");
    // A taken id is refused.
    await expect(api.restartFrom(original, { at: into, runId: alt })).rejects.toMatchObject({
      name: "RunIdError",
    });
    await Promise.all([api.cancel(original), api.cancel(paused)]);
    await Promise.all([own.close(), altViews.close(), connection.close()]);
  });

  it("serves a run's debugger in its object, a definition's in the directory", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("d1");
    await api.start({ process: "Expense", runId: run });
    const own = connectChannels(await webSocketTo(workerd, `/runs/${run}/connect`));
    const runDebugger = new ClientStub("debugger");
    runDebugger.connect(await own.open(`debugger:run:${run}`));
    const context = (client: ClientStub) =>
      (client.model("toolbar") as { context?: { run?: string; mode?: string } }).context;
    expect(await until(() => context(runDebugger)?.run === run)).toBe(true);
    const definition = new ClientStub("definition");
    definition.connect(await connection.open("debugger:process:Expense"));
    expect(await until(() => context(definition)?.mode === "definition")).toBe(true);
    // Each refuses what the other serves, and a run's object serves no other run.
    const refused = [
      await connection.open(`debugger:run:${run}`),
      await own.open("debugger:process:Expense"),
      await own.open(`debugger:run:${runId("other")}`),
      await own.open("explorer"),
    ];
    expect(await until(() => refused.every((c) => c.closeSignal?.aborted === true))).toBe(true);
    await api.cancel(run);
    await Promise.all([own.close(), connection.close()]);
  });

  it("a restart that is refused leaves its target object as it was", async () => {
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const original = runId("x1");
    const other = runId("x2");
    await api.start({ process: "Nap", runId: original });
    await api.start({ process: "Expense", runId: other });
    expect(await until(async () => (await api.run(original)).status === "completed")).toBe(true);
    const at = (await api.history(original)).entries.filter((e) => e.type === "step")[0].stamp;
    const post = (path: string, headers: Record<string, string>, body?: Uint8Array) =>
      workerd.mf.dispatchFetch(`http://workerd/runs/${path}`, { method: "POST", headers, body });
    const restartInto = async (alt: string, actor: string, header: unknown) => {
      const response = await post(`${alt}/restart`, {
        "x-actor": actor,
        "x-restart": JSON.stringify(header),
      });
      await response.text();
      return response.status;
    };
    // Into an object that holds a run: refused before anything is written, the run keeps loading.
    expect(await restartInto(other, "me", { run: original, at })).toBe(409);
    // Paused by an actor who may restore but not control; an `at` that is no stamp; an original's
    // id that leaves its folder: refused, and the object holds no run after it loads again.
    const fresh = runId("x3");
    expect(await restartInto(fresh, "restorer", { run: original, at, paused: true })).toBe(403);
    expect(await restartInto(fresh, "me", { run: original, at: "soon" })).toBe(400);
    expect(await restartInto(fresh, "me", { run: "../x", at })).toBe(400);
    // A stamp before the original's first step: refused once the copy is written, which goes.
    expect(
      await restartInto(fresh, "me", { run: original, at: "20000101T000000000Z-000000" }),
    ).toBe(400);
    for (const run of [other, fresh]) await workerd.evict("RUN", run);
    expect((await api.run(other)).status).toBe("running");
    const status = await workerd.mf.dispatchFetch(`http://workerd/runs/${fresh}/status`);
    expect(status.status).toBe(404);
    await status.text();
    // The same restart allowed then makes the alternative there.
    expect(await restartInto(fresh, "restorer", { run: original, at })).toBe(200);
    expect((await api.run(fresh)).alternativeOf?.run).toBe(original);
    await api.cancel(other);
    await connection.close();
  });

  it("an alternative's object takes its original's history from the original's object only", async () => {
    // statewalker/statewalker-fsm#387: a caller of `…/<alt>/restart` once sent the run copy, and
    // it became the alternative's base whatever it held.
    const connection = await connect();
    const api = connectEngineApi(await connection.open("api"));
    const original = runId("h1");
    const forger = runId("h2");
    await api.start({ process: "Nap", runId: original });
    await api.start({ process: "Expense", runId: forger });
    expect(await until(async () => (await api.run(original)).status === "completed")).toBe(true);
    const steps = (await api.history(original)).entries.filter((e) => e.type === "step");
    const at = steps[0].stamp;
    const post = (path: string, headers: Record<string, string>, body?: Uint8Array) =>
      workerd.mf.dispatchFetch(`http://workerd/runs/${path}`, { method: "POST", headers, body });
    // A copy of another run (an Expense), sent as if it were the original's: refused.
    const forged = new Uint8Array(await (await post(`${forger}/bundle`, {})).arrayBuffer());
    const header = { "x-restart": JSON.stringify({ run: original, at }) };
    const alt = runId("h1-alt");
    const refused = await post(`${alt}/restart`, header, forged);
    expect(refused.status).toBe(400);
    expect(await refused.text()).toContain("fetches");
    // Without a body, the alternative's object fetches the original's copy itself: the
    // alternative replays the original's steps, a Nap's.
    const made = await post(`${alt}/restart`, header);
    expect(made.status).toBe(200);
    await made.text();
    const info = await api.run(alt);
    expect(info.alternativeOf?.run).toBe(original);
    expect(info.process).toBe("Nap");
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    await api.cancel(forger);
    await connection.close();
  });

  it("refreshes the explorer when a run object tells the directory its run changed", async () => {
    const connection = await connect();
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    const names = () =>
      ((explorer.model("library") as { processes?: Array<{ name: string }> }).processes ?? []).map(
        (p) => p.name,
      );
    expect(await until(() => names().length === 2)).toBe(true);
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("f3");
    await api.start({ process: "Nap", runId: run });
    expect(await until(() => runsOf(explorer).includes(`${run}:running`))).toBe(true);
    // The run ends by its timer, in its own object: only its notification reaches the explorer.
    expect(await until(() => runsOf(explorer).includes(`${run}:completed`), 10_000)).toBe(true);
    await connection.close();
  });
});

// Its own workerd: Miniflare keeps an object that called another in memory while the callee lives,
// so the directory is evicted at once only once every run object it called is gone.
describe("run directory and run objects in workerd, evicted", { timeout: 60_000 }, () => {
  let own: Workerd;
  beforeAll(async () => {
    own = await startWorkerd();
    await own.call("/directory/publish", { bundles: library });
  });
  afterAll(() => own?.dispose());

  it("keeps serving the explorer across evictions of the directory and the run's object", async () => {
    const connection = await connect(own);
    const explorer = new ClientStub("explorer");
    explorer.connect(await connection.open("explorer"));
    const api = connectEngineApi(await connection.open("api"));
    const run = runId("f4");
    await api.start({ process: "Nap", runId: run });
    expect(await until(() => runsOf(explorer).includes(`${run}:running`))).toBe(true);
    // The run's alarm creates its object again; its notification, the directory.
    await own.evict("RUN", run);
    await own.evict("DIRECTORY", "directory");
    expect(await until(() => runsOf(explorer).includes(`${run}:completed`), 5_000)).toBe(true);
    await connection.close();
  });
});

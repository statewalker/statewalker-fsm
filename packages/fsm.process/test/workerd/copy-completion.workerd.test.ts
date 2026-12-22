// An alternative completes its shallow copy in the background, in paced alarm slices
// (statewalker-fsm#492): each alarm fetches at most a slice from the original, one request
// between objects; once nothing is absent the copy drops its promisor remote and shallow state,
// and only then can the alternative be archived. An unreachable original leaves it incomplete,
// tried again later. Slices here are small (`copySlice`), and the runs commit at each step.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { type ActorApi, buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { growLibrary } from "./grow-library.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

const MiB = 1024 * 1024;
const SLICE = { bytes: 1.5 * MiB, commits: 1, retryMs: 300 };

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd({ copySlice: SLICE, logTimeout: 0 });
  const built = await buildLibrary(growLibrary(1, 2), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles });
});
afterAll(() => workerd?.dispose());

const runId = (name: string) => (testAttempt() === 0 ? name : `${name}-${testAttempt()}`);

const until = async (ready: () => boolean | Promise<boolean>, ms = 10_000) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};

const get = async <T>(path: string): Promise<T> => {
  const response = await workerd.mf.dispatchFetch(`http://workerd/runs/${path}`);
  return (await response.json()) as T;
};
const incomplete = async (alt: string, run: string) =>
  (await get<{ incomplete: boolean }>(`${alt}/copy-incomplete?run=${run}`)).incomplete;
const received = async (alt: string) =>
  (await get<{ received: Array<{ request: string; bytes: number }> }>(`${alt}/object-received`))
    .received;

/**
 * A `Grow<rounds>` run (2 by default), ended, restarted from its first step into `alt`'s object; with `held`, the
 * object's alarms are held until the caller releases them (`/release-alarms`).
 */
async function restarted(api: ActorApi, name: string, held = false, rounds = 2) {
  const run = runId(name);
  await api.start({ process: `Grow${rounds}`, runId: run });
  expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
  const at = (await api.history(run)).entries.find((e) => e.type === "step")?.stamp as string;
  const alt = runId(`${name}-alt`);
  if (held) await get(`${alt}/hold-alarms`);
  await api.restartFrom(run, { at, runId: alt });
  return { run, alt };
}

async function connected() {
  const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
  return { api: connectEngineApi(await connection.open("api")), close: () => connection.close() };
}

describe("an alternative's shallow copy, completed in the background", { timeout: 60_000 }, () => {
  it("tells its original it is complete, again until the original hears it", async () => {
    const { api, close } = await connected();
    // A short run: the copy completes in a few slices.
    const { run, alt } = await restarted(api, "c3", true, 1);
    // Every slice reaches the original but the last call, which tells it the copy is complete.
    await get(`${alt}/unreachable?run=${run}&only=dependents&on=1`);
    await get(`${alt}/release-alarms`);
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    // The notice was tried, and did not reach the original (the worker records it, then fails it).
    const tried = async () =>
      (await get<{ requests: string[] }>(`${alt}/object-requests`)).requests.some((r) =>
        r.includes("/dependents/"),
      );
    expect(await until(tried)).toBe(true);
    // Not heard: the copy stays a copy, and the original still waits for it.
    expect(await incomplete(alt, run)).toBe(true);
    await expect(api.archive(run)).rejects.toMatchObject({ name: "IncompleteAlternativesError" });
    // Heard at a later alarm: the copy completes, and the original archives.
    await get(`${alt}/unreachable?run=${run}&only=dependents&on=0`);
    expect(await until(async () => !(await incomplete(alt, run)))).toBe(true);
    expect((await api.archive(run)).archived).toBeDefined();
    await close();
  });

  it("becomes complete over several alarms, each slice within its bound; then archives", async () => {
    const { api, close } = await connected();
    const { run, alt } = await restarted(api, "c1");
    expect(await until(async () => !(await incomplete(alt, run)))).toBe(true);
    // The answers of the original, alarm by alarm (the restart's own come before the first).
    const answers = await received(alt);
    const alarms: number[][] = [];
    for (const { request, bytes } of answers) {
      if (request === "alarm") alarms.push([]);
      else alarms[alarms.length - 1]?.push(bytes);
    }
    const slices = alarms.filter((a) => a.length > 0);
    expect(slices.length).toBeGreaterThanOrEqual(2);
    for (const slice of slices) {
      // One fetch: its HTTP requests (info/refs, then the command), at most a slice of bytes
      // and its pack's overhead.
      expect(slice.length).toBeLessThanOrEqual(3);
      const bytes = slice.reduce((n, b) => n + b, 0);
      expect(bytes).toBeLessThanOrEqual(SLICE.bytes + 64 * 1024);
    }
    // Complete, the alternative archives as a repository of its own, and reloads the same.
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    const before = (await api.history(alt)).entries.map((e) => e.stamp);
    const archived = await api.archive(alt);
    expect(archived.archived).toMatchObject({ path: `/runs/${alt}.bundle` });
    await workerd.evict("RUN", alt);
    await api.reload(alt);
    expect((await api.history(alt)).entries.map((e) => e.stamp)).toEqual(before);
    await close();
  });

  it("stays incomplete while its original is unreachable, refuses its archive, then completes", async () => {
    const { api, close } = await connected();
    // Its alarms held through the restart: no slice runs before the original goes away.
    const { run, alt } = await restarted(api, "c2", true, 1);
    await get(`${alt}/unreachable?run=${run}&on=1`);
    await get(`${alt}/release-alarms`);
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    await received(alt);
    // Several tries meanwhile, and the copy keeps its promisor remote.
    await new Promise((r) => setTimeout(r, 300));
    expect(await incomplete(alt, run)).toBe(true);
    await expect(api.archive(alt)).rejects.toMatchObject({ name: "ArchiveRefusedError" });
    // Reachable again: completed at a later alarm.
    await get(`${alt}/unreachable?run=${run}&on=0`);
    expect(await until(async () => !(await incomplete(alt, run)))).toBe(true);
    await close();
  });
});

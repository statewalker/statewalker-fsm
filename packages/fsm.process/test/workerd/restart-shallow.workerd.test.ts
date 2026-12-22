// Restart from here across objects, shallowly (statewalker-fsm#491, ADR
// 2026-12-21-restart-across-objects-shallow-fetch): the alternative's object fetches the original's
// repository over its git route down to the restart's parent commit, its blobs in one batch, the
// LFS objects the restart reads by oid, and the working files; the original stays its promisor
// remote. Compared here with the bundle copy (an alternative whose id ends with `-bundle`).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { type ActorApi, buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { growLibrary } from "./grow-library.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(growLibrary(1, 2, 4), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles });
});
afterAll(() => workerd?.dispose());

/** A run id of the test, its own on each attempt (the time budget retries a test). */
const runId = (name: string) => (testAttempt() === 0 ? name : `${name}-${testAttempt()}`);

const until = async (ready: () => boolean | Promise<boolean>, ms = 10_000) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return ready();
};

async function connected() {
  const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
  const api = connectEngineApi(await connection.open("api"));
  return { api, close: () => connection.close() };
}

/** A `Grow<rounds>` run, ended, and its steps' stamps. */
async function grown(api: ActorApi, name: string, rounds: number) {
  const run = runId(name);
  await api.start({ process: `Grow${rounds}`, runId: run });
  expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
  const steps = (await api.history(run)).entries
    .filter((e) => e.type === "step")
    .map((e) => e.stamp);
  return { run, steps };
}

const get = async <T>(path: string): Promise<T> => {
  const response = await workerd.mf.dispatchFetch(`http://workerd/runs/${path}`);
  return (await response.json()) as T;
};
/** What `object`'s run object asked of the other run objects since the last read. */
const requestsOf = async (object: string) =>
  (await get<{ requests: string[] }>(`${object}/object-requests`)).requests;
/** The files of run folder `run` in `object`'s storage, as their SHA-256. */
const filesOf = async (object: string, run: string) =>
  (await get<{ files: Record<string, string> }>(`${object}/run-files?run=${run}`)).files;

/**
 * An alternative's history, as its object answers it: each entry without its run, and those it
 * ran on its own (after `at`) without their stamps and their triggers' entry times, which are
 * their own times.
 */
const historyOf = async (api: ActorApi, run: string, at: string) =>
  (await api.history(run)).entries.map((e) =>
    JSON.stringify({
      ...e,
      run: undefined,
      ...(e.stamp > at ? { stamp: undefined, triggers: undefined } : {}),
    }),
  );

describe("Restart from here across objects, shallowly", { timeout: 60_000 }, () => {
  for (const point of ["last", "first"] as const) {
    it(`makes the bundle copy's alternative, from the ${point} step`, async () => {
      const { api, close } = await connected();
      // The far point on a shorter run: within the test's time budget.
      const { run, steps } = await grown(api, `s-${point}`, point === "last" ? 4 : 2);
      const at = point === "last" ? steps[steps.length - 1] : steps[0];
      const shallow = runId(`s-${point}-alt`);
      const bundle = `${runId(`s-${point}-alt`)}-bundle`;
      await api.restartFrom(run, { at, runId: shallow });
      await api.restartFrom(run, { at, runId: bundle });
      for (const alt of [shallow, bundle]) {
        expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
      }
      // The shallow one took the git route; the baseline the bundle.
      const asked = await requestsOf(shallow);
      expect(asked.some((r) => r.includes(`/runs/${run}/git/`))).toBe(true);
      expect((await requestsOf(bundle)).some((r) => r.includes("/git/"))).toBe(false);
      // The same alternative: its history, and its run folder file by file.
      expect(await historyOf(api, shallow, at)).toEqual(await historyOf(api, bundle, at));
      // Its data files (the run's own records hold its own stamps and id).
      const data = (files: Record<string, string>) =>
        Object.fromEntries(Object.entries(files).filter(([path]) => path.includes("/data/")));
      expect(data(await filesOf(shallow, shallow))).toEqual(data(await filesOf(bundle, bundle)));
      // The copy of the original beside each: the same working files.
      expect(await filesOf(shallow, run)).toEqual(await filesOf(bundle, run));
      await close();
    });
  }

  it("asks the original as many times whatever its history's length", async () => {
    const { api, close } = await connected();
    const counts: number[] = [];
    for (const rounds of [1, 4]) {
      const { run, steps } = await grown(api, `n${rounds}`, rounds);
      const alt = runId(`n${rounds}-alt`);
      await requestsOf(alt);
      await api.restartFrom(run, { at: steps[steps.length - 1], runId: alt });
      // The restart's own: those before the first alarm (the copy's completion, #492).
      const all = await requestsOf(alt);
      const restart = all.includes("alarm") ? all.slice(0, all.indexOf("alarm")) : all;
      const asked = restart.filter((r) => r.includes(`/runs/${run}/`));
      counts.push(asked.length);
      expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    }
    expect(counts[0]).toBe(counts[1]);
    expect(counts[0]).toBeLessThanOrEqual(8);
    await close();
  });

  it("holds its original's archive while it reads the original (statewalker-fsm#493)", async () => {
    const { api, close } = await connected();
    const { run, steps } = await grown(api, "d1", 1);
    const alt = runId("d1-alt");
    // Its alarms held: its copy does not complete in the background meanwhile (#492).
    await get(`${alt}/hold-alarms`);
    await api.restartFrom(run, { at: steps[steps.length - 1], runId: alt });
    await expect(api.archive(run)).rejects.toMatchObject({ name: "IncompleteAlternativesError" });
    await get(`${alt}/release-alarms`);
    await close();
  });

  it("fails when an LFS object the restart reads is gone; never an empty file", async () => {
    const { api, close } = await connected();
    const { run, steps } = await grown(api, "l1", 1);
    const dropped = await get<{ removed: boolean }>(`${run}/drop-lfs?run=${run}`);
    expect(dropped.removed).toBe(true);
    const alt = runId("l1-alt");
    await expect(api.restartFrom(run, { at: steps[steps.length - 1], runId: alt })).rejects.toThrow(
      /LFS object/,
    );
    // Nothing of the alternative is left: no run, no file read as empty.
    expect(await filesOf(alt, alt)).toEqual({});
    expect(await filesOf(alt, run)).toEqual({});
    await close();
  });
});

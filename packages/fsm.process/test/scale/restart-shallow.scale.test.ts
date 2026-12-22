// Restart from here across objects at scale (statewalker-fsm#491; ADR
// 2026-12-21-restart-across-objects-shallow-fetch): on workerd (Miniflare), a `Grow` run with a
// long history restarted into another run object at its last step, shallowly (the default) and
// from the bundle (an alternative whose id ends with `-bundle`, the test worker's `restartCopy`).
// Each visit writes a new large file (an LFS object of 1-2 MiB) and, with `logTimeout: 0`, makes a
// run commit: the history is the repository's, which the bundle copy carries whole and the shallow
// copy down to the restart's parent only. The shallow copy asks the original as many times as at
// a short history, and its time stays within a bound of the short history's, while the bundle
// copy's grows with the history. On demand (`pnpm test:scale restart-shallow`).
import { afterAll, beforeAll, expect, it } from "vitest";
import { type ActorApi, buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { growLibrary } from "../workerd/grow-library.ts";
import { startWorkerd, type Workerd, webSocketTo } from "../workerd/harness.ts";

/** Visits (commits) of the short and the long run. */
const SHORT = 2;
const LONG = Number(process.env.RESTART_SCALE_ROUNDS ?? 64);
/** The shallow restart of the long run may take this many times the short one's, plus SLACK_MS. */
const SHALLOW_FACTOR = 2;
const SLACK_MS = 1_000;
/** The bundle restart of the long run takes at least this many times the short one's. */
const BUNDLE_GROWTH = 4;

let workerd: Workerd;
beforeAll(async () => {
  // Every logged step makes a run commit: the history is in the run repository.
  workerd = await startWorkerd({ logTimeout: 0 });
  const built = await buildLibrary(growLibrary(SHORT, LONG), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles });
}, 120_000);
afterAll(() => workerd?.dispose());

const until = async (ready: () => Promise<boolean>, ms: number) => {
  for (const end = Date.now() + ms; Date.now() < end; ) {
    if (await ready()) return true;
    await new Promise((r) => setTimeout(r, 25));
  }
  return ready();
};

/** What `object`'s run object asked of run `run`'s object since the last read. */
const requestsOf = async (object: string, run: string) => {
  const response = await workerd.mf.dispatchFetch(`http://workerd/runs/${object}/object-requests`);
  const { requests } = (await response.json()) as { requests: string[] };
  // The restart's own: those before the first alarm (the copy's completion, #492).
  const own = requests.includes("alarm") ? requests.slice(0, requests.indexOf("alarm")) : requests;
  return own.filter((r) => r.includes(`/runs/${run}/`));
};

type Restart = { ms: number; requests: string[]; status: string };

/** A `Grow<rounds>` run, ended, restarted at its last step into `<run>-alt` and `<run>-alt-bundle`. */
async function restarts(api: ActorApi, rounds: number) {
  const run = `g${rounds}`;
  const grownAt = performance.now();
  await api.start({ process: `Grow${rounds}`, runId: run });
  expect(await until(async () => (await api.run(run)).status === "completed", 15 * 60_000)).toBe(
    true,
  );
  const growMs = Math.round(performance.now() - grownAt);
  const steps = (await api.history(run, { limit: 100_000 })).entries
    .filter((e) => e.type === "step")
    .map((e) => e.stamp);
  const at = steps[steps.length - 1];
  const out = {} as Record<"shallow" | "bundle", Restart>;
  for (const mode of ["shallow", "bundle"] as const) {
    const alt = mode === "bundle" ? `${run}-alt-bundle` : `${run}-alt`;
    await requestsOf(alt, run);
    const begin = performance.now();
    await api.restartFrom(run, { at, runId: alt });
    const ms = Math.round(performance.now() - begin);
    const requests = await requestsOf(alt, run);
    // The alternative goes on to its end from either copy.
    await until(async () => (await api.run(alt)).status !== "running", 120_000);
    out[mode] = { ms, requests, status: (await api.run(alt)).status };
  }
  const brief = (r: Restart) => ({ ms: r.ms, requests: r.requests.length, status: r.status });
  console.log(
    JSON.stringify({ rounds, growMs, shallow: brief(out.shallow), bundle: brief(out.bundle) }),
  );
  return out;
}

it(
  "restarts a long run shallowly at the cost of a short one; the bundle copy grows",
  async () => {
    const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
    const api = connectEngineApi(await connection.open("api"));
    try {
      const short = await restarts(api, SHORT);
      const long = await restarts(api, LONG);
      for (const r of [short, long]) {
        expect(r.shallow.status).toBe("completed");
        expect(r.bundle.status).toBe("completed");
        expect(r.shallow.requests.some((p) => p.includes("/git/"))).toBe(true);
        expect(r.bundle.requests.some((p) => p.includes("/git/"))).toBe(false);
      }
      // As many requests between the objects, whatever the history's length.
      expect(long.shallow.requests).toEqual(
        short.shallow.requests.map((p) => p.replace(`/runs/g${SHORT}/`, `/runs/g${LONG}/`)),
      );
      // Shallow: bounded by the short history's time; bundle: grows with the history.
      expect(long.shallow.ms).toBeLessThanOrEqual(short.shallow.ms * SHALLOW_FACTOR + SLACK_MS);
      expect(long.bundle.ms).toBeGreaterThanOrEqual(short.bundle.ms * BUNDLE_GROWTH);
      expect(long.bundle.ms).toBeGreaterThan(long.shallow.ms);
    } finally {
      await connection.close();
    }
  },
  30 * 60_000,
);

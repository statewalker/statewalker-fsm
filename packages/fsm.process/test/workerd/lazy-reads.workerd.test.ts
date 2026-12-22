// Lazy reads of an alternative's absent history (statewalker-fsm#494): until its copy is complete
// (its alarms are held here), a read below the branch point fetches from the original, in one
// batch per read rather than one request per commit or file, and an unreachable original is an
// error of its own (OriginalUnreachableError), never a history that looks truncated.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { growLibrary } from "./grow-library.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd({ logTimeout: 0 });
  const built = await buildLibrary(growLibrary(4), { bundler: nodeBundler() });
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
const get = async <T>(path: string): Promise<T> =>
  (await (await workerd.mf.dispatchFetch(`http://workerd/runs/${path}`)).json()) as T;

/**
 * A `Grow4` run (a commit at each step), restarted from its last step into an object whose
 * alarms are held: its copy stays shallow. The steps' stamps.
 */
async function lazyAlternative(name: string) {
  const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
  const api = connectEngineApi(await connection.open("api"));
  const run = runId(name);
  await api.start({ process: "Grow4", runId: run });
  expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
  const steps = (await api.history(run)).entries.filter((e) => e.type === "step");
  const alt = runId(`${name}-alt`);
  await get(`${alt}/hold-alarms?on=1`);
  await api.restartFrom(run, { at: steps[steps.length - 1].stamp, runId: alt });
  expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
  expect((await get<{ incomplete: boolean }>(`${alt}/copy-incomplete?run=${run}`)).incomplete).toBe(
    true,
  );
  return { api, run, alt, steps, close: () => connection.close() };
}
const requestsTo = async (alt: string, run: string) =>
  (await get<{ requests: string[] }>(`${alt}/object-requests`)).requests.filter((r) =>
    r.includes(`/runs/${run}/`),
  );

describe("lazy reads below an alternative's branch point", { timeout: 60_000 }, () => {
  it("read a file there in one fetch from the original, not one per commit", async () => {
    const { api, run, alt, steps, close } = await lazyAlternative("z1");
    await requestsTo(alt, run);
    // The first read there fetches the commits below the branch point (one fetch: their whole
    // ancestry, without blobs), then what it reads in one batch.
    expect(await api.readFile(alt, "root", "small.txt", { at: steps[1].stamp })).toBe("visit 1");
    expect((await requestsTo(alt, run)).length).toBeLessThanOrEqual(4);
    // At another commit there: one fetch (its info/refs and its command), not one per file.
    expect(await api.readFile(alt, "root", "small.txt", { at: steps[2].stamp })).toBe("visit 2");
    expect((await requestsTo(alt, run)).length).toBeLessThanOrEqual(2);
    // Read again: nothing more.
    expect(await api.readFile(alt, "root", "small.txt", { at: steps[2].stamp })).toBe("visit 2");
    expect(await requestsTo(alt, run)).toEqual([]);
    await close();
  });

  // Waits for the webrun-vcs release with statewalker/webrun-vcs#972 (commits.load passes the
  // fetch error through): until then the walk reads an unreachable original as no history.
  it.skip("an unreachable original is an error of its own (waits for webrun-vcs#972's release)", async () => {
    const { api, run, alt, steps, close } = await lazyAlternative("z2");
    await get(`${alt}/unreachable?run=${run}&on=1`);
    await expect(
      api.readFile(alt, "root", "small.txt", { at: steps[1].stamp }),
    ).rejects.toMatchObject({ name: "OriginalUnreachableError" });
    await close();
  });
});

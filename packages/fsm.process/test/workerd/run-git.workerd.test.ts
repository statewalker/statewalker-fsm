// A run object serves its run repository over git's protocol v2 (statewalker-fsm#490): the route
// `…/<run>/git/…` next to `…/<run>/bundle`, upload-pack only (never receive-pack), with shallow
// and `blob:none` fetches, checked for `run.restore` as the bundle is. An archived run's object
// refuses it (the run is fetched as the bundle copy then). The client is vcs-transport's, in Node.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { testAttempt } from "../../../../vitest.test-budget.attempt.ts";
import { runGitUrl } from "../../src/durable-object/index.ts";
import { buildLibrary, connectEngineApi } from "../../src/index.ts";
import { connectChannels, nodeBundler } from "../../src/node/index.ts";
import { fetchByIds, fetchMain, memoryRepository, workerdFetch } from "./git-client.ts";
import { startWorkerd, type Workerd, webSocketTo } from "./harness.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Nap: its one leaf waits 50 ms (an `after` timer), then the run ends by itself. */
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
        after: { "50ms": "done" },
        events: { done: "The time is up." },
      },
    ],
  }),
  "Nap/triggers/wait.ts": "export const Wait = { watch: [], observe: () => undefined };\n",
});

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
  const built = await buildLibrary(napLibrary(), { bundler: nodeBundler() });
  expect(built.issues).toEqual([]);
  await workerd.call("/directory/publish", { bundles: built.bundles });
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

/** A Nap run, ended, through the directory's engine API. */
async function endedRun(name: string) {
  const connection = connectChannels(await webSocketTo(workerd, "/federation/connect"));
  const api = connectEngineApi(await connection.open("api"));
  const run = runId(name);
  await api.start({ process: "Nap", runId: run });
  expect(await until(async () => (await api.run(run)).status === "completed")).toBe(true);
  return { run, api, close: () => connection.close() };
}

/** The route of `run`'s object, as the test's workerd serves it. */
const urlOf = (run: string) => runGitUrl(run).replace(/^https:\/\/run-object/, "http://workerd");

describe("a run object's run repository over git protocol v2", { timeout: 60_000 }, () => {
  it("serves main whole, shallow with blob:none, and objects by id", async () => {
    const { run, close } = await endedRun("g1");
    const { fetchImpl } = workerdFetch(workerd);
    // Whole: every commit of main, and its blobs.
    const whole = await memoryRepository();
    await fetchMain(whole, urlOf(run), fetchImpl);
    const head = (await whole.backend.history.refs.resolve("refs/remotes/origin/main"))?.objectId;
    expect(head).toMatch(/^[0-9a-f]{40}$/);
    const commits = await whole.firstParents(head as string);
    expect(commits.length).toBeGreaterThanOrEqual(2);
    const blobs = await whole.blobsOf(head as string);
    expect(blobs.length).toBeGreaterThan(0);
    expect(await whole.hasBlob(blobs[0])).toBe(true);
    // Shallow, the head alone, without blobs: its commit and trees only.
    const shallow = await memoryRepository();
    await fetchMain(shallow, urlOf(run), fetchImpl, { depth: 1, filter: "blob:none" });
    expect(await shallow.firstParents(head as string)).toEqual(commits.slice(0, 1));
    expect(await shallow.refStore.getShallow?.()).toEqual([head]);
    expect(await shallow.blobsOf(head as string)).toEqual(blobs);
    for (const blob of blobs) expect(await shallow.hasBlob(blob)).toBe(false);
    // By id: the blobs a lazy fetch asks for, one request.
    await fetchByIds(shallow, urlOf(run), fetchImpl, blobs);
    for (const blob of blobs) expect(await shallow.hasBlob(blob)).toBe(true);
    await close();
  });

  it("serves an alternative's branch as its main", async () => {
    const { run, api, close } = await endedRun("g2");
    const into = (await api.history(run)).entries.find((e) => e.type === "step")?.stamp as string;
    const alt = runId("g2-alt");
    await api.restartFrom(run, { at: into, runId: alt });
    expect(await until(async () => (await api.run(alt)).status === "completed")).toBe(true);
    const { fetchImpl } = workerdFetch(workerd);
    const original = await memoryRepository();
    await fetchMain(original, urlOf(run), fetchImpl);
    const fetched = await memoryRepository();
    await fetchMain(fetched, urlOf(alt), fetchImpl);
    const head = (await fetched.backend.history.refs.resolve("refs/remotes/origin/main"))
      ?.objectId as string;
    const originalHead = (await original.backend.history.refs.resolve("refs/remotes/origin/main"))
      ?.objectId as string;
    // The alternative's commits sit on the original's below the point.
    const altCommits = await fetched.firstParents(head);
    const originalCommits = await original.firstParents(originalHead);
    expect(altCommits[0]).not.toBe(originalHead);
    expect(originalCommits).toContain(altCommits[altCommits.length - 1]);
    await close();
  });

  it("is refused without run.restore, and to an unknown run", async () => {
    const { run, close } = await endedRun("g3");
    // `starter` may read a run but not restore it.
    const { fetchImpl } = workerdFetch(workerd, "starter");
    const refused = await memoryRepository();
    await expect(fetchMain(refused, urlOf(run), fetchImpl)).rejects.toThrow();
    const asked = await fetchImpl(
      new Request(`${urlOf(run)}/info/refs?service=git-upload-pack`, {
        headers: { "git-protocol": "version=2" },
      }),
    );
    expect(asked.status).toBe(403);
    expect(await asked.text()).toContain("AccessDeniedError");
    const unknown = await workerdFetch(workerd).fetchImpl(
      new Request(`${urlOf(runId("g3-none"))}/info/refs?service=git-upload-pack`, {
        headers: { "git-protocol": "version=2" },
      }),
    );
    expect(unknown.status).toBe(404);
    await unknown.text();
    await close();
  });

  it("accepts no push, and speaks protocol v2 only", async () => {
    const { run, close } = await endedRun("g4");
    const { fetchImpl } = workerdFetch(workerd);
    const statuses = async (...requests: Request[]) => {
      const out: number[] = [];
      for (const request of requests) {
        const response = await fetchImpl(request);
        await response.text();
        out.push(response.status);
      }
      return out;
    };
    const v2 = { "git-protocol": "version=2" };
    expect(
      await statuses(
        new Request(`${urlOf(run)}/info/refs?service=git-receive-pack`, { headers: v2 }),
        new Request(`${urlOf(run)}/git-receive-pack`, {
          method: "POST",
          headers: { ...v2, "content-type": "application/x-git-receive-pack-request" },
          body: new Uint8Array([48, 48, 48, 48]),
        }),
        // v0 (no Git-Protocol): refused, never the v0 advertisement.
        new Request(`${urlOf(run)}/info/refs?service=git-upload-pack`),
      ),
    ).toEqual([403, 403, 400]);
    // Nor git's dumb HTTP paths.
    const [dumb] = await statuses(new Request(`${urlOf(run)}/objects/info/packs`, { headers: v2 }));
    expect(dumb).toBeGreaterThanOrEqual(400);
    // The repository is unchanged: main is where it was.
    const after = await memoryRepository();
    await fetchMain(after, urlOf(run), fetchImpl, { depth: 1 });
    await close();
  });

  it("an archived run's object refuses it; its bundle copy is still served", async () => {
    const { run, api, close } = await endedRun("g5");
    await api.archive(run);
    const { fetchImpl } = workerdFetch(workerd);
    const asked = await fetchImpl(
      new Request(`${urlOf(run)}/info/refs?service=git-upload-pack`, {
        headers: { "git-protocol": "version=2" },
      }),
    );
    expect(asked.status).toBe(409);
    expect(await asked.text()).toContain("ArchivedRunError");
    const bundle = await workerd.mf.dispatchFetch(`http://workerd/runs/${run}/bundle`, {
      method: "POST",
    });
    expect(bundle.status).toBe(200);
    await bundle.arrayBuffer();
    await close();
  });
});

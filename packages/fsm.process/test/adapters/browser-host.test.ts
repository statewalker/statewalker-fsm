// The browser engine host (statewalker/statewalker-fsm#172): the one set-up an app's page Worker
// runs. Here on Node, over an in-memory run store, with one in-memory lock per "origin" standing in
// for the tabs' shared Web Locks (test/browser covers the real OPFS and Web Locks).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { createBrowserEngineHost } from "../../src/adapters/browser/index.ts";
import { createAgents, scriptedAdapter } from "../../src/agents/index.ts";
import { expenseLibrary } from "../../src/conformance/hitl-scenarios.ts";
import {
  filesRunStore,
  type RunLease,
  type RunLock,
  RunLockedError,
  type RunStore,
} from "../../src/core/index.ts";
import { buildLibrary, type ProcessBundle } from "../../src/definitions/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { library, loopLibrary, until, user } from "../helpers.ts";

/** The locks of one origin: every tab's lock over it refuses a run another tab holds. */
function originLocks() {
  const held = new Set<string>();
  const lock = (): RunLock => ({
    async acquire(run) {
      if (held.has(run)) return undefined;
      held.add(run);
      let isHeld = true;
      const lease: RunLease = {
        run,
        get held() {
          return isHeld;
        },
        onLost: () => () => {},
        async release() {
          if (!isHeld) return;
          isHeld = false;
          held.delete(run);
        },
      };
      return lease;
    },
  });
  return { held, lock };
}

async function bundlesOf(files: Record<string, string>): Promise<ProcessBundle[]> {
  const built = await buildLibrary(files, { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues, null, 2));
  return built.bundles;
}

/** A tab's host over a shared run store and origin. */
function tab(runStore: RunStore, lock: RunLock, bundles: ProcessBundle[]) {
  return createBrowserEngineHost({ actor: user, bundles, runStore, lock });
}

describe("createBrowserEngineHost", () => {
  it("publishes the library at start", async () => {
    const bundles = await bundlesOf({ ...expenseLibrary(), ...loopLibrary() });
    const host = await tab(filesRunStore(new MemFilesApi()), originLocks().lock(), bundles);
    const names = (await host.api.processes(user)).map((p) => p.name).sort();
    expect(names).toEqual(["Expense", "P"]);
  });

  it("takes a run's lease to start it and releases it when the run ends", async () => {
    const origin = originLocks();
    const bundles = await bundlesOf(loopLibrary());
    const host = await tab(filesRunStore(new MemFilesApi()), origin.lock(), bundles);
    const { run } = await host.api.start(user, { process: "P" });
    expect(origin.held.has(run), "held while the engine advances it").toBe(true);
    await until(() => !origin.held.has(run));
    expect(origin.held.has(run), "released once it ended").toBe(false);
    expect((await host.api.run(user, run)).status).toBe("completed");
  });

  it("refuses to start a run another tab holds", async () => {
    const origin = originLocks();
    const bundles = await bundlesOf(expenseLibrary());
    const host = await tab(filesRunStore(new MemFilesApi()), origin.lock(), bundles);
    const runId = crypto.randomUUID();
    const other = await origin.lock().acquire(runId);
    expect(other).toBeDefined();
    await expect(host.api.start(user, { process: "Expense", runId })).rejects.toBeInstanceOf(
      RunLockedError,
    );
    expect(origin.held.has(runId), "still the other tab's").toBe(true);
  });

  it("releases the lease when a start fails", async () => {
    const origin = originLocks();
    const bundles = await bundlesOf(expenseLibrary());
    const host = await tab(filesRunStore(new MemFilesApi()), origin.lock(), bundles);
    const runId = crypto.randomUUID();
    // A bad parameter fails the start after the lease is taken.
    await expect(
      host.api.start(user, { process: "Expense", runId, parameters: { bad: 1n } as never }),
    ).rejects.toThrow();
    expect(origin.held.has(runId)).toBe(false);
  });

  it("resumes, through resumeRunning, the runs an earlier page load left running", async () => {
    const origin = originLocks();
    const runStore = filesRunStore(new MemFilesApi());
    const bundles = await bundlesOf(expenseLibrary());
    const first = await tab(runStore, origin.lock(), bundles);
    const { run } = await first.api.start(user, { process: "Expense" });
    await until(() => first.engine.data(run) !== undefined);
    // The page is reloaded: its Worker is gone and its Web Locks with it.
    origin.held.clear();

    const second = await tab(runStore, origin.lock(), bundles);
    expect(second.resumed.opened).toEqual([run]);
    expect(second.resumed.locked).toEqual([]);
    expect(origin.held.has(run), "the resumed run's lease is the new page's").toBe(true);
    expect((await second.api.runs(user, { status: "running" })).map((r) => r.live)).toEqual([true]);
  });

  it("skips, at start, a running run another tab holds", async () => {
    const origin = originLocks();
    const runStore = filesRunStore(new MemFilesApi());
    const bundles = await bundlesOf(expenseLibrary());
    const first = await tab(runStore, origin.lock(), bundles);
    const { run } = await first.api.start(user, { process: "Expense" });
    await until(() => first.engine.data(run) !== undefined);

    const second = await tab(runStore, origin.lock(), bundles);
    expect(second.resumed.locked).toEqual([run]);
    expect(second.resumed.opened).toEqual([]);
    expect(second.engine.data(run), "not advanced by the second tab").toBeUndefined();
  });

  it("runs an agent state through the agents made from its loader (its scripted stand-ins)", async () => {
    const bundles = await bundlesOf(
      library(
        [
          {
            key: "Write",
            outputs: { variables: [{ name: "title" }] },
            events: { written: "Written." },
          },
        ],
        [
          ["", "*", "Write"],
          ["Write", "written", ""],
          ["Write", "failed", ""],
        ],
        {
          "prompts/Write.md": "Give the draft a title.\n",
          "scripted/write.ts": `export const Write = () => ({ outputs: { title: "Cats" } });\n`,
          "triggers/write.ts": `export const Write = { watch: ["var:title"], observe: (d: any) => (d.get("var:title") ? "written" : undefined) };\n`,
        },
      ),
    );
    const origin = originLocks();
    const host = await createBrowserEngineHost({
      actor: user,
      bundles,
      runStore: filesRunStore(new MemFilesApi()),
      lock: origin.lock(),
      agents: (loader) => createAgents({ adapters: { scripted: scriptedAdapter({ loader }) } }),
    });
    const { run } = await host.api.start(user, { process: "P" });
    await until(() => !origin.held.has(run));
    const state = await host.history.restore(run);
    expect(state.run.status).toBe("completed");
    expect(state.instances[0].variables).toMatchObject({ title: "Cats" });
  });

  it("reads the run index while its library is still coming (statewalker-fsm#256)", async () => {
    // The page's first explorer ask then finds the index read: 1,000 runs in OPFS took 0.5 s.
    const files = new MemFilesApi();
    const store = filesRunStore(files);
    await store.files.write("/index/runs/r1.json", [new TextEncoder().encode("{}")]);
    let indexRead = false;
    const read = files.read.bind(files);
    files.read = ((p: string, o?: { start?: number; length?: number }) => {
      if (p.startsWith("/index/runs/")) indexRead = true;
      return read(p, o);
    }) as typeof files.read;
    let arrive!: (bundles: ProcessBundle[]) => void;
    const bundles = new Promise<ProcessBundle[]>((resolve) => {
      arrive = resolve;
    });
    const starting = createBrowserEngineHost({
      actor: user,
      bundles,
      runStore: store,
      lock: originLocks().lock(),
    });
    await until(() => indexRead);
    arrive([]);
    await starting;
  });
});

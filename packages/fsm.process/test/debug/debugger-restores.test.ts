// What a Debug session's refresh restores (statewalker-fsm#236): an ended run does not change, so
// its instances are restored once per engine API and then served from memory. An expand or a pick
// on an ended run reads none of its snapshots again, however many sub-processes it has.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { runTree } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** A run store counting every file it reads but the run index entries. */
function countedStore(): { store: RunStore; reads: string[] } {
  const store = filesRunStore(new MemFilesApi());
  const reads: string[] = [];
  return {
    reads,
    store: {
      ...store,
      files: new Proxy(store.files, {
        get(target, prop, receiver) {
          if (prop === "read") {
            return (path: string, options?: unknown) => {
              if (!path.includes("/index/")) reads.push(path);
              return target.read(path, options as never);
            };
          }
          return Reflect.get(target, prop, receiver);
        },
      }),
    },
  };
}

const CHILDREN = 24;

async function endedFan() {
  const { store, reads } = countedStore();
  const host = { bundler: nodeBundler(), runStore: async () => store };
  const s = await apiSetup(host, fanLibrary(), grantsPolicy({ alice: ["*"] }), {
    runStore: store,
  });
  await s.api.publish(alice, s.bundles);
  const items = Array.from({ length: CHILDREN }, (_, i) => `item-${i}`);
  await s.api.start(alice, { process: "Fan", runId: "r1", parameters: { items } });
  await until(async () => (await s.api.run(alice, "r1")).status !== "running", "the run's end");
  await s.history.settled("r1");
  return { ...s, reads };
}

/** One refresh of the debugger on a session: what `DebuggerViews.load` asks the engine API. */
async function refresh(
  api: Awaited<ReturnType<typeof endedFan>>["api"],
  session: string,
  expand: string[] = [],
) {
  const view = await api.session(alice, session);
  const page = await api.historyWindow(alice, session);
  const timeline = await api.timeline(alice, session, { maxTracks: 5 });
  const tree = await api.runTree(alice, view.run, { expand, limit: 10 });
  return { view, page, timeline, tree };
}

describe("a Debug session's refresh on an ended run", () => {
  it("restores the run once: an expand reads none of its snapshots or logs again", async () => {
    const { api, reads } = await endedFan();
    expect((await api.run(alice, "r1")).status).toBe("completed");
    const session = await api.attach(alice, "r1");
    const first = await refresh(api, session.id);
    expect(first.view.instances).toHaveLength(CHILDREN + 1);
    expect(first.tree.groups[0].count).toBe(CHILDREN);
    reads.length = 0;
    const expanded = await refresh(api, session.id, [first.tree.groups[0].key]);
    expect(expanded.tree.groups[0].members).toHaveLength(10);
    expect(expanded.tree).toEqual(
      runTree(first.view.instances, { expand: [first.tree.groups[0].key], limit: 10 }),
    );
    // The window's last page and nothing else: no snapshot, no repository object.
    expect(reads.filter((p) => !p.includes("/log/"))).toEqual([]);
    expect(reads.length).toBeLessThanOrEqual(4);
  });

  it("restores the run at a cursor once too, and keeps what callers change out of it", async () => {
    const { api, reads } = await endedFan();
    const steps = (await api.history(alice, "r1")).entries.filter((e) => e.type === "step");
    const session = await api.attach(alice, "r1", { cursor: steps[2].stamp });
    const first = await api.session(alice, session.id);
    first.instances[0].variables.changed = true;
    (await api.instances(alice, "r1"))[0].variables.changed = true;
    reads.length = 0;
    const again = await api.session(alice, session.id);
    expect(again.instances[0].variables.changed).toBeUndefined();
    expect((await api.instances(alice, "r1"))[0].variables.changed).toBeUndefined();
    expect(reads).toEqual([]);
  });
});

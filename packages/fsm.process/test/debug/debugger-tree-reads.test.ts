// The first refresh of a Debug session on an ended run with many instances (statewalker-fsm#247):
// the history window's read learns which instances ended, and when; the timeline then folds only
// the instances still open at the window's first stamp, and gives what folding the whole history
// gives.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { prepareShape, user } from "../../src/conformance/index.ts";
import { filesRunStore, type RunStore } from "../../src/core/index.ts";
import { createEngineApi, timelineOf, windowOf } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

/** The instances whose log a read reached, from its path. */
function countLogs(files: MemFilesApi) {
  const logs = new Set<string>();
  const read = files.read.bind(files);
  files.read = ((p: string, o?: { start?: number; length?: number }) => {
    const at = p.indexOf("/log/");
    if (at >= 0) logs.add(p.slice(0, at));
    return read(p, o);
  }) as typeof files.read;
  return logs;
}

describe("a Debug session's first refresh on an ended run with many instances", () => {
  it("folds for its timeline only the instances open at the window's start", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    const { setup } = await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 24, depth: 1, entries: 1 },
    );
    const fresh = setup.another();
    const api = createEngineApi({ engine: fresh.engine, history: fresh.history });
    const session = await api.attach(user, "scale-0", { window: { follow: true, limit: 5 } });
    const logs = countLogs(files);
    // The run's ended-instances summary told the attach's restore every child's end (#247 (a)).
    const page = await api.historyWindow(user, session.id);
    expect([...logs]).toEqual(["/runs/scale-0/instances/root"]);
    const timeline = await api.timeline(user, session.id);
    // The root only: every child ended before the window's last entries.
    expect([...logs]).toEqual(["/runs/scale-0/instances/root"]);
    const all = (await fresh.history.page("scale-0")).entries;
    const window = windowOf(all, { follow: true, limit: 5 });
    expect(page).toEqual(window);
    expect(timeline).toEqual({ ...timelineOf(all, window), groups: [] });
  });

  it("reads its history window once for the window and the timeline", async () => {
    const files = new MemFilesApi();
    const store: RunStore = filesRunStore(files);
    const { setup } = await prepareShape(
      { bundler: nodeBundler(), runStore: () => store },
      { runs: 1, width: 4, depth: 1, entries: 1 },
    );
    const fresh = setup.another();
    let lastPages = 0;
    const history = new Proxy(fresh.history, {
      get(target, key) {
        const value = Reflect.get(target, key, target);
        if (key !== "lastPage") return typeof value === "function" ? value.bind(target) : value;
        return (...args: Parameters<typeof target.lastPage>) => {
          lastPages++;
          return target.lastPage(...args);
        };
      },
    });
    const api = createEngineApi({ engine: fresh.engine, history });
    const session = await api.attach(user, "scale-0", { window: { follow: true, limit: 5 } });
    await api.historyWindow(user, session.id);
    await api.timeline(user, session.id);
    expect(lastPages).toBe(1);
  });
});

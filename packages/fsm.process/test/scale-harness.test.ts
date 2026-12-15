// The scale harness (src/conformance/scale-harness.ts, statewalker-root#771): one scenario with
// knobs, run at small sizes here; the sweeps run it large on demand (`pnpm scale:sweep`).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { prepareShape, runShape, shapeLibrary } from "../src/conformance/index.ts";
import { BASE_SHAPE, filesRunStore, type ScaleShape } from "../src/core/index.ts";
import { buildLibrary } from "../src/definitions/index.ts";
import { nodeBundler } from "../src/node/index.ts";
import { SCENARIO_TIMEOUT } from "./scenario-timeouts.ts";

const host = () => ({
  bundler: nodeBundler(),
  runStore: () => filesRunStore(new MemFilesApi()),
  cpuTime: () => {
    const { user, system } = process.cpuUsage();
    return (user + system) / 1000;
  },
  memory: () => {
    const { heapUsed, external } = process.memoryUsage();
    return heapUsed + external;
  },
});
const shape = (over: Partial<ScaleShape>): ScaleShape => ({ ...BASE_SHAPE, ...over });

describe("shapeLibrary", () => {
  it("builds one process per level: a library serves every width at its depth", async () => {
    for (const depth of [0, 1, 3]) {
      const built = await buildLibrary(shapeLibrary(depth), { bundler: nodeBundler() });
      expect(built.valid, JSON.stringify(built.issues)).toBe(true);
      expect(built.bundles.map((b) => b.manifest.name).sort()).toEqual(
        Array.from({ length: depth + 1 }, (_, i) => `L${i}`),
      );
    }
  });
});

describe("runShape", () => {
  it(
    "keeps every waiting leaf waiting at once, more than a group's default concurrency",
    async () => {
      // 20 > DEFAULT_LIMITS.concurrency (16): a waiting child holds its group's slot.
      const m = await runShape(host(), { width: 20, depth: 1, waiting: 20 });
      expect(m.answered).toBe(20);
      expect(m.instances).toBe(21);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "runs the root alone, its history holding the entries asked for",
    async () => {
      const m = await runShape(host(), shape({ entries: 200 }));
      expect(m.runs).toBe(1);
      expect(m.instances).toBe(1);
      expect(m.entries).toBeGreaterThanOrEqual(200);
      expect(m.cpuMs).toBeGreaterThan(0);
      expect(m.peakBytes).toBeGreaterThan(0);
      expect(m.work.appends + m.work.writes).toBeGreaterThan(0);
      expect(m.firstPageMs).toBeGreaterThanOrEqual(0);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "nests a chain of sub-processes, every one completed",
    async () => {
      const m = await runShape(host(), shape({ width: 1, depth: 4 }));
      expect(m.instances).toBe(5);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "spawns a tree, leaves the last ones waiting, reloads, answers them",
    async () => {
      const m = await runShape(host(), shape({ width: 3, depth: 2, waiting: 4 }));
      expect(m.instances).toBe(1 + 3 + 9);
      expect(m.answered).toBe(4);
      expect(m.reloadMs).toBeGreaterThanOrEqual(0);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "starts many runs at once on one engine",
    async () => {
      const m = await runShape(host(), shape({ runs: 3, width: 2, depth: 1, waiting: 1 }));
      expect(m.runs).toBe(3);
      expect(m.instances).toBe(3 * 3);
      expect(m.answered).toBe(3);
    },
    SCENARIO_TIMEOUT,
  );

  it(
    "writes the run's files, of the size asked for",
    async () => {
      const m = await runShape(host(), shape({ files: 5, fileBytes: 1_000 }));
      expect(m.work.bytesWritten + m.work.bytesAppended).toBeGreaterThanOrEqual(5_000);
    },
    SCENARIO_TIMEOUT,
  );

  it("refuses more waiting leaves than the tree has", async () => {
    await expect(runShape(host(), shape({ width: 2, depth: 1, waiting: 3 }))).rejects.toThrow(
      /waiting/,
    );
  });
});

describe("shapeLibrary's versions (statewalker-root#772)", () => {
  it("changes the root's definition at a later version, and only the root's", async () => {
    const v1 = shapeLibrary(2);
    const v2 = shapeLibrary(2, { version: 2 });
    expect(Object.keys(v2).sort()).toEqual(Object.keys(v1).sort());
    const changed = Object.keys(v1).filter((path) => v1[path] !== v2[path]);
    expect(changed.sort()).toEqual(["L0/process.fsm.json", "L0/process.json"]);
    expect(v2["L0/process.json"]).toMatch(/"version": 2/);
  });
});

describe("prepareShape", () => {
  it(
    "names its runs from `firstRun` on: a store fills with runs a chunk at a time",
    async () => {
      const runStore = filesRunStore(new MemFilesApi());
      const chunkHost = { ...host(), runStore: () => runStore };
      const first = await prepareShape(chunkHost, { runs: 2, entries: 1 });
      const next = await prepareShape(chunkHost, { runs: 2, entries: 1 }, { firstRun: 2 });
      expect(first.runIds).toEqual(["scale-0", "scale-1"]);
      expect(next.runIds).toEqual(["scale-2", "scale-3"]);
      const runs = await next.setup.history.runs();
      expect(runs.map((r) => r.run).sort()).toEqual(["scale-0", "scale-1", "scale-2", "scale-3"]);
    },
    SCENARIO_TIMEOUT,
  );
});

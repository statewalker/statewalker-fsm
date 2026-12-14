import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CI_APP_SCALE, createHistory } from "@statewalker/fsm-process.core";
import { nodeRunStore } from "@statewalker/fsm-process.core/node";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seedShape } from "./scale/seed.ts";

let cache: string;
beforeAll(async () => {
  cache = await mkdtemp(join(tmpdir(), "fsm-seed-"));
});
afterAll(async () => {
  await rm(cache, { recursive: true, force: true });
});

describe("a seed of the harness's runs", () => {
  it("holds the shape's runs on a Node run store, with the bundles that ran them", async () => {
    const seed = await seedShape(CI_APP_SCALE.runs, { cache });
    const runs = await createHistory(nodeRunStore(seed.dir)).runs();
    expect(runs).toHaveLength(CI_APP_SCALE.runs.runs as number);
    expect(runs.every((r) => r.status === "completed")).toBe(true);
    const names = seed.bundles.map((b) => b.manifest.name);
    expect(names).toContain("L0");
    const hashes = new Set(seed.bundles.map((b) => b.manifest.hash));
    expect(runs.every((r) => hashes.has(r.hash))).toBe(true);
  });

  it("is built once per shape and reused", async () => {
    const first = await seedShape(CI_APP_SCALE.runs, { cache });
    let built = 0;
    const again = await seedShape(CI_APP_SCALE.runs, { cache, progress: () => built++ });
    expect(again.dir).toBe(first.dir);
    expect(built).toBe(0);
    const other = await seedShape({ runs: 2, entries: 20 }, { cache, progress: () => built++ });
    expect(other.dir).not.toBe(first.dir);
    expect(built).toBe(1);
  });

  it("starts its runs a chunk at a time: every run there once", async () => {
    const done: number[] = [];
    const seed = await seedShape(
      { runs: 5, entries: 20 },
      { cache, chunk: 2, progress: (runs) => done.push(runs) },
    );
    expect(done).toEqual([2, 4, 5]);
    const runs = await createHistory(nodeRunStore(seed.dir)).runs();
    expect(runs.map((r) => r.run).sort()).toEqual(
      ["scale-0", "scale-1", "scale-2", "scale-3", "scale-4"].sort(),
    );
  });
});

// The port suites of the conformance entry, run against the Node adapters of the `./node` entry.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { clockSuite, runLockSuite, runStoreSuite } from "../../src/conformance/index.ts";
import { abandonLease, leaseRunLock, nodeClock, nodeRunStore } from "../../src/node/index.ts";

const roots: string[] = [];
const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-node-"));
  roots.push(dir);
  return dir;
};
afterEach(async () => {
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true });
});

describe("run store port: nodeRunStore", () => {
  for (const test of runStoreSuite.tests) {
    it(test.name, async () => test.run({ runStore: nodeRunStore(await tempDir()) }));
  }

  it("has append, which writes through to the file on disk", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    expect(store.append).toBeTypeOf("function");
    await store.append?.("/runs/r1/log/a.jsonl", new TextEncoder().encode("x\n"));
    await store.append?.("/runs/r1/log/a.jsonl", new TextEncoder().encode("y\n"));
    expect(await readFile(join(dir, "runs/r1/log/a.jsonl"), "utf8")).toBe("x\ny\n");
  });

  it("refuses paths that leave its folder", async () => {
    const store = nodeRunStore(await tempDir());
    await expect(store.append?.("/../escape.txt", new Uint8Array())).rejects.toThrow();
  });
});

describe("clock port: nodeClock", () => {
  for (const test of clockSuite.tests) {
    it(test.name, () => {
      const clock = nodeClock();
      return test.run({
        clock,
        advance: (ms) => new Promise((resolve) => setTimeout(resolve, ms + 5)),
      });
    });
  }

  it("arms alarms further away than setTimeout's 24.8-day limit without firing early", () => {
    const clock = nodeClock();
    let fired = false;
    const off = clock.onAlarm(() => {
      fired = true;
    });
    clock.setAlarm(clock.now() + 40 * 24 * 3600 * 1000);
    return new Promise<void>((resolve) =>
      setTimeout(() => {
        expect(fired).toBe(false);
        clock.setAlarm(undefined);
        off();
        resolve();
      }, 20),
    );
  });
});

describe("run lock port: leaseRunLock", () => {
  const ttl = 60;
  for (const test of runLockSuite.tests) {
    it(test.name, async () => {
      const dir = await tempDir();
      await test.run({
        ttl,
        lock: () => leaseRunLock(nodeRunStore(dir), { ttl }),
        abandon: async (lease) => abandonLease(lease),
        wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
      });
    });
  }
});

// The port suites of the conformance entry, run against the Node adapters of the `./node` entry.

import { writeFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { NodeFilesApi } from "@statewalker/webrun-files-node";
import { afterEach, describe, expect, it } from "vitest";
import { type RunLockSubject, runLockSuite, runStoreSuite } from "../../src/conformance/index.ts";
import type { RunLease } from "../../src/core/index.ts";
import { abandonLease, leaseRunLock, nodeRunStore, readLease } from "../../src/node/index.ts";

const roots: string[] = [];
const tempDir = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-node-"));
  roots.push(dir);
  return dir;
};
afterEach(async () => {
  for (const dir of roots.splice(0)) await rm(dir, { recursive: true, force: true, maxRetries: 5 });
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

  it("writes atomically through a hidden temporary file, making the folder when missing", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    const bytes = (text: string) => [new TextEncoder().encode(text)];
    await store.files.write("/runs/r1/instances/root/data/a/b.txt", bytes("one"));
    await store.files.write("/runs/r1/instances/root/data/a/b.txt", bytes("two"));
    expect(await readFile(join(dir, "runs/r1/instances/root/data/a/b.txt"), "utf8")).toBe("two");
    const names: string[] = [];
    for await (const e of store.files.list("/runs/r1/instances/root/data/a")) names.push(e.name);
    expect(names).toEqual(["b.txt"]);
    expect(await readdir(join(dir, "runs/r1/instances/root/data/a"))).toEqual(["b.txt"]);
    // A failed write leaves the old file and no temporary file behind.
    const failing = (async function* () {
      yield new TextEncoder().encode("par");
      throw new Error("the source failed");
    })();
    await expect(
      store.files.write("/runs/r1/instances/root/data/a/b.txt", failing),
    ).rejects.toThrow();
    expect(await readFile(join(dir, "runs/r1/instances/root/data/a/b.txt"), "utf8")).toBe("two");
    expect(await readdir(join(dir, "runs/r1/instances/root/data/a"))).toEqual(["b.txt"]);
    await expect(store.files.write("/../escape.txt", bytes("x"))).rejects.toThrow();
  });

  it("appends to a file replaced or removed meanwhile, never to the old one", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    const text = (t: string) => new TextEncoder().encode(t);
    await store.append?.("/runs/r1/log/a.jsonl", text("1\n"));
    await store.files.write("/runs/r1/log/a.jsonl", [text("rewritten\n")]);
    await store.append?.("/runs/r1/log/a.jsonl", text("2\n"));
    expect(await readFile(join(dir, "runs/r1/log/a.jsonl"), "utf8")).toBe("rewritten\n2\n");
    await store.files.remove("/runs/r1");
    await store.append?.("/runs/r1/log/a.jsonl", text("3\n"));
    expect(await readFile(join(dir, "runs/r1/log/a.jsonl"), "utf8")).toBe("3\n");
    const files = store.files as unknown as { move(a: string, b: string): Promise<boolean> };
    await files.move("/runs/r1/log/a.jsonl", "/runs/r1/log/b.jsonl");
    await store.append?.("/runs/r1/log/a.jsonl", text("4\n"));
    expect(await readFile(join(dir, "runs/r1/log/a.jsonl"), "utf8")).toBe("4\n");
    expect(await readFile(join(dir, "runs/r1/log/b.jsonl"), "utf8")).toBe("3\n");
  });

  it("two stores over one folder write at once without taking each other's temporaries", async () => {
    // Merge gate pass 3 of statewalker-fsm#167: temporary names were pid + counter, the same in
    // two stores of one process; a writer then removed the other's temporary file.
    const dir = await tempDir();
    const [a, b] = [nodeRunStore(dir), nodeRunStore(dir)];
    const big = (async function* () {
      for (let i = 0; i < 4; i++) {
        yield new Uint8Array(20_000).fill(97);
        await new Promise((r) => setTimeout(r, 2));
      }
    })();
    // A's temporary file exists while it streams; B writes then.
    const writingBig = a.files.write("/d/big", big);
    await new Promise((r) => setTimeout(r, 4));
    await b.files.write("/d/small", [new TextEncoder().encode("abc")]);
    await b.files.write("/d/other", [new TextEncoder().encode("xyz")]);
    await writingBig;
    expect((await readFile(join(dir, "d/big"))).length).toBe(80_000);
    expect(await readFile(join(dir, "d/small"), "utf8")).toBe("abc");
    expect((await readdir(join(dir, "d"))).sort()).toEqual(["big", "other", "small"]);
  });

  it("lists a folder as the Node FilesApi does: kinds, sizes, times, temporaries hidden", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    const bytes = (text: string) => [new TextEncoder().encode(text)];
    await store.files.write("/index/runs/b.json", bytes("bb"));
    await store.files.write("/index/runs/a.json", bytes("a"));
    await store.files.write("/index/runs/sub/c.json", bytes("ccc"));
    await writeFile(join(dir, "index/runs/.webrun-tmp-0123456789abcdef"), "x");
    const base = new NodeFilesApi({ rootDir: dir });
    for (const options of [undefined, { recursive: true }]) {
      const listed = async (files: typeof base | typeof store.files) => {
        const out: unknown[] = [];
        for await (const e of files.list("/index", options)) out.push(e);
        return out;
      };
      expect(await listed(store.files)).toEqual(await listed(base));
    }
    const none: unknown[] = [];
    for await (const e of store.files.list("/missing")) none.push(e);
    expect(none).toEqual([]);
  });

  it("lists thousands of entries without a thread-pool round trip each (statewalker-fsm#256)", async () => {
    // The explorer lists the run index on every ask: 10,000 entries took 300-450 ms, stat by stat.
    const dir = await tempDir();
    const folder = join(dir, "index/runs");
    await mkdir(folder, { recursive: true });
    for (let i = 0; i < 3_000; i++) writeFileSync(join(folder, `r${i}.json`), "{}");
    // Turns of the event loop while listing: one per entry when each is stated asynchronously.
    const turns = async (files: { list(path: string): AsyncIterable<unknown> }) => {
      let count = 0;
      let listing = true;
      const tick = () => {
        count++;
        if (listing) setImmediate(tick);
      };
      setImmediate(tick);
      let n = 0;
      for await (const _ of files.list("/index/runs")) n++;
      listing = false;
      expect(n).toBe(3_000);
      return count;
    };
    expect(await turns(new NodeFilesApi({ rootDir: dir }))).toBeGreaterThan(1_000);
    expect(await turns(nodeRunStore(dir).files)).toBeLessThan(30);
  });

  it("states a listed file only when its size or time is read (statewalker-fsm#247)", async () => {
    // A log's chunks are listed for their names: 11,110 instances' logs stated each chunk.
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    await store.files.write("/log/a.jsonl", [new TextEncoder().encode("{}\n")]);
    const listed: Array<{ name: string; size?: number }> = [];
    for await (const info of store.files.list("/log")) listed.push(info);
    await rm(join(dir, "log/a.jsonl"));
    expect(listed.map((i) => i.name)).toEqual(["a.jsonl"]);
    expect(listed[0].size).toBeUndefined();
  });

  it("reads as the Node FilesApi does: ranges, missing files, folders, large files", async () => {
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    const base = new NodeFilesApi({ rootDir: dir });
    await store.files.write("/a/small.json", [new TextEncoder().encode("0123456789")]);
    await store.files.write("/a/large.bin", [new Uint8Array(200_000).map((_, i) => i % 251)]);
    const bytes = async (
      files: typeof base | typeof store.files,
      path: string,
      options?: object,
    ) => {
      const chunks: Uint8Array[] = [];
      for await (const chunk of files.read(path, options)) chunks.push(chunk);
      return Buffer.concat(chunks);
    };
    for (const path of ["/a/small.json", "/a/large.bin", "/a/missing", "/a", "/../escape"]) {
      for (const options of [
        undefined,
        { start: 3 },
        { start: 2, length: 5 },
        { start: 400_000 },
      ]) {
        expect(await bytes(store.files, path, options).catch(() => "threw")).toEqual(
          await bytes(base, path, options).catch(() => "threw"),
        );
      }
      expect(await store.files.exists(path).catch(() => "threw")).toEqual(
        await base.exists(path).catch(() => "threw"),
      );
    }
  });

  it("reads small files without a thread-pool round trip each (statewalker-fsm#256)", async () => {
    // The run index's first read: 10,000 small entries took 3.7 s, read by read.
    const dir = await tempDir();
    const store = nodeRunStore(dir);
    for (let i = 0; i < 300; i++) writeFileSync(join(dir, `r${i}.json`), "{}");
    let count = 0;
    let reading = true;
    const tick = () => {
      count++;
      if (reading) setImmediate(tick);
    };
    setImmediate(tick);
    for (let i = 0; i < 300; i++) {
      expect(await store.files.exists(`/r${i}.json`)).toBe(true);
      for await (const chunk of store.files.read(`/r${i}.json`)) expect(chunk.length).toBe(2);
    }
    reading = false;
    expect(count).toBeLessThan(30);
  });

  it("refuses paths that leave its folder", async () => {
    const store = nodeRunStore(await tempDir());
    await expect(store.append?.("/../escape.txt", new Uint8Array())).rejects.toThrow();
  });
});

/** Blocks the event loop for `ms`, as a loaded runner does to a timer. */
const stall = (ms: number) => {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    // the event loop is blocked
  }
};

/**
 * The leases of `dir` as the port suite's subject, on a clock of their own (`LeaseOptions.now`),
 * so a scenario judges the lease, never how late the runner's timers are (statewalker-fsm#497).
 * The clock moves only in `wait(ms)`, by at most `ttl / 2` at a time, a step a renewal covers;
 * after each step the wait ends on the lock's own events, not on wall time: every live lease has
 * written its renewal, and every abandoned one past its renewal margin has said it lost the lease
 * (`onLost`, from its renewal timer). `late` blocks the event loop for that long in each wait, as a
 * loaded runner makes the renewal timers late.
 */
function leaseSubject(dir: string, ttl: number, late = 0): RunLockSubject {
  const store = nodeRunStore(dir);
  let clock = Date.now();
  const now = () => clock;
  type Tracked = { run: string; abandoned: boolean; lost: boolean; released: boolean };
  const tracked = new Map<RunLease, Tracked>();
  const pause = () => new Promise((resolve) => setTimeout(resolve, 2));
  const expiresAt = async (run: string) => (await readLease(store, run))?.expiresAt ?? 0;
  /** Waits until every lease has answered the clock's step. */
  const settle = async () => {
    for (const t of tracked.values()) {
      if (t.lost || t.released) continue;
      if (t.abandoned) {
        if (clock < (await expiresAt(t.run)) - ttl / 4) continue;
        while (!t.lost) await pause();
        continue;
      }
      while (!t.lost && (await expiresAt(t.run)) < clock + ttl) await pause();
    }
  };
  return {
    ttl,
    lock: () => {
      const lock = leaseRunLock(store, { ttl, now });
      return {
        async acquire(run) {
          const lease = await lock.acquire(run);
          if (!lease) return lease;
          const t: Tracked = { run, abandoned: false, lost: false, released: false };
          tracked.set(lease, t);
          lease.onLost(() => {
            t.lost = true;
          });
          const release = lease.release.bind(lease);
          lease.release = () => {
            t.released = true;
            return release();
          };
          return lease;
        },
      };
    },
    abandon: async (lease) => {
      abandonLease(lease);
      const t = tracked.get(lease);
      if (t) t.abandoned = true;
    },
    wait: async (ms) => {
      if (late) stall(late);
      for (let left = ms; left > 0; left -= ttl / 2) {
        clock += Math.min(ttl / 2, left);
        await settle();
      }
    },
  };
}

describe("run lock port: leaseRunLock", () => {
  const ttl = 300;
  for (const test of runLockSuite.tests) {
    it(test.name, async () => test.run(leaseSubject(await tempDir(), ttl)));
  }
});

describe("run lock port: leaseRunLock on a runner whose timers run late (statewalker-fsm#497)", () => {
  // Later than a renewal's margin (ttl / 4): the scenarios must not judge the lease by how late
  // the runner's timers are.
  const ttl = 300;
  for (const test of runLockSuite.tests) {
    it(test.name, async () => test.run(leaseSubject(await tempDir(), ttl, ttl)));
  }
});

describe("run lock port: leaseRunLock on a runner that stalls (statewalker-fsm#196)", () => {
  // A slow CI runner stalls the event loop for longer than a renewal's margin. A scenario judges
  // the old holder, not the new one: a stall after its waits must not make it fail.
  const ttl = 600;
  const abandoned = runLockSuite.tests.filter((test) => test.name.includes("abandoned lease"));
  it("has the abandoned-lease scenario", () => expect(abandoned).toHaveLength(1));
  for (const test of abandoned) {
    it(test.name, async () => {
      const dir = await tempDir();
      await test.run({
        ttl,
        lock: () => leaseRunLock(nodeRunStore(dir), { ttl }),
        abandon: async (lease) => abandonLease(lease),
        wait: async (ms) => {
          await new Promise((resolve) => setTimeout(resolve, ms));
          stall(ttl);
        },
      });
    });
  }
});

describe("leaseRunLock on disk", () => {
  const ttl = 300;
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it("never shows a half-written lease: one being created is held, not expired", async () => {
    const dir = await tempDir();
    await mkdir(join(dir, "locks"), { recursive: true });
    // What another host's create would leave visible between creating the file and writing it.
    await writeFile(join(dir, "locks/r1.lease"), "");
    const lock = leaseRunLock(nodeRunStore(dir), { ttl });
    expect(await lock.acquire("r1")).toBeUndefined();
    await sleep(ttl * 1.5);
    const lease = await lock.acquire("r1");
    expect(lease?.held).toBe(true);
    await lease?.release();
  });

  it("writes the lease whole, with its ttl", async () => {
    const dir = await tempDir();
    const lease = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    const record = JSON.parse(await readFile(join(dir, "locks/r1.lease"), "utf8"));
    expect(record).toMatchObject({ version: 1, run: "r1", ttl, pid: process.pid });
    expect(record.expiresAt - record.acquiredAt).toBeGreaterThanOrEqual(ttl);
    await lease?.release();
    expect((await readdir(join(dir, "locks"))).length).toBe(0);
  });

  it("does not take a run while a takeover of it is under way (a fresh tombstone)", async () => {
    const dir = await tempDir();
    await mkdir(join(dir, "locks"), { recursive: true });
    // Another host renamed the run's lease away and is putting it back, or taking it over.
    await writeFile(join(dir, "locks/r1.lease.0000.expired"), "{}");
    const lock = leaseRunLock(nodeRunStore(dir), { ttl });
    expect(await lock.acquire("r1")).toBeUndefined();
    expect(await readdir(join(dir, "locks"))).toEqual(["r1.lease.0000.expired"]);
    await sleep(ttl * 1.5);
    const lease = await lock.acquire("r1");
    expect(lease?.held).toBe(true);
    await lease?.release();
  });

  it("a lease past its expiry is not held, even before its renewal timer runs", async () => {
    const dir = await tempDir();
    const lease = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    let lost = 0;
    lease?.onLost(() => lost++);
    // Block the event loop past the expiry: the renewal timer cannot run.
    const until = Date.now() + ttl * 1.2;
    while (Date.now() < until) {}
    expect(lease?.held).toBe(false);
    expect(lost).toBe(1);
  });

  it("a host releasing a lease it lost to a stall removes it while it is still its own, so another host takes the run at once", async () => {
    const dir = await tempDir();
    // The lock's clock, moved on by the test: the window between the renewal margin and the
    // expiry is then the lease's own (seconds long), not the wall-clock ms a busy-wait leaves
    // to the release on a loaded runner (#378).
    const long = 30_000;
    let skew = 0;
    const now = () => Date.now() + skew;
    const lease = await leaseRunLock(nodeRunStore(dir), { ttl: long, now }).acquire("r1");
    // A stall past the renewal margin, short of the expiry: the lease is lost, not yet expired.
    skew = long * 0.85;
    expect(lease?.held).toBe(false);
    await lease?.release();
    expect(await readdir(join(dir, "locks"))).toEqual([]);
    const next = await leaseRunLock(nodeRunStore(dir), { ttl: long, now }).acquire("r1");
    expect(next?.held).toBe(true);
    await next?.release();
  });

  it("releasing a lease past its expiry leaves the file for a takeover, never racing one", async () => {
    const dir = await tempDir();
    const lease = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    const until = Date.now() + ttl * 1.2;
    while (Date.now() < until) {}
    await lease?.release();
    // Expired, it locks nobody out: the next acquire takes it over through a tombstone.
    expect(await readdir(join(dir, "locks"))).toEqual(["r1.lease"]);
    const next = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    expect(next?.held).toBe(true);
    await next?.release();
  });

  it("releasing a lost lease leaves another host's lease alone", async () => {
    const dir = await tempDir();
    const lease = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    const until = Date.now() + ttl * 1.2;
    while (Date.now() < until) {}
    expect(lease?.held).toBe(false);
    const other = await leaseRunLock(nodeRunStore(dir), { ttl }).acquire("r1");
    expect(other?.held).toBe(true);
    await lease?.release();
    expect(await readdir(join(dir, "locks"))).toEqual(["r1.lease"]);
    await other?.release();
  });
});

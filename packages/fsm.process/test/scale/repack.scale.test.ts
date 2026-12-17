// Repacking run repositories (statewalker-fsm#414) within one Durable Object event. A running
// run's repository is repacked every `REPACK_EVERY` commits (one event's slice, `EVENT_SLICE`),
// admitted by the pacer at `repackCost` commits (its objects: a slice's are a whole slice). Measured on
// slices of the harness's longest visits (`SHAPE_WRITES_PER_VISIT` files each, random bytes: the
// worst case for compression and deltas) under the Durable Object memory profile: each repack's
// CPU against its commits' and an event's 30 s, a later repack against the first (it must not
// grow with the history), and the memory a repack retains after three slices (bounded by the
// profile and the slice, not the history). On demand (`pnpm test:scale`): 3,000 commits.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import { afterAll, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { SHAPE_WRITES_PER_VISIT } from "../../src/core/index.ts";
import { DURABLE_OBJECT_MEMORY_PROFILE, EVENT_SLICE } from "../../src/durable-object/index.ts";
import { REPACK_EVERY, REPACK_MAX_OBJECTS, repackCost } from "../../src/history/index.ts";
import { nodeRunStore } from "../../src/node/index.ts";

const MiB = 1024 * 1024;
/** CPU of one Durable Object event (workerd's default limit). */
const EVENT_CPU_MS = 30_000;
const ROUNDS = 2;
const FILE_SIZE = 1024;
/**
 * What a repack may retain at its peak: the profile's delta window and cache (24 MiB) at most;
 * 9.6-12.2 MB measured after three slices (the slice's objects are listed, never the history).
 */
const MEMORY_BUDGET = 32 * MiB;

setFlagsFromString("--expose-gc");
const gc = runInNewContext("gc") as () => void;
const retained = () => {
  gc();
  const usage = process.memoryUsage();
  return usage.heapUsed + usage.arrayBuffers;
};
const cpuMs = () => {
  const { user, system } = process.cpuUsage();
  return (user + system) / 1000;
};

/** `size` pseudo-random bytes (xorshift32). */
function randomBytes(seed: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  const words = new Uint32Array(out.buffer, 0, size >>> 2);
  let x = (seed * 2 + 1) >>> 0;
  for (let i = 0; i < words.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x >>> 0;
  }
  return out;
}

let root = "";
afterAll(async () => {
  if (root) await rm(root, { recursive: true, force: true });
});

it("repacks a slice's commits within the CPU of the commits it is counted as, not growing with the history, retaining no pack", async () => {
  expect(REPACK_EVERY).toBe(EVENT_SLICE.commits);
  root = await mkdtemp(join(tmpdir(), "fsm-repack-scale-"));
  const store = nodeRunStore(root);
  // Sampled at each store call: a repack's reads and writes.
  let probe = () => {};
  const files = new Proxy(store.files, {
    get(target, key, receiver) {
      const value = Reflect.get(target, key, receiver);
      if (typeof value !== "function") return value;
      return (...args: unknown[]) => {
        probe();
        return value.apply(target, args);
      };
    },
  });
  const repo = await webrunVcs({
    reflog: false,
    memory: DURABLE_OBJECT_MEMORY_PROFILE.vcs,
  }).open(files, "/runs/r1");
  const rounds: Array<{ commitsMs: number; repackMs: number; objects: number }> = [];
  let i = 0;
  /** A slice's commits: their CPU. */
  const slice = async () => {
    const began = cpuMs();
    for (let c = 0; c < REPACK_EVERY; c++, i++) {
      const paths: string[] = [];
      for (let f = 0; f < SHAPE_WRITES_PER_VISIT; f++) {
        const path = `instances/root/data/f${f}.bin`;
        await files.write(`/runs/r1/${path}`, [randomBytes(i * 64 + f, FILE_SIZE)]);
        paths.push(path);
      }
      await repo.commit({ paths, message: `visit ${i}`, time: Date.UTC(2026, 0, 1) + i });
    }
    return cpuMs() - began;
  };
  for (let round = 0; round < ROUNDS; round++) {
    const commitsMs = await slice();
    const start = cpuMs();
    const stats = await repo.repack?.();
    rounds.push({ commitsMs, repackMs: cpuMs() - start, objects: stats?.objects ?? 0 });
  }
  // The memory of one more, sampled (a collection each time: not counted in its CPU).
  await slice();
  const base = retained();
  let peak = 0;
  let calls = 0;
  probe = () => {
    if (calls++ % 64 === 0) peak = Math.max(peak, retained() - base);
  };
  await repo.repack?.();
  probe = () => {};
  peak = Math.max(peak, retained() - base);
  process.stderr.write(`repack scale: ${JSON.stringify({ rounds, peak })}\n`);
  for (const r of rounds) {
    // a slice's loose objects: what one repack packs at most, at a whole slice's cost
    expect(r.objects).toBeGreaterThan(REPACK_EVERY * SHAPE_WRITES_PER_VISIT);
    expect(r.objects).toBeLessThanOrEqual(REPACK_MAX_OBJECTS);
    expect(repackCost(r.objects)).toBeLessThanOrEqual(REPACK_EVERY);
    // counted as repackCost(objects) commits: it takes less than they would (75% here)
    expect(r.repackMs).toBeLessThan((r.commitsMs * repackCost(r.objects)) / REPACK_EVERY);
    // within an event (absolute times vary by machine: 9.3-15.1 s measured)
    expect(r.repackMs).toBeLessThan(EVENT_CPU_MS);
  }
  expect(peak).toBeLessThan(MEMORY_BUDGET);
  expect(rounds[ROUNDS - 1].repackMs).toBeLessThan(rounds[0].repackMs * 1.5);
}, 1_800_000);

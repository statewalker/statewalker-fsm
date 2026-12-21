// A run larger than a Durable Object's memory on workerd-runs (statewalker/statewalker-fsm#426),
// run only explicitly: `pnpm test:scale`. The run's repository holds incompressible files under
// the 1 MiB LFS threshold (its pack) and LFS objects above it, more than an object may hold
// (128 MB). Restart from here copies it into another run object, streamed (#419, #425).
//
// Prints the restart's wall time and, above their level before:
// - the isolate's peak JavaScript heap, asserted within BOUND;
// - the heap with its ArrayBuffers' backing stores at their peak, asserted under an object's
//   128 MB (OBJECT): it counts stores already freed but not yet collected;
// - the backing stores still live after the restart, once a full collection has run, asserted
//   within LIVE_BOUND (#452: the pack window cache kept 64 KiB views of 256 KiB run store
//   extents, four times the bytes it counted, and so grew with the run's pack);
// - the workerd process's resident memory. Not asserted: it holds both objects, their SQLite and
//   workerd's own memory outside the isolate. A body streamed between two objects alone, without
//   our code, leaves it 50 to 100 MiB higher after a full collection (#452).
// One local process holds every object: both objects' share, an upper bound of either's.
//
// Archive and reload (#451) run on the same run, in the run's object: to the host's archive store
// in the object's own storage (the apps' local default), and to a local R2 bucket (`ARCHIVE`).
// Each prints its wall time and the same samples, asserted within the same bounds. So do Restart
// from here of the run archived, and the archive of that alternative (#458).
// `FSM_LARGE_RUN_FILES` and `FSM_LARGE_RUN_LFS` (counts) give another run.
import { cp, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connectEngineApi } from "@statewalker/fsm.process";
import { connectChannels, nodeRunStore, webSocketTransport } from "@statewalker/fsm.process/node";
import { type Browser, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import {
  liveHeap,
  sampleHeap,
} from "../../../../packages/fsm.process/test/scale/sweep/inspector.ts";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../../build.mjs";
import { freePort, sampleRss } from "./measure-workerd.ts";
import { type Seed, seedShape } from "./seed.ts";
import { removeSeededApp, seededApp, startSeededRuntime } from "./seeded-runtime.ts";

const MiB = 1024 * 1024;
/** Incompressible files under the LFS threshold, never delta-searched: 100 MiB packed. */
const FILES = Number(process.env.FSM_LARGE_RUN_FILES ?? 160);
const FILE_SIZE = 640 * 1024;
/** LFS objects: 48 MiB beside the pack. */
const LFS_FILES = Number(process.env.FSM_LARGE_RUN_LFS ?? 8);
const LFS_SIZE = 6 * MiB;
/** What the restart may add to the isolate's peak heap, above its level before. */
const BOUND = 64 * MiB;
/** An object's memory on Cloudflare (128 MB): the peak of the heap with its backing stores. */
const OBJECT = 128 * 1000 * 1000;
/**
 * The backing stores the restart may leave live: the pack window cache's limit (webrun-vcs keeps
 * 32 MiB of pack windows across every pack an isolate opens), the one cache kept after a restart.
 */
const LIVE_BOUND = 32 * MiB;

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

/**
 * The harness's one-run seed, its run's repository grown by one commit of the large files: a copy
 * in a folder of its own (the cached seed stays as it is).
 */
async function largeSeed(): Promise<Seed> {
  const base = await seedShape({});
  const dir = await mkdtemp(join(tmpdir(), "fsm-large-run-"));
  await cp(base.dir, dir, { recursive: true });
  const store = nodeRunStore(dir);
  let run = "";
  for await (const entry of store.files.list("/runs")) {
    if (entry.kind === "directory") run = entry.name;
  }
  if (!run) throw new Error("the seed holds no run");
  const repo = await webrunVcs({ reflog: false }).open(store.files, `/runs/${run}`);
  const paths: string[] = [];
  const add = async (path: string, bytes: Uint8Array) => {
    await store.files.write(`/runs/${run}/${path}`, [bytes]);
    paths.push(path);
  };
  for (let i = 0; i < FILES; i++) {
    const path = `instances/root/data/large/${String(i).padStart(3, "0")}.bin`;
    await add(path, randomBytes(i, FILE_SIZE));
  }
  for (let i = 0; i < LFS_FILES; i++) {
    await add(`instances/root/data/lfs/${i}.bin`, randomBytes(1000 + i, LFS_SIZE));
  }
  await repo.commit({ paths, message: "large files", time: Date.UTC(2026, 0, 1) });
  return { ...base, dir };
}

let browser: Browser;
let built: string;
let seed: Seed;

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-large-run-app-"));
  await build({ outdir: built });
  browser = await chromium.launch();
  seed = await largeSeed();
});

afterAll(async () => {
  await browser?.close();
  await rm(built, { recursive: true, force: true });
  if (seed) await rm(seed.dir, { recursive: true, force: true });
});

const mib = (bytes: number) => (bytes / MiB).toFixed(1);
const runSize = () => `${mib(FILES * FILE_SIZE)} MiB pack + ${mib(LFS_FILES * LFS_SIZE)} MiB LFS`;

/** The engine API of the seeded app on workerd-runs, over its directory's WebSocket. */
async function seededApi(options: { archiveBucket?: boolean } = {}) {
  const app = await seededApp(built, seed);
  const inspectorPort = await freePort();
  const runtime = await startSeededRuntime("workerd-runs", app, seed, browser, {
    inspectorPort,
    ...options,
  });
  const url = new URL("connect", runtime.url);
  url.protocol = "ws:";
  const socket = new WebSocket(url);
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
  });
  const connection = connectChannels(webSocketTransport(socket));
  const api = connectEngineApi(await connection.open("api"));
  return {
    api,
    inspectorPort,
    async close() {
      await connection.close();
      await runtime.close();
      await removeSeededApp(app);
    },
  };
}

/**
 * Runs `work` and measures it: its wall time, and above their level before, the isolate's peak
 * heap, with buffers, and workerd's resident memory. Prints a row; resolves the heap above.
 */
async function measured<T>(inspectorPort: number, label: string, work: () => Promise<T>) {
  // The isolate's level before (one sampler at a time: two on one isolate get no answers).
  const idle = await sampleHeap(inspectorPort, /^core:user:/);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const before = await idle.stop();
  const liveBefore = await liveHeap(inspectorPort, /^core:user:/);
  const heap = await sampleHeap(inspectorPort, /^core:user:/);
  const rss = sampleRss();
  const begin = performance.now();
  const result = await work();
  const ms = performance.now() - begin;
  const resident = rss.stop();
  const { peakBytes, peakWithBuffersBytes, samples } = await heap.stop();
  const live = await liveHeap(inspectorPort, /^core:user:/);
  const liveAbove = live.backingStoreBytes - liveBefore.backingStoreBytes;
  const heapAbove = peakBytes - before.peakBytes;
  const buffersAbove = peakWithBuffersBytes - before.peakWithBuffersBytes;
  console.log(
    `| ${label} | workerd-runs | ${runSize()} | ` +
      `${Math.round(ms)} ms | heap ${mib(before.peakBytes)} MiB, peak +${mib(heapAbove)} MiB | ` +
      `with buffers peak +${mib(buffersAbove)} MiB (${samples} samples) | ` +
      `backing stores live after +${mib(liveAbove)} MiB | ` +
      `workerd RSS ${mib(resident.base)} MiB, peak +${mib(resident.above)} MiB |`,
  );
  return { result, heapAbove, withBuffers: peakWithBuffersBytes, liveAbove };
}

describe("a run larger than an object's memory, on workerd-runs", () => {
  for (const store of ["object", "r2"] as const) {
    it(`archives the run and reloads it (${store === "r2" ? "a local R2 bucket" : "the object's own storage"}), its heap and backing stores bounded`, async () => {
      const host = await seededApi({ archiveBucket: store === "r2" });
      try {
        const [original] = await host.api.runs();
        expect(original?.status).not.toBe("running");
        const before = (await host.api.history(original.run)).entries.length;
        const archive = await measured(host.inspectorPort, `archive (${store})`, () =>
          host.api.archive(original.run),
        );
        // The bundle holds the pack, and the LFS objects lie beside it: at least the pack's size.
        expect(archive.result.archived?.bytes).toBeGreaterThan(FILES * FILE_SIZE);
        const reload = await measured(host.inspectorPort, `reload (${store})`, () =>
          host.api.reload(original.run),
        );
        expect(reload.result.archived).toBeUndefined();
        expect((await host.api.history(original.run)).entries.length).toBe(before);
        for (const step of [archive, reload]) {
          expect(step.heapAbove).toBeLessThan(BOUND);
          expect(step.withBuffers).toBeLessThan(OBJECT);
          expect(step.liveAbove).toBeLessThan(LIVE_BOUND);
        }
      } finally {
        await host.close();
      }
    });
  }

  it("restarts from here of the archived run, then archives the alternative, its heap and backing stores bounded", async () => {
    // statewalker/statewalker-fsm#458: the original's object serves the archived bundle as the
    // copy (the run stays archived); the alternative archives as its branch alone, with the
    // history it shares: a repository of its own.
    const host = await seededApi();
    try {
      const [original] = await host.api.runs();
      expect(original?.stamp).toBeTruthy();
      await host.api.archive(original.run);
      const restart = await measured(host.inspectorPort, "restart (archived)", () =>
        host.api.restartFrom(original.run, {
          at: original.stamp as string,
          runId: "restarted",
          paused: true,
        }),
      );
      expect(restart.result.alternativeOf?.run).toBe(original.run);
      expect((await host.api.run(original.run)).archived).toBeDefined();
      // Ended for its archive: cancelled when the point left it running.
      if ((await host.api.run("restarted")).status === "running") {
        await host.api.cancel("restarted");
      }
      expect((await host.api.run("restarted")).status).not.toBe("running");
      const entries = (await host.api.history("restarted")).entries.length;
      const archive = await measured(host.inspectorPort, "archive (alternative)", () =>
        host.api.archive("restarted"),
      );
      // Its branch reaches the original's commits up to the point (before the large files'
      // commit, which has no stamp), and the LFS objects of the repository it shared go beside
      // it. It reloads alone, its history as before.
      expect(archive.result.archived?.bytes).toBeGreaterThan(0);
      const reloaded = await host.api.reload("restarted");
      expect(reloaded.archived).toBeUndefined();
      expect((await host.api.history("restarted")).entries.length).toBe(entries);
      for (const step of [restart, archive]) {
        expect(step.heapAbove).toBeLessThan(BOUND);
        expect(step.withBuffers).toBeLessThan(OBJECT);
        expect(step.liveAbove).toBeLessThan(LIVE_BOUND);
      }
    } finally {
      await host.close();
    }
  });

  it("restarts from here into another object, its heap and backing stores bounded", async () => {
    const app = await seededApp(built, seed);
    const inspectorPort = await freePort();
    const runtime = await startSeededRuntime("workerd-runs", app, seed, browser, { inspectorPort });
    const url = new URL("connect", runtime.url);
    url.protocol = "ws:";
    const socket = new WebSocket(url);
    await new Promise<void>((resolve, reject) => {
      socket.once("open", () => resolve());
      socket.once("error", reject);
    });
    const connection = connectChannels(webSocketTransport(socket));
    try {
      const api = connectEngineApi(await connection.open("api"));
      const [original] = await api.runs();
      expect(original?.stamp).toBeTruthy();
      // The isolate's level before (one sampler at a time: two on one isolate get no answers).
      const idle = await sampleHeap(inspectorPort, /^core:user:/);
      await new Promise((resolve) => setTimeout(resolve, 500));
      const before = await idle.stop();
      const liveBefore = await liveHeap(inspectorPort, /^core:user:/);
      const heap = await sampleHeap(inspectorPort, /^core:user:/);
      const rss = sampleRss();
      const begin = performance.now();
      const alt = await api.restartFrom(original.run, {
        at: original.stamp as string,
        runId: "restarted",
        paused: true,
      });
      const ms = performance.now() - begin;
      const resident = rss.stop();
      const { peakBytes, peakWithBuffersBytes, samples } = await heap.stop();
      expect(alt.alternativeOf?.run).toBe(original.run);
      const live = await liveHeap(inspectorPort, /^core:user:/);
      const liveAbove = live.backingStoreBytes - liveBefore.backingStoreBytes;
      const heapAbove = peakBytes - before.peakBytes;
      const buffersAbove = peakWithBuffersBytes - before.peakWithBuffersBytes;
      const mib = (bytes: number) => (bytes / MiB).toFixed(1);
      console.log(
        `| restart | workerd-runs | ${mib(FILES * FILE_SIZE)} MiB pack + ${mib(LFS_FILES * LFS_SIZE)} MiB LFS | ` +
          `${Math.round(ms)} ms | heap ${mib(before.peakBytes)} MiB, peak +${mib(heapAbove)} MiB | ` +
          `with buffers peak +${mib(buffersAbove)} MiB (${samples} samples) | ` +
          `backing stores live after +${mib(liveAbove)} MiB | ` +
          `workerd RSS ${mib(resident.base)} MiB, peak +${mib(resident.above)} MiB |`,
      );
      expect(heapAbove).toBeLessThan(BOUND);
      expect(peakWithBuffersBytes).toBeLessThan(OBJECT);
      expect(liveAbove).toBeLessThan(LIVE_BOUND);
    } finally {
      await connection.close();
      await runtime.close();
      await removeSeededApp(app);
    }
  });
});

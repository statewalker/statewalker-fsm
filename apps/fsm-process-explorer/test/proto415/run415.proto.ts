// statewalker-fsm#415 prototype "shallow" (throwaway): Restart from here across run objects, the
// bundle copy (today) against the shallow copy with lazy fetch, on the same seeded run, on
// workerd-runs (Miniflare, one local workerd). Env:
//   P415_SHAPE   "F,L,H": files of 640 KiB, LFS files of 6 MiB, versions (history length)
//   P415_MODES   "bundle,shallow" (default both)
//   P415_POINTS  "head,far" (default both)
//   P415_OUT     a JSON-lines file the rows are appended to
//   P415_EXTRA   "1": also the debugger's reads, an archive and an unreachable original
import { execFile } from "node:child_process";
import { appendFile, cp, mkdtemp, readdirSync, readFileSync } from "node:fs";
import { mkdtemp as mkdtempP, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { connectEngineApi } from "@statewalker/fsm.process";
import { connectChannels, nodeRunStore, webSocketTransport } from "@statewalker/fsm.process/node";
import { build as esbuild } from "esbuild";
import { Miniflare, Response as MfResponse } from "miniflare";
import { afterAll, beforeAll, it } from "vitest";
import { WebSocket } from "ws";
import {
  liveHeap,
  sampleHeap,
} from "../../../../packages/fsm.process/test/scale/sweep/inspector.ts";
import { encodeLibrary } from "../../src/library-file.ts";
import { freePort } from "../scale/measure-workerd.ts";
import { readBatches } from "../scale/store-transfer.ts";
import { FAR_AT, HEAD_AT, historyBytes, historySeed, MiB, type Shape, workingBytes } from "./seed415.ts";

void cp;
void mkdtemp;
const run = promisify(execFile);
const [F, L, H] = (process.env.P415_SHAPE ?? "6,1,1").split(",").map(Number);
const shape: Shape = { files: F, lfs: L, versions: H };
const MODES = (process.env.P415_MODES ?? "bundle,shallow").split(",");
const POINTS = (process.env.P415_POINTS ?? "head,far").split(",");
const OUT = process.env.P415_OUT ?? "/tmp/claude-0/s/388257914651/scratchpad/415/shallow-rows.jsonl";
const EXTRA = process.env.P415_EXTRA === "1";
const mib = (b: number) => Number((b / MiB).toFixed(2));

/** The resident memory of the workerd processes this process started (Linux /proc). */
function ownWorkerdRss(): number {
  let total = 0;
  const parentOf = (pid: string) => {
    try {
      const stat = readFileSync(`/proc/${pid}/stat`, "utf8");
      return stat.slice(stat.lastIndexOf(")") + 2).split(" ")[1];
    } catch {
      return "0";
    }
  };
  const mine = (pid: string) => {
    for (let p = pid, i = 0; p !== "0" && p !== "1" && i < 10; p = parentOf(p), i++) {
      if (p === String(process.pid)) return true;
    }
    return false;
  };
  for (const pid of readdirSync("/proc").filter((n) => /^\d+$/.test(n))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd")) continue;
      if (!mine(pid)) continue;
      const rss = /VmRSS:\s+(\d+) kB/.exec(readFileSync(`/proc/${pid}/status`, "utf8"));
      if (rss) total += Number(rss[1]) * 1024;
    } catch {
      // gone
    }
  }
  return total;
}
function sampleRss(everyMs = 10) {
  const base = ownWorkerdRss();
  let peak = base;
  const timer = setInterval(() => {
    peak = Math.max(peak, ownWorkerdRss());
  }, everyMs);
  return {
    stop() {
      clearInterval(timer);
      peak = Math.max(peak, ownWorkerdRss());
      return { base, above: peak - base };
    },
  };
}

let script: string;
let seedDir: string;
let assets: string;
let seeded: string;

/** A Miniflare of the host over the objects' folder `persist`. */
async function startHost(persist: string, bindings: Record<string, string>, inspectorPort?: number) {
  const mf = new Miniflare({
    name: "fsm-415",
    modules: [{ type: "ESModule", path: "host.js", contents: script }],
    compatibilityDate: "2025-09-01",
    durableObjects: {
      DIRECTORY: { className: "FsmDirectory", useSQLite: true },
      RUN: { className: "FsmRun", useSQLite: true },
    },
    durableObjectsPersist: persist,
    workerLoaders: { LOADER: {} },
    bindings,
    serviceBindings: {
      ASSETS: async () =>
        new MfResponse(readFileSync(join(assets, "library.json")), {
          headers: { "content-type": "application/json" },
        }),
    },
    ...(inspectorPort ? { inspectorPort } : {}),
  });
  const ready = await mf.ready;
  return { mf, url: `http://localhost:${ready.port}/` };
}

beforeAll(async () => {
  const begin = performance.now();
  const seed = await historySeed(shape);
  seedDir = seed.dir;
  assets = await mkdtempP(join(tmpdir(), "fsm-415-assets-"));
  await writeFile(join(assets, "library.json"), encodeLibrary(seed.bundles));
  script = (
    await esbuild({
      entryPoints: [fileURLToPath(new URL("./proto-host.ts", import.meta.url))],
      bundle: true,
      write: false,
      format: "esm",
      platform: "neutral",
      target: "es2022",
      conditions: ["source", "worker", "browser"],
      mainFields: ["module", "main"],
      external: ["cloudflare:*", "node:*"],
      logLevel: "error",
    })
  ).outputFiles[0].text;
  // Seeded once; each measurement runs on a copy of the objects' folder.
  seeded = await mkdtempP(join(tmpdir(), "fsm-415-seeded-"));
  const host = await startHost(seeded, {});
  for await (const batch of readBatches(nodeRunStore(seedDir).files, { bytes: 4 * MiB })) {
    const response = await fetch(new URL("__seed", host.url), {
      method: "POST",
      body: batch,
      headers: { connection: "close" },
    });
    if (!response.ok) throw new Error(`seed: ${response.status} ${await response.text()}`);
  }
  await host.mf.dispose();
  console.log(`seeded ${JSON.stringify(shape)} in ${Math.round(performance.now() - begin)} ms`);
}, 30 * 60_000);

afterAll(async () => {
  for (const d of [seedDir, assets, seeded]) if (d) await rm(d, { recursive: true, force: true });
});

async function connect(url: string) {
  const ws = new URL("connect", url);
  ws.protocol = "ws:";
  const socket = new WebSocket(ws);
  await new Promise<void>((resolve, reject) => {
    socket.once("open", () => resolve());
    socket.once("error", reject);
  });
  const connection = connectChannels(webSocketTransport(socket));
  const api = connectEngineApi(await connection.open("api"));
  return { api, close: () => connection.close() };
}

type Stats = {
  lazyFetches: number;
  lazyIds: number;
  lazyMs: number;
  lazyLog: Array<{ ids: number; first: string; ms: number; ok: boolean; error?: string }>;
  requests: Array<{ what: string; ms: number; bytes: number }>;
  reads: Array<{ kind: string; op: string; id: string; repo: string }>;
  between: Array<{ to: string; path: string; ms: number; bytes: number }>;
  databaseSize?: number;
  files: Record<string, { files: number; bytes: number }>;
};
async function stats(url: string, object: string, reset = false, trace = false): Promise<Stats> {
  const q = reset ? `?reset=1${trace ? "&trace=1" : ""}` : "";
  const response = await fetch(new URL(`__proto/stats/${object}${q}`, url));
  return (await response.json()) as Stats;
}

/** Summary of a stats window: between-object requests, their bytes, the longest. */
function summary(s: Stats) {
  const between = s.between.filter((r) => r.to === "scale-0");
  const reads: Record<string, number> = {};
  for (const r of s.reads) reads[`${r.kind}.${r.op}`] = (reads[`${r.kind}.${r.op}`] ?? 0) + 1;
  const kinds: Record<string, { n: number; bytes: number; maxMs: number }> = {};
  for (const r of between) {
    const k = r.path.split("/").slice(3, 5).join("/").replace(/^git\/.*/, "git");
    const row = (kinds[k] ??= { n: 0, bytes: 0, maxMs: 0 });
    row.n++;
    row.bytes += r.bytes;
    row.maxMs = Math.max(row.maxMs, r.ms);
  }
  return {
    subrequests: between.length,
    bytesBetween: between.reduce((a, r) => a + r.bytes, 0),
    longestSubrequestMs: Math.max(0, ...between.map((r) => r.ms)),
    byRoute: kinds,
    lazyFetches: s.lazyFetches,
    lazyIds: s.lazyIds,
    lazyMs: Math.round(s.lazyMs),
    lazyLog: s.lazyLog.slice(0, 40),
    reads,
  };
}

async function measured<T>(inspectorPort: number, work: () => Promise<T>) {
  const idle = await sampleHeap(inspectorPort, /^core:user:/);
  await new Promise((r) => setTimeout(r, 300));
  const before = await idle.stop();
  const liveBefore = await liveHeap(inspectorPort, /^core:user:/);
  const heap = await sampleHeap(inspectorPort, /^core:user:/);
  const rss = sampleRss();
  const begin = performance.now();
  let result: T | undefined;
  let error: unknown;
  try {
    result = await work();
  } catch (e) {
    error = e;
  }
  const ms = performance.now() - begin;
  const resident = rss.stop();
  const { peakBytes, peakWithBuffersBytes } = await heap.stop();
  const live = await liveHeap(inspectorPort, /^core:user:/);
  return {
    result,
    error: error ? String((error as Error).message ?? error) : undefined,
    ms: Math.round(ms),
    heapBeforeMiB: mib(before.peakBytes),
    heapPeakAboveMiB: mib(peakBytes - before.peakBytes),
    withBuffersPeakMiB: mib(peakWithBuffersBytes),
    withBuffersPeakAboveMiB: mib(peakWithBuffersBytes - before.peakWithBuffersBytes),
    liveBackingAboveMiB: mib(live.backingStoreBytes - liveBefore.backingStoreBytes),
    rssBaseMiB: mib(resident.base),
    rssPeakAboveMiB: mib(resident.above),
  };
}

function emit(row: Record<string, unknown>) {
  const line = JSON.stringify({ shape, workingMiB: mib(workingBytes(shape)), historyMiB: mib(historyBytes(shape)), ...row });
  console.log(line.length > 3000 ? `${line.slice(0, 3000)}…` : line);
  appendFile(OUT, `${line}\n`, () => {});
}

for (const mode of MODES) {
  for (const point of POINTS) {
    it(`restart ${mode} at ${point}`, async () => {
      const at = point === "head" ? HEAD_AT : FAR_AT;
      const persist = await mkdtempP(join(tmpdir(), "fsm-415-run-"));
      await run("cp", ["-R", `${seeded}/.`, persist]);
      const inspectorPort = await freePort();
      const host = await startHost(
        persist,
        {
          RESTART_MODE: mode,
          PREFETCH: process.env.P415_PREFETCH ?? "yes",
          WORKING: process.env.P415_WORKING ?? "all",
        },
        inspectorPort,
      );
      const client = await connect(host.url);
      try {
        const [original] = await client.api.runs();
        await stats(host.url, "alt", true, true);
        const restart = await measured(inspectorPort, () =>
          client.api.restartFrom(original.run, { at, runId: "alt", paused: true }),
        );
        const s = await stats(host.url, "alt", true, true);
        const altFiles = s.files;
        // What the restart read (traced): by kind, and the reads of the original's copy.
        const copyReads = s.reads.filter((r) => r.repo.includes("scale-0"));
        emit({
          step: "restart",
          mode,
          point,
          ...restart,
          result: undefined,
          ...summary(s),
          readsOfCopy: copyReads.length,
          distinctObjectsRead: new Set(copyReads.map((r) => r.id)).size,
          databaseSizeMiB: s.databaseSize ? mib(s.databaseSize) : undefined,
          altObjectFiles: altFiles,
          prefetch: process.env.P415_PREFETCH ?? "yes",
          working: process.env.P415_WORKING ?? "all",
        });
        if (process.env.P415_DUMP_READS) {
          await writeFile(
            `${process.env.P415_DUMP_READS}-${mode}-${point}.json`,
            JSON.stringify({ reads: s.reads, lazy: s.lazyLog, requests: s.requests }, null, 1),
          );
        }
        if (!EXTRA || restart.error) return;
        // 4. The original's object unreachable: a read the alternative's copy lacks (a restore at
        // a stamp before the branch point), and a second restart.
        if (mode === "shallow") {
          await fetch(new URL("__proto/down/alt?on=1", host.url));
          const out: Record<string, unknown> = {};
          const session = await client.api.attach("alt");
          for (const cursor of ["20260101T000000000Z-000000", HEAD_AT]) {
            try {
              const view = await client.api.updateSession(session.id, { cursor });
              out[cursor] = { stamp: view.stamp, instances: view.instances.length, run: view.instances[0]?.status };
            } catch (e) {
              out[cursor] = { error: `${(e as Error).name}: ${(e as Error).message}` };
            }
          }
          await client.api.detach(session.id).catch(() => {});
          try {
            await client.api.restartFrom(original.run, { at, runId: "alt-down", paused: true });
            out.restart = "ok";
          } catch (e) {
            out.restart = { error: `${(e as Error).name}: ${(e as Error).message}` };
          }
          const sdown = await stats(host.url, "alt", true, false);
          await fetch(new URL("__proto/down/alt?on=0", host.url));
          emit({ step: "unreachable", mode, point, out, lazyLog: sdown.lazyLog, subrequests: sdown.between.length });
        }
        // 2. The debugger over the alternative: its history, a session moved to stamps before
        // the branch point (restores walking back into the original's part), its timeline.
        const debug = await measured(inspectorPort, async () => {
          const out: Record<string, unknown> = {};
          let entries = 0;
          let since: string | undefined;
          for (;;) {
            const page = await client.api.history("alt", { ...(since ? { since } : {}), limit: 500 });
            entries += page.entries.length;
            if (!page.entries.length || !("more" in page) || !(page as { more?: boolean }).more) break;
            since = page.entries[page.entries.length - 1].stamp;
          }
          out.entries = entries;
          const session = await client.api.attach("alt");
          const cursors = ["20260101T000000000Z-000000", FAR_AT, "20260101T000000000Z-000002", HEAD_AT];
          const views: unknown[] = [];
          for (const cursor of cursors) {
            const begin = performance.now();
            try {
              const view = await client.api.updateSession(session.id, { cursor });
              views.push({ cursor, stamp: view.stamp, ms: Math.round(performance.now() - begin) });
            } catch (e) {
              views.push({ cursor, error: String((e as Error).message), ms: Math.round(performance.now() - begin) });
            }
          }
          out.views = views;
          const timeline = await client.api.timeline(session.id);
          out.tracks = (timeline as { tracks?: unknown[] }).tracks?.length;
          return out;
        });
        const sd = await stats(host.url, "alt", true, false);
        emit({ step: "debugger", mode, point, ...debug, ...summary(sd), reads: undefined });
        // 3. The alternative archived (it must be complete: its branch with the history it shares).
        if ((await client.api.run("alt")).status === "running") await client.api.cancel("alt");
        if (mode === "shallow" && process.env.P415_BACKFILL !== "no") {
          const backfill = await measured(inspectorPort, async () => {
            const r = await fetch(new URL("__proto/backfill/alt", host.url));
            return r.json();
          });
          const sb = await stats(host.url, "alt", true, false);
          emit({ step: "backfill", mode, point, ...backfill, ...summary(sb), reads: undefined });
        }
        const archive = await measured(inspectorPort, () => client.api.archive("alt"));
        const sa = await stats(host.url, "alt", true, false);
        emit({
          step: "archive",
          mode,
          point,
          ...archive,
          archivedBytes: (archive.result as { archived?: { bytes?: number } } | undefined)?.archived?.bytes,
          result: undefined,
          ...summary(sa),
          reads: undefined,
        });
      } finally {
        await client.close().catch(() => {});
        await host.mf.dispose();
        await rm(persist, { recursive: true, force: true, maxRetries: 5 });
      }
    });
  }
}

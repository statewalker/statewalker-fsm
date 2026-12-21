// PROTOTYPE #415 (partial): Restart from here across run objects, the bundle copy (today) against
// a blob:none partial clone of the original's repository, on workerd-runs in Miniflare, same seed
// and same harness. Run explicitly, one size at a time:
//
//   P415_SHAPE=big  P415_FILES=160 P415_LFS=8   (the large-run harness's run: big files)
//   P415_SHAPE=long P415_ENTRIES=20000          (a long run: a commit every few entries)
//   P415_MODES=bundle,partial P415_REPEAT=1
//
// Prints one JSON line per mode and repeat (`P415 {...}`): the restart's wall time, heap and
// backing stores, workerd RSS and CPU, the bytes and subrequests between objects, the copy's
// store, and the later reads (Q3): restores of the alternative at stamps before its branch point,
// reading old data files (each lazy blob fetch counted).
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { connectEngineApi } from "@statewalker/fsm.process";
import { connectChannels, nodeRunStore, webSocketTransport } from "@statewalker/fsm.process/node";
import { build as esbuild } from "esbuild";
import { Miniflare, Response as MiniflareResponse } from "miniflare";
import { it } from "vitest";
import { WebSocket } from "ws";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import {
  liveHeap,
  sampleHeap,
} from "../../../../packages/fsm.process/test/scale/sweep/inspector.ts";
import { encodeLibrary, LIBRARY_FILE } from "../../src/library-file.ts";
import { freePort, sampleRss } from "./measure-workerd.ts";
import { type Seed, seedShape } from "./seed.ts";
import { SEED_RUNS_HOST } from "./seed-host-entry.ts";
import { SEED_PATH } from "./seed-route.ts";
import { readBatches } from "./store-transfer.ts";

void execFileSync;
const MiB = 1024 * 1024;
const SHAPE = process.env.P415_SHAPE ?? "big";
const FILES = Number(process.env.P415_FILES ?? 8);
const LFS = Number(process.env.P415_LFS ?? 0);
const ENTRIES = Number(process.env.P415_ENTRIES ?? 5000);
const MODES = (process.env.P415_MODES ?? "bundle,partial").split(",");
const REPEAT = Number(process.env.P415_REPEAT ?? 1);
const READS = Number(process.env.P415_READS ?? 5);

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

/** The large-run harness's seed: the base run grown by one commit of large files. */
async function bigSeed(): Promise<Seed> {
  const base = await seedShape({});
  const dir = await mkdtemp(join(tmpdir(), "p415-big-"));
  await cp(base.dir, dir, { recursive: true });
  const store = nodeRunStore(dir);
  let run = "";
  for await (const e of store.files.list("/runs")) if (e.kind === "directory") run = e.name;
  const repo = await webrunVcs({ reflog: false }).open(store.files, `/runs/${run}`);
  const paths: string[] = [];
  for (let i = 0; i < FILES; i++) {
    const p = `instances/root/data/large/${String(i).padStart(3, "0")}.bin`;
    await store.files.write(`/runs/${run}/${p}`, [randomBytes(i, 640 * 1024)]);
    paths.push(p);
  }
  for (let i = 0; i < LFS; i++) {
    const p = `instances/root/data/lfs/${i}.bin`;
    await store.files.write(`/runs/${run}/${p}`, [randomBytes(1000 + i, 6 * MiB)]);
    paths.push(p);
  }
  // P415_STAMPED: the large files committed with the stamp of the run's last step, so that the
  // restart's parent commit holds them (the harness's commit has no stamp: its parent does not).
  let message = "large files";
  if (process.env.P415_STAMPED) {
    const head = await repo.head();
    let last = "";
    for await (const c of repo.log(head)) {
      if (/step|start/.test(c.message)) {
        last = c.message.split(" ")[0];
        break;
      }
    }
    message = `${last} large files`;
  }
  await repo.commit({ paths, message, time: Date.UTC(2026, 0, 1) });
  return { ...base, dir };
}

const TYPES: Record<string, string> = { ".json": "application/json" };
function assetsOf(app: string) {
  const root = resolve(app);
  return async (request: { url: string }) => {
    const path = decodeURIComponent(new URL(request.url).pathname);
    const file = resolve(root, `.${path}`);
    if (!file.startsWith(`${root}${sep}`)) return new MiniflareResponse("", { status: 404 });
    try {
      if (!(await stat(file)).isFile()) throw new Error("not a file");
      return new MiniflareResponse(await readFile(file), {
        headers: { "content-type": TYPES[extname(file)] ?? "application/octet-stream" },
      });
    } catch {
      return new MiniflareResponse("", { status: 404 });
    }
  };
}

const hostScript = () =>
  esbuild({
    entryPoints: [SEED_RUNS_HOST],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    target: "es2022",
    conditions: ["source", "worker", "browser"],
    mainFields: ["module", "main"],
    external: ["cloudflare:*"],
    logLevel: "silent",
  }).then((r) => r.outputFiles[0].text);

/** The workerd processes' CPU time (user + system), in ms. */
function workerdCpuMs(): number {
  let ticks = 0;
  for (const pid of readdirSync("/proc").filter((n) => /^\d+$/.test(n))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd")) continue;
      const fields = readFileSync(`/proc/${pid}/stat`, "utf8").split(") ")[1].split(" ");
      ticks += Number(fields[11]) + Number(fields[12]);
    } catch {
      // gone
    }
  }
  return ticks * 10; // USER_HZ 100
}

async function startHost(script: string, app: string, inspectorPort: number) {
  const persist = await mkdtemp(join(tmpdir(), "p415-workerd-"));
  let mf: Miniflare | undefined;
  let port = 0;
  const start = async () => {
    mf = new Miniflare({
      name: "p415",
      modules: [{ type: "ESModule", path: "host.js", contents: script }],
      compatibilityDate: "2025-09-01",
      durableObjects: {
        DIRECTORY: { className: "FsmDirectory", useSQLite: true },
        RUN: { className: "FsmRun", useSQLite: true },
      },
      durableObjectsPersist: persist,
      workerLoaders: { LOADER: {} },
      serviceBindings: { ASSETS: assetsOf(app) },
      inspectorPort,
      port,
    });
    port = Number((await mf.ready).port);
  };
  await start();
  const url = () => `http://localhost:${port}/`;
  return {
    url,
    async restart() {
      await mf?.dispose();
      await start();
    },
    async get(path: string) {
      const r = await fetch(new URL(path, url()), { headers: { connection: "close" } });
      return r.text();
    },
    async close() {
      await mf?.dispose();
      await rm(persist, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

const mib = (b: number) => +(b / MiB).toFixed(2);

it(`P415 restart from here: bundle vs partial (${SHAPE})`, async () => {
  const seed = SHAPE === "big" ? await bigSeed() : await seedShape({ entries: ENTRIES, files: 4 }, { commitEntries: 1 });
  const app = await mkdtemp(join(tmpdir(), "p415-app-"));
  await writeFile(join(app, LIBRARY_FILE), encodeLibrary(seed.bundles));
  const script = await hostScript();
  try {
    for (let rep = 0; rep < REPEAT; rep++) {
      for (const mode of MODES) {
        const inspectorPort = await freePort();
        const host = await startHost(script, app, inspectorPort);
        try {
          for await (const batch of readBatches(nodeRunStore(seed.dir).files, {
            bytes: 4 * MiB,
          })) {
            const r = await fetch(new URL(SEED_PATH, host.url()), {
              method: "POST",
              body: batch,
              headers: { connection: "close" },
            });
            if (!r.ok) throw new Error(`seed: ${r.status} ${await r.text()}`);
          }
          await host.restart();
          await host.get(`/__proto415/mode?m=${mode}`);
          const wsUrl = new URL("connect", host.url());
          wsUrl.protocol = "ws:";
          const socket = new WebSocket(wsUrl);
          await new Promise<void>((ok, ko) => {
            socket.once("open", () => ok());
            socket.once("error", ko);
          });
          const connection = connectChannels(webSocketTransport(socket));
          const api = connectEngineApi(await connection.open("api"));
          const [original] = await api.runs();
          const page = await api.history(original.run, { limit: 100_000 } as never);
          const stamps = page.entries.map((e: { stamp: string }) => e.stamp);
          // The point: the run's last stamp (big: as the large-run harness), the middle (long).
          const at =
            SHAPE === "big"
              ? (original.stamp as string)
              : stamps[Math.floor(stamps.length / 2)];
          await host.get("/__proto415/stats?reset");
          const idle = await sampleHeap(inspectorPort, /^core:user:/);
          await new Promise((r) => setTimeout(r, 500));
          const before = await idle.stop();
          const liveBefore = await liveHeap(inspectorPort, /^core:user:/);
          const heap = await sampleHeap(inspectorPort, /^core:user:/);
          const rss = sampleRss();
          const cpu0 = workerdCpuMs();
          const begin = performance.now();
          let error: string | undefined;
          try {
            await api.restartFrom(original.run, { at, runId: "restarted", paused: true });
          } catch (e) {
            error = String((e as Error).message ?? e);
          }
          const ms = performance.now() - begin;
          const cpuMs = workerdCpuMs() - cpu0;
          const resident = rss.stop();
          const { peakBytes, peakWithBuffersBytes, samples } = await heap.stop();
          const live = await liveHeap(inspectorPort, /^core:user:/);
          const stats = JSON.parse(await host.get("/__proto415/stats?reset"));
          const store = JSON.parse(await host.get("/__proto415/store?run=restarted"));
          // Q3: the alternative's history before its branch point, old data files read at
          // early stamps (lazy blob fetches in partial mode).
          const reads: Array<Record<string, unknown>> = [];
          if (!error) {
            const early = stamps.filter((s: string) => s < at);
            const picks = [...Array(Math.min(READS, early.length)).keys()].map(
              (i) => early[Math.floor((i * early.length) / Math.max(READS, 1))],
            );
            let files: string[] = [];
            try {
              files = await api.files("restarted", "root");
            } catch {
              files = [];
            }
            const dataFile = files.find((f) => /f\d+\.txt$/.test(f)) ?? files[0];
            for (const stamp of picks) {
              const t = performance.now();
              let size = -1;
              let readError: string | undefined;
              try {
                const text = await api.readFile("restarted", "root", dataFile as string, { at: stamp });
                size = text?.length ?? -1;
              } catch (e) {
                readError = String((e as Error).message ?? e).slice(0, 120);
              }
              const s = JSON.parse(await host.get("/__proto415/stats?reset"));
              reads.push({
                stamp,
                ms: Math.round(performance.now() - t),
                size,
                lazyFetches: s.lazyFetches,
                lazyObjects: s.lazyObjects,
                subrequests: s.subrequests,
                receivedKiB: +(s.receivedBytes / 1024).toFixed(1),
                ...(readError ? { error: readError } : {}),
              });
            }
          }
          // The original unreachable during a lazy read (an early stamp not read yet).
          let unreachable: Record<string, unknown> | undefined;
          if (!error && mode === "partial") {
            const early = stamps.filter((s: string) => s < at);
            const stamp = early[Math.floor(early.length / 3) + 1];
            const files = await api.files("restarted", "root").catch(() => [] as string[]);
            const dataFile = files.find((f) => /f\d+\.txt$/.test(f)) ?? files[0];
            await host.get("/__proto415/down?v=1");
            const t = performance.now();
            try {
              const text = await api.readFile("restarted", "root", dataFile as string, { at: stamp });
              unreachable = { stamp, ok: true, size: text?.length ?? -1 };
            } catch (e) {
              unreachable = { stamp, error: String((e as Error).message ?? e).slice(0, 200) };
            }
            unreachable.ms = Math.round(performance.now() - t);
            await host.get("/__proto415/down?v=0");
            // and once it is back: the same read
            try {
              const text = await api.readFile("restarted", "root", dataFile as string, { at: stamp });
              unreachable.afterBack = text?.length ?? -1;
            } catch (e) {
              unreachable.afterBack = String((e as Error).message ?? e).slice(0, 120);
            }
          }
          const row = {
            unreachable,
            shape: SHAPE,
            size:
              SHAPE === "big"
                ? `${FILES}x640KiB pack + ${LFS}x6MiB LFS${process.env.P415_STAMPED ? " (stamped)" : ""}`
                : `${ENTRIES} entries`,
            mode,
            rep,
            error,
            restartMs: Math.round(ms),
            workerdCpuMs: cpuMs,
            heapBeforeMiB: mib(before.peakBytes),
            heapPeakAboveMiB: mib(peakBytes - before.peakBytes),
            withBuffersPeakAboveMiB: mib(peakWithBuffersBytes - before.peakWithBuffersBytes),
            withBuffersPeakMiB: mib(peakWithBuffersBytes),
            samples,
            liveAfterAboveMiB: mib(live.backingStoreBytes - liveBefore.backingStoreBytes),
            rssBaseMiB: mib(resident.base),
            rssPeakAboveMiB: mib(resident.above),
            subrequests: stats.subrequests,
            receivedMiB: mib(stats.receivedBytes),
            servedRequests: stats.servedRequests,
            servedMaxMs: stats.servedMaxMs,
            subrequestMaxMs: stats.subrequestMaxMs,
            clonePackObjects: stats.clonePackObjects,
            clonePackMiB: mib(stats.clonePackBytes),
            prefetchObjects: stats.prefetchObjects,
            prefetchPackMiB: mib(stats.prefetchPackBytes),
            lazyFetches: stats.lazyFetches,
            lfsFetches: stats.lfsFetches,
            lfsMiB: mib(stats.lfsBytes),
            store: Object.fromEntries(
              Object.entries(store as Record<string, { files: number; bytes: number }>).map(
                ([k, v]) => [k, `${v.files} files ${mib(v.bytes)} MiB`],
              ),
            ),
            reads,
          };
          console.log(`P415 ${JSON.stringify(row)}`);
          await connection.close();
        } finally {
          await host.close();
        }
      }
    }
  } finally {
    await rm(app, { recursive: true, force: true });
    if (SHAPE === "big") await rm(seed.dir, { recursive: true, force: true });
  }
}, 3_600_000);

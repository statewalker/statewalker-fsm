// Restart from here at full scale (statewalker/statewalker-fsm#388), run only explicitly:
// `pnpm test:scale`. A run of `APP_SCALE`'s long history (100,000 entries on workerd), built by the
// scale harness, is restarted from its last checkpoint over the engine API, paused (the
// alternative does not go on). On run objects the alternative's object fetches the original's copy
// from the original's object, streamed; on the engine object the alternative is a branch in the
// same repository. Prints the restart's wall time and, on workerd, the isolate's peak JavaScript
// heap and the workerd process's resident memory above its level before the restart (the heap's
// usage leaves out ArrayBuffers, where a run copy's bytes are). One local process holds every
// object: both objects' share, an upper bound of either's.
import { readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { APP_SCALE, connectEngineApi, type ScaleShape } from "@statewalker/fsm.process";
import { connectChannels, webSocketTransport } from "@statewalker/fsm.process/node";
import { type Browser, chromium } from "playwright";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { sampleHeap } from "../../../../packages/fsm.process/test/scale/sweep/inspector.ts";
// @ts-expect-error: a plain ES module without declarations
import { build } from "../../build.mjs";
import { RUNTIMES, scaleRuntimeOf } from "../runtimes.ts";
import { seedShape } from "./seed.ts";
import { removeSeededApp, seededApp, startSeededRuntime } from "./seeded-runtime.ts";

const WORKERD = ["workerd", "workerd-runs"];
const MiB = 1024 * 1024;

let browser: Browser;
let built: string;

beforeAll(async () => {
  built = await mkdtemp(join(tmpdir(), "fsm-restart-scale-"));
  await build({ outdir: built });
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  await rm(built, { recursive: true, force: true });
});

/** The workerd processes' resident memory (Linux `/proc`), in bytes. */
function workerdRss(): number {
  let total = 0;
  for (const pid of readdirSync("/proc").filter((name) => /^\d+$/.test(name))) {
    try {
      if (!readFileSync(`/proc/${pid}/cmdline`, "utf8").includes("workerd")) continue;
      const rss = /VmRSS:\s+(\d+) kB/.exec(readFileSync(`/proc/${pid}/status`, "utf8"));
      if (rss) total += Number(rss[1]) * 1024;
    } catch {
      // Gone meanwhile.
    }
  }
  return total;
}

/** Samples `workerdRss` every `everyMs` until stopped: the peak above the level at its start. */
function sampleRss(everyMs = 10) {
  const base = workerdRss();
  let peak = base;
  const timer = setInterval(() => {
    peak = Math.max(peak, workerdRss());
  }, everyMs);
  return {
    stop() {
      clearInterval(timer);
      peak = Math.max(peak, workerdRss());
      return { base, above: peak - base };
    },
  };
}

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });

describe.each(RUNTIMES.filter((name) => WORKERD.includes(name)))(
  "Restart from here at full scale, its engine on %s",
  (name) => {
    it("restarts a run of the long history from its last checkpoint", async () => {
      // `FSM_RESTART_SHAPE` (JSON, a ScaleShape): another run, e.g. `{"files":1,"fileBytes":…}`.
      const shape = process.env.FSM_RESTART_SHAPE
        ? (JSON.parse(process.env.FSM_RESTART_SHAPE) as Partial<ScaleShape>)
        : APP_SCALE[scaleRuntimeOf(name)].history;
      const size = JSON.stringify(shape);
      const seed = await seedShape(shape);
      const app = await seededApp(built, seed);
      const inspectorPort = await freePort();
      const runtime = await startSeededRuntime(name, app, seed, browser, { inspectorPort });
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
        const { peakBytes, samples } = await heap.stop();
        expect(alt.alternativeOf?.run).toBe(original.run);
        console.log(
          `| restart | ${name} | ${size} | ${Math.round(ms)} ms | ` +
            `peak heap ${(peakBytes / MiB).toFixed(1)} MiB (${samples} samples) | ` +
            `workerd RSS ${(resident.base / MiB).toFixed(0)} MiB, peak +${(resident.above / MiB).toFixed(1)} MiB |`,
        );
      } finally {
        await connection.close();
        await runtime.close();
        await removeSeededApp(app);
      }
    });
  },
);

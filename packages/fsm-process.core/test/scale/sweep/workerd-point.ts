// One point of the workerd sweep (statewalker-root#773): a fresh workerd through Miniflare, the
// sweep's worker (workerd-worker.ts) in it, the harness's scenario run in one Durable Object as
// `EngineObject` or `RunObject` compose their engine. workerd measures nothing itself and its
// production limits are not enforced locally, so this host measures from outside:
//
// - CPU: the workerd process's CPU time over each request (/proc: every thread, the loaded
//   processes' isolates and SQLite included), in place of the scenario's own. The object carries
//   one slice of the run per event (statewalker-fsm#295): the host posts the point, then its next
//   event until the run ends, and reports the events, the most CPU one took, and their total;
// - memory: the peak used heap of the worker's isolate, over its inspector (inspector.ts);
// - wall: the scenario's own (local workerd's clocks advance; in production they stop).

import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { Miniflare, Response } from "miniflare";
import type { PointResult } from "../../../src/conformance/index.ts";
import type { ScaleShape, Slice } from "../../../src/core/index.ts";
import { nodeBundler } from "../../../src/node/index.ts";
import { bundleWorker } from "../../workerd/harness.ts";
import { sampleHeap } from "./inspector.ts";
import { cpuMsOf, descendants, highWaterOf } from "./proc.ts";
import {
  decodeEventResponse,
  encodeBundleFailure,
  encodePointRequest,
  nextEventUrl,
  pointUrl,
  type WorkerdObject,
} from "./workerd-protocol.ts";

export type { WorkerdObject };

const WORKER = "fsm-scale";

const freePort = () =>
  new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as { port: number };
      server.close(() => resolve(port));
    });
  });

const bundler = nodeBundler();
async function bundleService(request: { json(): Promise<unknown> }) {
  try {
    return new Response(await bundler((await request.json()) as Parameters<typeof bundler>[0]));
  } catch (error) {
    return new Response(encodeBundleFailure((error as Error).message), { status: 422 });
  }
}

let worker: Promise<string> | undefined;

export type ScaleWorkerd = {
  /**
   * Runs `shape` in a fresh Durable Object of kind `object`, one request per event of the object,
   * each carrying one `slice` of the run (`SWEEP_SLICE` by default, events.ts).
   */
  run(
    shape: Partial<ScaleShape>,
    object: WorkerdObject,
    options?: { slice?: Slice },
  ): Promise<PointResult>;
  /** The workerd process's resident high-water mark so far (bytes). */
  highWater(): number;
  dispose(): Promise<void>;
};

/** Starts workerd with the sweep's worker (a point's measures are its own request's). */
export async function startScaleWorkerd(): Promise<ScaleWorkerd> {
  worker ??= bundleWorker(fileURLToPath(new URL("./workerd-worker.ts", import.meta.url)));
  const inspectorPort = await freePort();
  const mf = new Miniflare({
    name: WORKER,
    modules: [{ type: "ESModule", path: "worker.js", contents: await worker }],
    compatibilityDate: "2025-09-01",
    durableObjects: {
      ENGINE: { className: "ScaleEngine", useSQLite: true },
      RUN: { className: "ScaleRun", useSQLite: true },
      DIRECTORY: { className: "ScaleDirectory", useSQLite: true },
    },
    workerLoaders: { LOADER: {} },
    serviceBindings: { BUNDLER: bundleService },
    inspectorPort,
  });
  try {
    await mf.ready;
  } catch (error) {
    await mf.dispose();
    throw error;
  }
  const pid = descendants(process.pid, /workerd/).at(-1);
  return {
    async run(shape, object, options = {}) {
      if (pid === undefined) throw new Error("no workerd process found");
      const id = randomUUID();
      const heap = await sampleHeap(inspectorPort, new RegExp(`^core:user:${WORKER}$`));
      const eventsCpuMs: number[] = [];
      let result: ReturnType<typeof decodeEventResponse>;
      let peakBytes = 0;
      try {
        for (let url = pointUrl(object, id); ; url = nextEventUrl(object, id)) {
          const cpuBegin = cpuMsOf(pid);
          const response = await mf.dispatchFetch(url, {
            method: "POST",
            ...(eventsCpuMs.length
              ? {}
              : {
                  body: encodePointRequest({
                    shape,
                    ...(options.slice ? { slice: options.slice } : {}),
                  }),
                }),
          });
          const text = await response.text();
          eventsCpuMs.push(cpuMsOf(pid) - cpuBegin);
          if (!response.ok) return { failure: { kind: "error", message: text.slice(0, 300) } };
          result = decodeEventResponse(text);
          if (!("spent" in result)) break;
        }
      } finally {
        ({ peakBytes } = await heap.stop());
      }
      if (!("measures" in result)) return result;
      const cpuMs = eventsCpuMs.reduce((a, b) => a + b, 0);
      return {
        measures: {
          ...result.measures,
          cpuMs,
          events: eventsCpuMs.length,
          eventCpuMs: Math.max(...eventsCpuMs),
          peakBytes,
        },
      };
    },
    highWater: () => (pid === undefined ? 0 : highWaterOf(pid)),
    dispose: () => mf.dispose(),
  };
}

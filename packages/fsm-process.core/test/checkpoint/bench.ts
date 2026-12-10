// The cost of a working checkpoint at every leaf entry (statewalker-root#692), on any runtime:
// Node, a Durable Object (SQLite storage) and a browser Worker (OPFS) run this same code with
// their own run store, bundler, process loader and clock. Portable: no Node imports.
//
// `loop`: a leaf loops `steps` times (variables every visit, a file every third visit, a shared
// file every fourth), then waits. `expense`: two leaves ask in turn and are answered at once,
// `steps` leaf entries in all. Time runs from the start to the run waiting in its last leaf with
// its last checkpoint written (`history.settled`).
import {
  type CheckpointWorkload,
  checkpointLibrary,
  type ScenarioHost,
  setup,
  user,
} from "../../src/conformance/index.ts";
import type { Engine, RunStore } from "../../src/core/index.ts";

export type BenchHost = ScenarioHost & { now(): number };

export type BenchResult = {
  workload: CheckpointWorkload;
  steps: number;
  ms: number;
  msPerStep: number;
  commits: number;
  /** Bytes written to the run store per step (whole files rewritten count whole). */
  bytesPerStep: number;
};

/** A run store that counts the bytes written through it. */
function counted(store: RunStore) {
  const stats = { bytes: 0 };
  const files = store.files;
  const write: typeof files.write = async (path, content) => {
    const parts: Uint8Array[] = [];
    for await (const part of content as AsyncIterable<Uint8Array>) {
      parts.push(part);
      stats.bytes += part.length;
    }
    return files.write(path, parts);
  };
  const wrapped = Object.assign(Object.create(files), { write }) as typeof files;
  const append = store.append?.bind(store);
  return {
    stats,
    store: {
      ...store,
      files: wrapped,
      ...(append
        ? {
            append: async (path: string, bytes: Uint8Array) => {
              stats.bytes += bytes.length;
              await append(path, bytes);
            },
          }
        : {}),
    } as RunStore,
  };
}

/**
 * Answers each request but the last leaf's as soon as it opens (after the event, in a microtask:
 * the driver adds no wait of its own to the engine's).
 */
function answerer(engine: Engine, run: string) {
  engine.bus.on("state.data", ({ run: r, instance, change, record }) => {
    if (r !== run || change !== "opened" || record.type !== "request") return;
    if (record.state === "Hold") return;
    const value =
      record.key === "details" ? { title: "taxi", amount: 12 } : { decision: "approve" };
    const address = { instance, state: record.state, key: record.key };
    void Promise.resolve().then(() =>
      engine.data(run)?.answer(address, { action: "accept", value }, user),
    );
  });
}

/** Runs a workload for `steps` leaf entries and measures it. */
export async function bench(
  host: BenchHost,
  workload: CheckpointWorkload,
  steps: number,
): Promise<BenchResult> {
  let stats = { bytes: 0 };
  const s = await setup(
    {
      ...host,
      async runStore() {
        const made = counted(await host.runStore());
        stats = made.stats;
        return made.store;
      },
    },
    checkpointLibrary(workload),
  );
  let commits = 0;
  s.engine.bus.on("run.committed", () => {
    commits++;
  });
  answerer(s.engine, "r1");
  const held = new Promise<void>((resolve) => {
    s.engine.bus.on("step", ({ to }) => {
      if (to.includes("Hold")) resolve();
    });
  });
  const before = stats.bytes;
  const t0 = host.now();
  await s.engine.start({
    process: s.hashes.get("P") as string,
    actor: user,
    runId: "r1",
    parameters: { limit: steps },
  });
  await held;
  await s.history.settled("r1");
  const ms = host.now() - t0;
  return {
    workload,
    steps,
    ms: Math.round(ms),
    msPerStep: Math.round((ms / steps) * 100) / 100,
    commits,
    bytesPerStep: Math.round((stats.bytes - before) / steps),
  };
}

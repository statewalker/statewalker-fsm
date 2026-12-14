// A live run's moves refresh a debugger at most once per `liveRefreshMs`, and the explorer at
// most once per `refreshMs` (statewalker-fsm#250):
// back-to-back reloads of every panel, each reading every instance's last page, slowed the run
// they watched (24 children on OPFS: about half of its time).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { alice, apiSetup, grantsPolicy, until } from "../../src/conformance/api-scenarios.ts";
import { chartLibrary } from "../../src/conformance/control-scenarios.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { type ActorApi, createDebuggerViews, type EngineApi } from "../../src/debug/index.ts";
import { createExplorer } from "../../src/explorer/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";

/** `Crowd` spawns 24 `Item`s that end at once, then rests. */
function crowdLibrary() {
  return {
    ...chartLibrary(
      "Crowd",
      {
        transitions: [["", "*", "Spread"]],
        states: [
          {
            key: "Spread",
            spawns: ["Item"],
            outputs: { variables: [{ name: "spawned", required: false }] },
            events: {},
          },
        ],
      },
      {
        "handlers/main/spread.ts": `export function Spread(ctx: any) {\n  for (let i = 0; i < 24; i++) ctx.spawn("item" + i, { process: "Item" });\n}\n`,
        "triggers/spread.ts": `export const Spread = { watch: [], observe: () => undefined };\n`,
      },
    ),
    ...chartLibrary(
      "Item",
      {
        transitions: [
          ["", "*", "Work"],
          ["Work", "done", ""],
        ],
        states: [{ key: "Work", events: { done: "Done." } }],
      },
      {
        "triggers/work.ts": `import { observe } from "@statewalker/fsm-process.core/triggers";\nexport const Work = observe({ watch: [] }, () => "done");\n`,
      },
    ),
  };
}

/** A memory store whose writes take a while, as OPFS's do. */
function slowStore() {
  const files = new MemFilesApi();
  return filesRunStore(
    new Proxy(files, {
      get(target, prop, receiver) {
        if (prop === "write") {
          return async (path: string, content: never) => {
            await new Promise((r) => setTimeout(r, 3));
            return target.write(path, content);
          };
        }
        const value = Reflect.get(target, prop, receiver);
        return typeof value === "function" ? value.bind(target) : value;
      },
    }),
  );
}

describe("a debugger on a live run", () => {
  it("reloads at most once per liveRefreshMs while the run moves, and shows where it ends", async () => {
    const s = await apiSetup(
      { bundler: nodeBundler(), runStore: slowStore },
      crowdLibrary(),
      grantsPolicy({ alice: ["*"] }),
    );
    await s.api.publish(alice, s.bundles);
    let loads = 0;
    /** When each reload's window read started and ended. */
    const spans: Array<[number, number]> = [];
    const api = new Proxy(s.api, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);
        if (prop === "historyWindow") {
          return async (...args: unknown[]) => {
            loads++;
            const span: [number, number] = [performance.now(), Number.POSITIVE_INFINITY];
            spans.push(span);
            try {
              // A reload as slow as OPFS makes it.
              await new Promise((r) => setTimeout(r, 60));
              return await (value as (...a: unknown[]) => Promise<unknown>).apply(target, args);
            } finally {
              span[1] = performance.now();
            }
          };
        }
        return typeof value === "function" ? value.bind(target) : value;
      },
    }) as EngineApi;
    const liveRefreshMs = 100;
    const views = createDebuggerViews(api, { liveRefreshMs });
    await s.api.start(alice, { process: "Crowd", runId: "r1", paused: true });
    const { port1, port2 } = new MessageChannel();
    const client = new ClientStub("alice-debugger");
    const stop = await views.connect({ run: "r1" }, alice, port1);
    client.connect(port2);
    loads = 0;
    const begin = performance.now();
    await s.api.continue(alice, "r1");
    const tree = () => JSON.stringify(client.model("tree") ?? {});
    await until(() => tree().includes("Item ×24: 24 done"), "24 items done");
    const ms = performance.now() - begin;
    // Back to back, a reload follows each one that ended (dozens over the run).
    expect(loads).toBeLessThanOrEqual(Math.ceil(ms / liveRefreshMs) + 2);
    // Spaced from the end of the reload before: a reload slower than the interval is not followed
    // by the next one at once.
    const live = spans.filter(([start]) => start >= begin);
    for (let i = 1; i < live.length; i++) {
      expect(live[i][0] - live[i - 1][1]).toBeGreaterThanOrEqual(liveRefreshMs - 10);
    }
    stop();
    client.close();
    port1.close();
    port2.close();
  });
});

describe("the explorer while a run moves", () => {
  it("reads at most once per refreshMs, and shows where the run ends", async () => {
    const s = await apiSetup(
      { bundler: nodeBundler(), runStore: slowStore },
      crowdLibrary(),
      grantsPolicy({ alice: ["*"] }),
    );
    await s.api.publish(alice, s.bundles);
    let reads = 0;
    const api = new Proxy(s.api, {
      get(target, prop, receiver) {
        const value = Reflect.get(target, prop, receiver);
        if (prop === "as") {
          return (...args: unknown[]) => {
            const actorApi = (value as (...a: unknown[]) => ActorApi).apply(target, args);
            return new Proxy(actorApi, {
              get(t, p, r) {
                const v = Reflect.get(t, p, r);
                if (p === "runs") {
                  return (...a: unknown[]) => {
                    reads++;
                    return (v as (...x: unknown[]) => unknown).apply(t, a);
                  };
                }
                return typeof v === "function" ? v.bind(t) : v;
              },
            });
          };
        }
        return typeof value === "function" ? value.bind(target) : value;
      },
    }) as EngineApi;
    const refreshMs = 100;
    const explorer = createExplorer({ api, engine: s.engine, refreshMs });
    const { port1, port2 } = new MessageChannel();
    const client = new ClientStub("alice-explorer");
    const stop = explorer.connect(alice, port1);
    client.connect(port2);
    await until(
      () => JSON.stringify(client.model("library") ?? {}).includes("Crowd"),
      "the library",
    );
    await s.api.start(alice, { process: "Crowd", runId: "r1", paused: true });
    await until(() => JSON.stringify(client.model("runs") ?? {}).includes('"r1"'), "r1 listed");
    const opened = await client.run("runs", { name: "open", context: { run: "r1" } });
    expect(opened.accepted).toBe(true);
    reads = 0;
    const begin = performance.now();
    await s.api.continue(alice, "r1");
    const done = async () =>
      (await s.api.as(alice).instances("r1")).filter((i) => i.status === "completed").length;
    await until(async () => (await done()) === 24, "24 items done");
    const ms = performance.now() - begin;
    expect(reads).toBeLessThanOrEqual(Math.ceil(ms / refreshMs) + 2);
    // The run shown ends as the engine left it: the refresh after the last change was not lost.
    const shown = () =>
      (JSON.stringify(client.model("run") ?? {}).match(/"status":"completed"/g) ?? []).length;
    await until(() => shown() === 24, "the run's 24 items shown done");
    stop();
    client.close();
    port1.close();
    port2.close();
    await explorer.close();
  });
});

describe("closing the explorer", () => {
  it("leaves no refresh scheduled, even with an engine event during its reads", async () => {
    const handlers: Array<() => void> = [];
    const engine = {
      bus: {
        on: (_name: string, handler: () => void) => {
          handlers.push(handler);
          return () => {};
        },
      },
    };
    let reads = 0;
    // Every read of the actor's API takes 30 ms and finds nothing.
    const slow = new Proxy(
      {},
      {
        get: () => async () => {
          reads++;
          await new Promise((r) => setTimeout(r, 30));
          return [];
        },
      },
    );
    const api = { as: () => slow } as unknown as EngineApi;
    const explorer = createExplorer({ api, engine: engine as never, refreshMs: 20 });
    const { port1, port2 } = new MessageChannel();
    explorer.connect(alice, port1);
    for (const h of handlers) h();
    await new Promise((r) => setTimeout(r, 5));
    // During the reads: one more refresh is due once they end.
    for (const h of handlers) h();
    // Timers set from the close on, by their delay (a refresh's is `refreshMs` or less).
    const scheduled: number[] = [];
    const original = globalThis.setTimeout;
    globalThis.setTimeout = ((fn: () => void, ms?: number) => {
      scheduled.push(ms ?? 0);
      return original(fn, ms);
    }) as typeof setTimeout;
    try {
      await explorer.close();
      await new Promise((r) => original(r, 100));
    } finally {
      globalThis.setTimeout = original;
    }
    expect(scheduled.filter((ms) => ms <= 20)).toEqual([]);
    expect(reads).toBeGreaterThan(0);
    port1.close();
    port2.close();
  });
});

// The scale scenario's work counts (src/conformance/scale-work.ts): what the run store and the
// process code did, the same on every runner (statewalker-fsm#195).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  countingLoader,
  countingRunStore,
  newScaleWork,
  overWorkBudget,
  runScale,
  type ScaleWork,
} from "../src/conformance/index.ts";
import {
  filesRunStore,
  importLoader,
  type LoadedProcess,
  type RunStore,
  SCALE_WORK_BUDGETS,
} from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

const bytes = (text: string) => new TextEncoder().encode(text);
const drain = async (parts: AsyncIterable<unknown>) => {
  for await (const _ of parts) {
    // read through
  }
};

describe("countingRunStore", () => {
  it("counts every call to the run store and the bytes through it", async () => {
    const work = newScaleWork();
    const appended: string[] = [];
    const inner: RunStore = {
      ...filesRunStore(new MemFilesApi()),
      append: async (path) => {
        appended.push(path);
      },
    };
    const store = countingRunStore(inner, work);
    await store.files.write("/a.txt", [bytes("hello"), bytes("!")]);
    await store.append?.("/log.jsonl", bytes("abc"));
    await drain(store.files.read("/a.txt"));
    await drain(store.files.list("/"));
    expect(await store.files.exists("/a.txt")).toBe(true);
    expect(await store.files.remove("/a.txt")).toBe(true);
    expect(appended).toEqual(["/log.jsonl"]);
    expect(work).toMatchObject({
      writes: 1,
      appends: 1,
      reads: 1,
      lists: 1,
      exists: 1,
      removes: 1,
      bytesWritten: 6,
      bytesAppended: 3,
      bytesRead: 6,
    });
  });

  it("has no append when the store has none, and passes the files API's other calls through", async () => {
    const files = new MemFilesApi();
    const store = countingRunStore({ files } as unknown as RunStore, newScaleWork());
    expect(store.append).toBeUndefined();
    // The history's vcs uses the whole files API (mkdir, stats, …), not only the port's methods.
    const counted = store.files as unknown as MemFilesApi;
    await counted.write("/b.txt", [bytes("x")]);
    expect(await counted.stats("/b.txt")).toMatchObject({ kind: "file" });
  });
});

describe("the scale scenario's work", () => {
  const run = () =>
    runScale({
      bundler: nodeBundler(),
      runStore: () => filesRunStore(new MemFilesApi()),
      scale: 0.01,
    });

  it("is counted, and is the same on every run", async () => {
    const first = await run();
    const second = await run();
    expect(first.work.writes).toBeGreaterThan(0);
    expect(first.work.bytesRead).toBeGreaterThan(0);
    expect(first.work.handlerCalls).toBeGreaterThan(0);
    expect(first.work.triggerEvaluations).toBeGreaterThan(0);
    expect(second.work).toEqual(first.work);
  }, 60_000);

  it("counts each phase's work apart: the answers phase ends when the root leaves Spread, its loop is in the loop phase", async () => {
    const measures = await run();
    const { size, phaseWork } = measures;
    // Each visit of the root's Loop writes its 20 files: none of them while the parts are answered.
    const rounds = phaseWork.loop.handlerCalls;
    expect(rounds).toBeGreaterThan(1);
    expect(phaseWork.loop.writes).toBeGreaterThanOrEqual(rounds * 20);
    // Answering a part: its reload, its answer, its end; its own handler (a part queued behind the
    // concurrency limit also starts here), no loop rounds.
    expect(phaseWork.answers.handlerCalls).toBeLessThanOrEqual(2 * size.waiting);
    expect(phaseWork.answers.writes).toBeLessThan(size.waiting * 20);
    // The phases add up to the whole run's work.
    for (const key of Object.keys(measures.work) as Array<keyof ScaleWork>) {
      expect(
        phaseWork.spread[key] +
          phaseWork.reload[key] +
          phaseWork.answers[key] +
          phaseWork.loop[key],
      ).toBeLessThanOrEqual(measures.work[key]);
    }
  }, 60_000);

  it("counts process code through the host's loader when it gives one", async () => {
    let loads = 0;
    const measures = await runScale({
      bundler: nodeBundler(),
      runStore: () => filesRunStore(new MemFilesApi()),
      scale: 0.01,
      loader: (bundles) => {
        const base = importLoader(async (hash) => bundles.get(hash));
        return {
          load: (hash) => {
            loads++;
            return base.load(hash);
          },
        };
      },
    });
    expect(loads).toBeGreaterThan(0);
    expect(measures.work.handlerCalls).toBeGreaterThan(0);
  }, 60_000);
});

describe("countingLoader", () => {
  it("counts the values and listing entries each evaluation is handed, every time (statewalker-fsm#272)", async () => {
    const work = newScaleWork();
    const trigger = {
      watch: ["child:*", "var:width"],
      kind: "observe" as const,
      evaluate: async () => ({ wakes: [] }),
    };
    const process = {
      bundle: {},
      module: { handlers: {}, triggers: { Join: trigger } },
    } as unknown as LoadedProcess;
    const loaded = await countingLoader({ load: async () => process }, work).load("h");
    const input = {
      now: 0,
      state: {},
      values: { "var:width": 3, "child:a": { status: "running" }, "child:b": null },
      lists: { "child:*": [{ name: "a" }, { name: "b" }, { name: "c" }] },
    };
    await loaded.module.triggers.Join.evaluate(input);
    await loaded.module.triggers.Join.evaluate(input);
    // Handed twice: 3 values and 3 entries each time, read afresh or not.
    expect(work.triggerEvaluations).toBe(2);
    expect(work.triggerInputs).toBe(12);
  });
});

describe("overWorkBudget", () => {
  const within: ScaleWork = { ...newScaleWork() };

  it("names every count over its budget, with both numbers", () => {
    expect(overWorkBudget(within, SCALE_WORK_BUDGETS)).toEqual([]);
    const over = overWorkBudget(
      {
        ...within,
        writes: SCALE_WORK_BUDGETS.writes + 1,
        bytesRead: SCALE_WORK_BUDGETS.bytesRead * 2,
      },
      SCALE_WORK_BUDGETS,
    );
    expect(over).toEqual([
      `writes ${SCALE_WORK_BUDGETS.writes + 1} > ${SCALE_WORK_BUDGETS.writes}`,
      `bytes read ${SCALE_WORK_BUDGETS.bytesRead * 2} > ${SCALE_WORK_BUDGETS.bytesRead}`,
    ]);
  });

  it("budgets every count the scenario takes", () => {
    expect(Object.keys(SCALE_WORK_BUDGETS).sort()).toEqual(Object.keys(newScaleWork()).sort());
  });
});

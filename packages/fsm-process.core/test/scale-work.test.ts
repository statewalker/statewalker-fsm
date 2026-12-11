// The scale scenario's work counts (src/conformance/scale-work.ts): what the run store and the
// process code did, the same on every runner (statewalker-fsm#195).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import {
  countingRunStore,
  newScaleWork,
  overWorkBudget,
  runScale,
  type ScaleWork,
} from "../src/conformance/index.ts";
import {
  filesRunStore,
  importLoader,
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

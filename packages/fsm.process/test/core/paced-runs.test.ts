// A slice's work does not grow with the number of runs (statewalker-fsm#520): an engine object
// holding a tenant's runs carries at most one slice per event, so what one slice does must be
// bounded by the slice, not by how many runs wait. Measured on the scale harness's runs (each
// with its history), through the run store's rows written and read and the commits, at two run
// counts.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { prepareShape } from "../../src/conformance/scale-harness.ts";
import { countingRunStore, newScaleWork } from "../../src/conformance/scale-work.ts";
import { filesRunStore, Pacer } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const SLICE = { commits: 4, ms: 60_000 };
const tick = () => new Promise((resolve) => setTimeout(resolve, 2));

/** The rows written and the commits of each slice, the runs started at once under one pacer. */
async function slicesOf(runs: number) {
  const work = newScaleWork();
  let commits = 0;
  const pacer = new Pacer(SLICE);
  const admit = pacer.admit.bind(pacer);
  pacer.admit = (cost?: number) => {
    const waiting = admit(cost);
    if (!waiting) commits += cost ?? 1;
    else void waiting.then(() => (commits += cost ?? 1));
    return waiting;
  };
  const files = new MemFilesApi();
  let done = false;
  const prepared = prepareShape(
    {
      bundler: nodeBundler(),
      runStore: () => countingRunStore(filesRunStore(files), work),
      pacer,
    },
    { runs, entries: 20 },
  ).finally(() => {
    done = true;
  });
  const slices: Array<{ rows: number; reads: number; commits: number }> = [];
  const written = () => work.writes + work.appends + work.removes;
  const read = () => work.reads + work.exists + work.lists;
  let rows = 0;
  let reads = 0;
  let counted = 0;
  // A slice ends once it is spent and its work has settled, or once the runs settled.
  while (!done) {
    for (let quiet = 0; !done && quiet < 3; ) {
      const before = written() + read() + commits;
      await tick();
      quiet = pacer.spent && written() + read() + commits === before ? quiet + 1 : 0;
    }
    slices.push({ rows: written() - rows, reads: read() - reads, commits: commits - counted });
    rows = written();
    reads = read();
    counted = commits;
    pacer.begin();
  }
  await prepared;
  return slices;
}

describe("a paced engine's slices over many runs", () => {
  it("does not let a slice's work grow with the runs waiting", async () => {
    const few = await slicesOf(10);
    const many = await slicesOf(40);
    const most = (slices: typeof few, of: "rows" | "reads" | "commits") =>
      Math.max(...slices.map((s) => s[of]));
    expect(most(many, "commits")).toBeLessThanOrEqual(SLICE.commits);
    // A run's rows per commit differ (its first commit creates its history): one slice holds at
    // most a slice's commits, so its rows are bounded alike at any run count.
    expect(most(many, "rows")).toBeLessThanOrEqual(most(few, "rows") * 1.5);
    expect(most(many, "reads")).toBeLessThanOrEqual(most(few, "reads") * 1.5);
  }, 20_000);
});

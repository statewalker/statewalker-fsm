// The summary of a state's children by status (src/core/children-summary.ts; statewalker-fsm#280):
// what `children:<state>` reads, kept by the engine as its children change, so a join reads one
// value however many children there are.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { setup, user } from "../../src/conformance/engine-scenarios.ts";
import { countingLoader, newScaleWork } from "../../src/conformance/index.ts";
import { fanLibrary } from "../../src/conformance/spawn-scenarios.ts";
import { ChildrenSummaries, emptySummary } from "../../src/core/children-summary.ts";
import { filesRunStore, importLoader } from "../../src/core/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const spread = (visit: number) => ({ instance: "root", state: "Spread", visit });

describe("ChildrenSummaries", () => {
  it("counts a state's children by status as they are spawned, start and end", () => {
    const s = new ChildrenSummaries();
    expect(s.of("root", "Spread", 1)).toEqual(emptySummary());
    s.count("root.1", spread(1), "waiting");
    s.count("root.2", spread(1), "waiting");
    s.count("root.3", spread(1), "waiting");
    s.count("root.1", spread(1), "running");
    s.count("root.1", spread(1), "completed");
    s.count("root.2", spread(1), "failed");
    s.count("root.3", spread(1), "cancelled");
    expect(s.of("root", "Spread", 1)).toEqual({
      total: 3,
      waiting: 0,
      running: 0,
      completed: 1,
      failed: 1,
      cancelled: 1,
      terminated: 0,
    });
    // Counting a child again at the same status changes nothing.
    s.count("root.1", spread(1), "completed");
    expect(s.of("root", "Spread", 1).completed).toBe(1);
  });

  it("is frozen, and a new object after each change: a trigger's snapshot sees it change", () => {
    const s = new ChildrenSummaries();
    s.count("root.1", spread(1), "running");
    const before = s.of("root", "Spread", 1);
    expect(Object.isFrozen(before)).toBe(true);
    expect(s.of("root", "Spread", 1)).toBe(before);
    s.count("root.1", spread(1), "completed");
    expect(s.of("root", "Spread", 1)).not.toBe(before);
  });

  it("is the summary of the visit asked for: a later visit starts afresh, an earlier one's children no longer count", () => {
    const s = new ChildrenSummaries();
    s.count("root.1", spread(1), "completed");
    expect(s.of("root", "Spread", 1)).toMatchObject({ total: 1, completed: 1 });
    // Visit 2 entered, nothing spawned yet: empty, not visit 1's.
    expect(s.of("root", "Spread", 2)).toEqual(emptySummary());
    s.count("root.2", spread(2), "running");
    expect(s.of("root", "Spread", 2)).toMatchObject({ total: 1, running: 1 });
    // A child of the first visit ending late (cancelled) is not counted in the second.
    s.count("root.1", spread(1), "cancelled");
    expect(s.of("root", "Spread", 2)).toMatchObject({ total: 1, running: 1, cancelled: 0 });
  });

  it("keeps each instance's states apart", () => {
    const s = new ChildrenSummaries();
    s.count("root.1", spread(1), "running");
    s.count("root.2", { instance: "root", state: "Other", visit: 1 }, "running");
    s.count("root.1.1", { instance: "root.1", state: "Spread", visit: 1 }, "running");
    expect(s.of("root", "Spread", 1).total).toBe(1);
    expect(s.of("root", "Other", 1).total).toBe(1);
    expect(s.of("root.1", "Spread", 1).total).toBe(1);
  });
});

// --- In the engine: a join reads `children:<state>` -----------------------------------------

const host = { bundler: nodeBundler(), runStore: () => filesRunStore(new MemFilesApi()) };

/** Fan, joined on the summary of Spread's children; the summaries it saw go to `__seen`. */
const summaryJoin = {
  "Fan/triggers/spread.ts": [
    `import { observe } from "@statewalker/fsm-process.core/triggers";`,
    `export const Spread = observe({ watch: ["children:Spread", "var:items"] }, (d) => {`,
    `  const s = d.get("children:Spread") as any;`,
    `  ((globalThis as any).__seen ??= []).push(s);`,
    `  const n = (d.get("var:items") as unknown[]).length;`,
    `  return s.completed === n ? { event: "joined", assign: { joined: true } } : undefined;`,
    `});`,
    `export const Failed = observe({ watch: [] }, () => "failed");`,
    ``,
  ].join("\n"),
};

describe("children:<state> in the engine", () => {
  it("is the summary of the visit's children: a join on it fires once every child completed", async () => {
    (globalThis as { __seen?: unknown[] }).__seen = [];
    const s = await setup(
      host,
      { ...fanLibrary(), ...summaryJoin },
      { limits: { concurrency: 2 } },
    );
    const run = await s.engine.start({
      process: s.hashes.get("Fan") as string,
      actor: user,
      runId: "r1",
      parameters: { items: ["a", "b", "c", "d", "e"] },
    });
    expect(await run.finished).toEqual({ status: "completed", event: "joined" });
    const seen = (globalThis as unknown as { __seen: Array<Record<string, number>> }).__seen;
    expect(seen.at(-1)).toEqual({
      total: 5,
      waiting: 0,
      running: 0,
      completed: 5,
      failed: 0,
      cancelled: 0,
      terminated: 0,
    });
    // Its counts always add up to its total.
    for (const x of seen) {
      const sum = x.waiting + x.running + x.completed + x.failed + x.cancelled + x.terminated;
      expect(sum).toBe(x.total);
    }
  });

  it("is read in constant input per evaluation, however many children (a CI-sized count)", async () => {
    const inputsPerEvaluation = async (n: number) => {
      const work = newScaleWork();
      const s = await setup(
        host,
        { ...fanLibrary(), ...summaryJoin },
        {
          loader: (bundles) =>
            countingLoader(
              importLoader(async (hash) => bundles.get(hash)),
              work,
            ),
        },
      );
      const run = await s.engine.start({
        process: s.hashes.get("Fan") as string,
        actor: user,
        runId: "r1",
        parameters: { items: Array.from({ length: n }, (_, i) => `i${i}`) },
      });
      expect(await run.finished).toEqual({ status: "completed", event: "joined" });
      return { inputs: work.triggerInputs, evaluations: work.triggerEvaluations };
    };
    const small = await inputsPerEvaluation(10);
    const big = await inputsPerEvaluation(80);
    // Spread's evaluations get two values (the summary and the items); the children's get one.
    expect(big.inputs / big.evaluations).toBeLessThanOrEqual(2);
    expect(big.inputs / big.evaluations).toBeLessThanOrEqual(
      small.inputs / small.evaluations + 0.5,
    );
  });

  it("starts afresh when the state is entered again: a join never reads the earlier visit's children", async () => {
    (globalThis as { __seen?: unknown[] }).__seen = [];
    const fan = fanLibrary();
    const chart = JSON.parse(fan["Fan/process.fsm.json"]);
    chart.transitions = [
      ["", "*", "Spread"],
      ["Spread", "joined", "Check"],
      ["Check", "again", "Spread"],
      ["Check", "done", ""],
    ];
    chart.states = [
      ...chart.states.filter((st: { key: string }) => st.key === "Spread"),
      {
        key: "Check",
        description: "Loop once.",
        outcome: "Looped.",
        events: { again: "Again.", done: "Done." },
      },
    ];
    const files = {
      ...fan,
      "Fan/process.fsm.json": `${JSON.stringify(chart, null, 2)}\n`,
      "Fan/handlers/main/spread.ts": [
        `export async function Spread(ctx: any) {`,
        `  for (let i = 0; i < 2; i++) ctx.spawn("child-" + ctx.visit + "-" + i, { process: "Child", parameters: { prefix: "r" }, item: "v" + ctx.visit + i });`,
        `}`,
        ``,
      ].join("\n"),
      "Fan/triggers/spread.ts": [
        `import { observe } from "@statewalker/fsm-process.core/triggers";`,
        `export const Spread = observe({ watch: ["children:Spread"] }, (d) => {`,
        `  const s = d.get("children:Spread") as any;`,
        `  ((globalThis as any).__seen ??= []).push([d.get("state:visit"), s]);`,
        `  return s.total === 2 && s.completed === 2`,
        `    ? { event: "joined", assign: { joined: d.get("state:visit") } }`,
        `    : undefined;`,
        `});`,
        `export const Check = observe({ watch: [] }, (d) => ((d.get("state:visit") as number) < 2 ? "again" : "done"));`,
        ``,
      ].join("\n"),
    };
    delete (files as Record<string, string>)["Fan/triggers/recover.ts"];
    const s = await setup(host, files);
    const run = await s.engine.start({
      process: s.hashes.get("Fan") as string,
      actor: user,
      runId: "r1",
      parameters: {},
    });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    const seen = (globalThis as unknown as { __seen: Array<[number, Record<string, number>]> })
      .__seen;
    const second = seen.filter(([visit]) => visit === 2).map(([, summary]) => summary);
    // Visit 2's first read is of its own children (none yet), not visit 1's two completed ones.
    expect(second[0].completed).toBe(0);
    expect(second.at(-1)).toMatchObject({ total: 2, completed: 2 });
  });
});

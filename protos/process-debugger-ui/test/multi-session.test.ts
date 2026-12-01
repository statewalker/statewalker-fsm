import { describe, expect, it } from "vitest";
import { RUNS } from "@/multi/product-report-runs";
import { MultiSession } from "@/multi/session";

const ids = (runIndex: number) => Object.keys(RUNS[runIndex].instances).sort();
const stepOf = (s: MultiSession, instance: string, event: string) => s.run.steps.findIndex((x) => x.instance === instance && x.event === event);

describe("multi-process runs", () => {
  it("spawn different child processes depending on the run", () => {
    expect(ids(0)).toEqual([
      "ExtractSection#Performance",
      "ExtractSection#Projects",
      "ExtractSection#Risks",
      "FactCheck#deployment-of-acme",
      "FactCheck#growth-18-2",
      "ProductReport",
      "ResolveGap#Risks",
    ]);
    expect(ids(2)).toEqual(["ExtractSection#Performance", "ExtractSection#Risks", "ProductReport", "ResolveGap#Risks"]);
  });

  it("run children in parallel, inside the spawning state of their parent", () => {
    const run = RUNS[0];
    const spawn = run.steps.findIndex((s) => s.event === "sourcesMapped");
    const join = run.steps.findIndex((s) => s.event === "sectionsExtracted");
    for (const id of ["ExtractSection#Performance", "ExtractSection#Projects", "ExtractSection#Risks"]) {
      expect(run.instances[id]).toMatchObject({ parent: "ProductReport", spawnedIn: "ExtractSections", spawnedAt: spawn });
      expect(run.instances[id].endedAt).toBeLessThan(join);
    }
    const owners = run.steps.slice(spawn + 1, join).map((s) => s.instance);
    expect(owners.indexOf("ExtractSection#Projects")).toBeLessThan(owners.lastIndexOf("ExtractSection#Performance")); // interleaved
  });
});

describe("MultiSession", () => {
  it("starts before the first step, with only the root process", () => {
    const s = new MultiSession(RUNS);
    expect(s.state.cursor).toBe(-1);
    expect(s.focus()).toBe("ProductReport");
    expect(
      Object.values(s.run.instances)
        .filter((i) => s.alive(i))
        .map((i) => i.id),
    ).toEqual(["ProductReport"]);
  });

  it("step over a spawning state runs all its children and stops at the parent's next event", () => {
    const s = new MultiSession(RUNS);
    s.jumpTo(stepOf(s, "ProductReport", "sourcesMapped"));
    s.pin("ProductReport");
    s.stepOver();
    expect(s.run.steps[s.state.cursor].event).toBe("sectionsExtracted");
  });

  it("the stack runs from the focused child's state up through the state of its parent that spawned it", () => {
    const s = new MultiSession(RUNS);
    s.jumpTo(stepOf(s, "ResolveGap#Risks", "nothingFound"));
    expect(s.focus()).toBe("ResolveGap#Risks");
    expect(s.stack().map((f) => `${f.instance}:${f.key}`)).toEqual(["ResolveGap#Risks:AskAnalyst", "ExtractSection#Risks:FillGap", "ProductReport:ExtractSections"]);
  });

  it("a spawn breakpoint stops where a child process of that definition is started", () => {
    const s = new MultiSession(RUNS);
    s.setRun("run-2");
    s.toggleBreakpoint("spawn", "ExtractSection", "FactCheck");
    s.pin("ProductReport");
    while (s.state.stopReason !== "end" && !s.state.stopReason.startsWith("breakpoint")) s.stepOver();
    expect(s.run.steps[s.state.cursor].spawned).toEqual(["FactCheck#ratio-1-9x"]);
  });
});

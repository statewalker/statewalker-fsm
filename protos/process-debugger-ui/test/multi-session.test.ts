import { describe, expect, it } from "vitest";
import { DEFINITIONS } from "@/live/catalog";
import { expandedDef, resolvePath } from "@/multi/model";
import { RUNS } from "@/multi/product-report-runs";
import { MultiSession } from "@/multi/session";
import { walk } from "@/process/model";

const ids = (runIndex: number) => Object.keys(RUNS[runIndex].instances).sort();
const stepOf = (s: MultiSession, instance: string, event: string) =>
  s.run.steps.findIndex((x) => x.instance === instance && x.event === event);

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
    expect(ids(2)).toEqual([
      "ExtractSection#Performance",
      "ExtractSection#Risks",
      "ProductReport",
      "ResolveGap#Risks",
    ]);
  });

  it("run children in parallel, inside the spawning state of their parent", () => {
    const run = RUNS[0];
    const spawn = run.steps.findIndex((s) => s.event === "sourcesMapped");
    const join = run.steps.findIndex((s) => s.event === "sectionsExtracted");
    for (const id of [
      "ExtractSection#Performance",
      "ExtractSection#Projects",
      "ExtractSection#Risks",
    ]) {
      expect(run.instances[id]).toMatchObject({
        parent: "ProductReport",
        spawnedIn: "ExtractSections",
        spawnedAt: spawn,
      });
      expect(run.instances[id].endedAt).toBeLessThan(join);
    }
    const owners = run.steps.slice(spawn + 1, join).map((s) => s.instance);
    expect(owners.indexOf("ExtractSection#Projects")).toBeLessThan(
      owners.lastIndexOf("ExtractSection#Performance"),
    ); // interleaved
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

  it("a spawn breakpoint stops where a child process of that definition is started", () => {
    const s = new MultiSession(RUNS);
    s.setRun("run-2");
    s.toggleBreakpoint("spawn", "ExtractSection", "FactCheck");
    s.pin("ProductReport");
    while (s.state.stopReason !== "end" && !s.state.stopReason.startsWith("breakpoint"))
      s.stepOver();
    expect(s.run.steps[s.state.cursor].spawned).toEqual(["FactCheck#ratio-1-9x"]);
  });
});

describe("spawning states as composites", () => {
  it("a path through a spawning state continues in the processes it spawned", () => {
    const s = new MultiSession(RUNS);
    s.jumpTo(stepOf(s, "ExtractSection#Risks", "sourcesThin"));
    const r = resolvePath(s.run, (i) => s.alive(i), "ProductReport", ["ExtractSections", "Write"]);
    expect(r.def).toBe("ExtractSection");
    expect(r.node.key).toBe("Write");
    expect(r.instances.map((i) => i.id).sort()).toEqual([
      "ExtractSection#Performance",
      "ExtractSection#Projects",
      "ExtractSection#Risks",
    ]);
    expect(
      expandedDef(s.run, "ProductReport")
        .children?.find((c) => c.key === "ExtractSections")
        ?.children?.map((c) => c.key),
    ).toContain("Write");
  });
});

describe("process descriptions (HFSM configs, no run)", () => {
  const def = (id: string) => DEFINITIONS.find((r) => r.id === id) as (typeof DEFINITIONS)[number];

  it("open a state that runs a sub-process into that process's states", () => {
    const run = def("def:product-report:L2");
    const keys = (path: string[]) =>
      resolvePath(run, () => true, run.root, path).node.children?.map((c) => c.key);
    expect(keys(["DataExtraction", "ExtractParts"])).toEqual([
      "SearchPassages",
      "ReadPassages",
      "ExtractFacts",
      "CheckCitations",
      "Reformulate",
      "RecordGap",
    ]);
    expect(
      resolvePath(run, () => true, run.root, ["DataExtraction", "ExtractParts", "ExtractFacts"])
        .def,
    ).toBe("PartExtraction");
  });

  it("cannot be stepped: the session stays before the start", () => {
    const s = new MultiSession([def("def:product-report:L2")]);
    s.stepInto();
    s.stepOver();
    expect(s.state.cursor).toBe(-1);
    expect(s.focus()).toBe("ProductReport");
  });
});

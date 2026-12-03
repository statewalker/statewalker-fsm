import { describe, expect, it } from "vitest";
import { indexStates, loadProcess } from "../src/config.ts";
import { validateTemplateProcess } from "../src/index.ts";
import { buildChartModel, chartPage } from "../src/layers/chart.ts";
import { triggers } from "../src/template/triggers.ts";
import { validateProcess } from "../src/validate.ts";

describe("the process config", () => {
  const config = loadProcess();

  it("passes the 25 fsm-validator rules and the runtime's own rules with no error or warning", () => {
    const v = validateTemplateProcess(config);
    const problems = v.fsm.filter((i) => i.severity === "error" || i.severity === "warning");
    expect(problems).toEqual([]);
    expect(v.process).toEqual([]);
    expect(v.valid).toBe(true);
  });

  it("gives every leaf a stage, a trigger, and inputs/outputs declarations", () => {
    for (const node of indexStates(config).filter((n) => n.isLeaf && n.parent)) {
      expect(node.config.stage, node.key).toBeDefined();
      expect(node.config.trigger, node.key).toBeDefined();
      expect(node.config.inputs, node.key).toBeDefined();
      expect(node.config.outputs, node.key).toBeDefined();
    }
  });

  it("each trigger emits exactly its state's declared events", () => {
    for (const node of indexStates(config).filter((n) => n.isLeaf && n.parent)) {
      const t = triggers[node.config.trigger as string];
      expect(new Set(t.emits), node.key).toEqual(new Set(Object.keys(node.config.events ?? {})));
    }
  });

  it("reports a trigger that emits an undeclared event, and a missing tool", () => {
    const broken = structuredClone(config);
    const failed = broken.states?.find((s) => s.key === "Failed");
    if (failed?.stage) (failed.stage as { tool?: string }).tool = "noSuchTool";
    const v = validateProcess(broken, {
      triggers: { ...triggers, failure: { emits: ["reported", "extra"], run: () => "reported" } },
      tools: ["listExamples", "renderSkeleton", "runGate", "writeHandover", "writeFailure"],
      inputKinds: ["files", "questions", "review"],
    });
    expect(v.valid).toBe(false);
    expect(v.process.map((i) => i.rule).sort()).toEqual(["P3", "P6"]);
  });

  it("draws as a statechart with the active stack highlighted", () => {
    const model = buildChartModel(config);
    expect(model.index.getStatesIds("TemplateBuild", "Build", "Gate", "RunGate").length).toBe(4);
    const html = chartPage(model, { title: "t", active: ["TemplateBuild", "Review"], visited: [], timeline: ["x"], live: false });
    expect(html).toContain("<svg");
    expect(html).toContain('"active"');
  });
});

import { describe, expect, it } from "vitest";
import { DebugSession } from "@/debugger/session";
import { productReport, productReportRun } from "@/process/product-report";

const leaf = (s: DebugSession) => s.step.to.at(-1);
const at = (event: string, nth = 0) => productReportRun.filter((s) => s.event === event)[nth].index;

describe("DebugSession over the product report run", () => {
  it("starts paused on entry, in the first leaf", () => {
    const s = new DebugSession(productReport, productReportRun);
    expect(s.state.cursor).toBe(0);
    expect(leaf(s)).toBe("ListExamples");
  });

  it("step over a sub-process lands on the next state of the same level", () => {
    const s = new DebugSession(productReport, productReportRun);
    s.jumpTo(at("productIdentified")); // in MapSources, before the per-section extraction
    s.stepOver();
    expect(leaf(s)).toBe("Assemble");
  });

  it("step out leaves the parent state, even into the next instance of a per-item sub-process", () => {
    const s = new DebugSession(productReport, productReportRun);
    s.jumpTo(at("passagesFound")); // ExtractSection#Performance › Write
    s.stepOut();
    expect(s.step.to).toContain("ExtractSection#Projects");
  });

  it("a step stops at a breakpoint on the way, and honours its condition", () => {
    const s = new DebugSession(productReport, productReportRun);
    s.toggleBreakpoint("state", "Write");
    s.updateBreakpoint(s.state.breakpoints[0].id, { condition: "passages < 10" });
    s.jumpTo(at("productIdentified"));
    s.stepOver();
    expect(s.state.stopReason).toBe("breakpoint: state Write");
    expect(s.step.to).toContain("ExtractSection#Risks");
  });

  it("the stack lists the active states innermost first, with the step that entered each", () => {
    const s = new DebugSession(productReport, productReportRun);
    s.jumpTo(at("templateDrafted", 1));
    expect(s.stack().map((f) => [f.key, f.enteredAt])).toEqual([
      ["CheckTemplate", at("templateDrafted", 1)],
      ["TemplateGeneration", at("examplesAnalysed")],
      ["ProductReport", 0],
    ]);
  });
});

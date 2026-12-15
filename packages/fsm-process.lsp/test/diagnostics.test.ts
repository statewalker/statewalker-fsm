import { type BuildIssue, validateLibrary } from "@statewalker/fsm-process.core";
import { describe, expect, it } from "vitest";
import { DiagnosticSeverity } from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";
import { diagnosticsOf } from "../src/index.ts";
import { examples, offsetOf } from "./fixtures.ts";

const CHART = "Travel/process.fsm.json";
const MANIFEST = "Travel/process.json";

/** The text a diagnostic's range covers. */
const covered = (text: string, range: { start: unknown; end: unknown }) => {
  const doc = TextDocument.create("file:///x", "json", 0, text);
  return text.slice(
    doc.offsetAt(range.start as { line: number; character: number }),
    doc.offsetAt(range.end as { line: number; character: number }),
  );
};

describe("diagnosticsOf", () => {
  it("places a state's issue on the quoted name of the message, inside that state", async () => {
    const files = await examples((f) => {
      f[CHART] = f[CHART].replace('["Choose", "rail", ""]', '["Choose", "bus", ""]');
    });
    const { issues } = validateLibrary(files);
    const diagnostics = diagnosticsOf(issues, files).get(CHART) ?? [];
    const m2 = diagnostics.find((d) => d.code === "fsm/M2");
    expect(m2).toBeDefined();
    expect(m2?.severity).toBe(DiagnosticSeverity.Warning);
    expect(m2?.source).toBe("fsm-process");
    expect(covered(files[CHART], m2?.range as never)).toBe("bus");
  });

  it("places an issue on a nested state at that state's key", () => {
    const files = {
      [CHART]: JSON.stringify(
        { key: "Travel", states: [{ key: "Choose", states: [{ key: "Inner" }] }] },
        null,
        2,
      ),
    };
    const issue: BuildIssue = {
      rule: "P1",
      severity: "error",
      process: "Travel",
      path: ["Travel", "Choose", "Inner"],
      message: "something about this leaf",
    };
    const [d] = diagnosticsOf([issue], files).get(CHART) ?? [];
    expect(d.severity).toBe(DiagnosticSeverity.Error);
    expect(d.range.start).toEqual(
      TextDocument.create("file:///x", "json", 0, files[CHART]).positionAt(
        offsetOf(files[CHART], '"Inner"') + 1,
      ),
    );
    expect(covered(files[CHART], d.range)).toBe("Inner");
  });

  it("places an issue on a file at that file, on a quoted name it contains", async () => {
    const files = await examples((f) => {
      f[MANIFEST] = f[MANIFEST].replace('"version": 1', '"version": "x"');
    });
    const { issues } = validateLibrary(files);
    const f1 = diagnosticsOf(issues, files)
      .get(MANIFEST)
      ?.find((d) => d.code === "F1");
    expect(f1?.severity).toBe(DiagnosticSeverity.Error);
    expect(f1?.range.start.line).toBe(0);
  });

  it("takes any rule and severity validate reports, without knowing them", () => {
    const files = { [CHART]: '{ "key": "Travel" }', [MANIFEST]: "{}" };
    const issues = [
      { rule: "Z9", severity: "warning", process: "Travel", path: ["Travel"], message: "new" },
      { rule: "Z10", severity: "hint", process: "Travel", path: ["Travel"], message: "newer" },
    ] as unknown as BuildIssue[];
    const diagnostics = diagnosticsOf(issues, files).get(CHART) ?? [];
    expect(diagnostics.map((d) => [d.code, d.severity, d.message])).toEqual([
      ["Z9", DiagnosticSeverity.Warning, "new"],
      ["Z10", DiagnosticSeverity.Information, "newer"],
    ]);
    expect(covered(files[CHART], diagnostics[0].range)).toBe("Travel");
  });

  it("keeps an issue it cannot place, on the process's manifest or the library's first file", () => {
    const files = { "A/process.json": "{}", "B/process.json": "{}" };
    const issues: BuildIssue[] = [
      { rule: "B3", severity: "error", process: "B", path: ["B"], message: "cycle" },
      { rule: "X1", severity: "error", path: [], message: "library-wide" },
    ];
    const byFile = diagnosticsOf(issues, files);
    expect(byFile.get("B/process.json")?.map((d) => d.code)).toEqual(["B3"]);
    expect(byFile.get("A/process.json")?.map((d) => d.code)).toEqual(["X1"]);
  });
});

import { describe, expect, it } from "vitest";
import { RUNS } from "@/multi/product-report-runs";
import { rowId, spansOf, spawnPath, type TrackRow, trackRows } from "@/multi/track-rows";

const run = RUNS[0];
const spans = spansOf(run);
const rows = (open: string[]) =>
  trackRows(
    run,
    spans,
    new Set(open),
    () => true,
    () => true,
  );
const ids = (rs: TrackRow[]) => rs.map((r) => r.id);
const section = run.instances["ExtractSection#Risks"];
const spawning = spawnPath(run, section) as string[];
/** every block is drawn once, whatever is open */
const blockCount = (rs: TrackRow[]) => rs.reduce((n, r) => n + r.blocks.length, 0);

describe("the rows of the flame tracks", () => {
  it("closed: one track per process, sub-processes under their parent, every state stacked in it", () => {
    const rs = rows([]);
    expect(rs.every((r) => r.kind === "process")).toBe(true);
    expect(ids(rs)[0]).toBe("ProductReport");
    expect(rs.find((r) => r.id === section.id)?.depth).toBe(1);
    expect(blockCount(rs)).toBe(spans.length);
    expect(rs[0].lines).toBe(
      Math.max(...spans.filter((s) => s.inst === "ProductReport").map((s) => s.depth)) + 1,
    );
  });

  it("an open process lists its top-level states as rows; its sub-processes stay rows of the process", () => {
    const rs = rows(["ProductReport"]);
    const top = rs.filter((r) => r.kind === "state" && r.inst.id === "ProductReport");
    expect(top.length).toBeGreaterThan(1);
    expect(top.every((r) => r.path.length === 1 && r.depth === 1 && !r.open)).toBe(true);
    expect(rs[0].blocks).toEqual([]);
    // the spawning state is closed: the section is a row of the process, after its states
    const at = ids(rs).indexOf(section.id);
    expect(at).toBeGreaterThan(ids(rs).indexOf(top.at(-1)?.id as string));
    expect(rs[at].depth).toBe(1);
    expect(blockCount(rs)).toBe(spans.length);
  });

  it("an open state lists its sub-states, and the processes it spawned, as its rows", () => {
    const open = [
      "ProductReport",
      ...spawning.map((_, i) => rowId("ProductReport", spawning.slice(0, i + 1))),
    ];
    const rs = rows(open);
    const stateRow = rs.findIndex((r) => r.id === rowId("ProductReport", spawning));
    expect(rs[stateRow].expandable).toBe(true);
    expect(rs[stateRow].blocks.every((b) => b.span.key === spawning.at(-1) && b.line === 0)).toBe(
      true,
    );
    const sectionRow = rs.findIndex((r) => r.id === section.id);
    expect(sectionRow).toBeGreaterThan(stateRow);
    expect(rs[sectionRow].depth).toBe(rs[stateRow].depth + 1);
    expect(blockCount(rs)).toBe(spans.length);
  });

  it("a closed state stacks its sub-states on lines below its own block", () => {
    const rs = rows(["ProductReport"]);
    const nested = rs.find((r) => r.kind === "state" && r.lines > 1) as TrackRow;
    expect(
      nested.blocks
        .filter((b) => b.line === 0)
        .every((b) => b.span.path.length === nested.path.length),
    ).toBe(true);
    expect(nested.blocks.every((b) => b.line === b.span.depth - nested.path.length + 1)).toBe(true);
  });
});

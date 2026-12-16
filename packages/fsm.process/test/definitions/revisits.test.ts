// Which states of a chart can be entered more than once in one instance (A4, statewalker-fsm#420):
// a state on a cycle of its parent's transitions, or any state inside one that is.
import { describe, expect, it } from "vitest";
import { revisitedStates } from "../../src/definitions/revisits.ts";
import type { ProcessState } from "../../src/definitions/types.ts";

const leaf = (key: string): ProcessState => ({ key });
const chart = (
  transitions: [string, string, string][],
  states: ProcessState[] = ["A", "B", "C"].map(leaf),
): ProcessState => ({ key: "P", transitions, states });

const sorted = (set: Set<string>) => [...set].sort();

describe("revisitedStates", () => {
  it("finds none in a straight line", () => {
    const c = chart([
      ["", "*", "A"],
      ["A", "next", "B"],
      ["B", "next", "C"],
      ["C", "done", ""],
    ]);
    expect(sorted(revisitedStates(c))).toEqual([]);
  });

  it("finds the states of a send-back loop, not those before or after it", () => {
    const c = chart([
      ["", "*", "A"],
      ["A", "next", "B"],
      ["B", "next", "C"],
      ["C", "back", "B"],
      ["C", "done", ""],
    ]);
    expect(sorted(revisitedStates(c))).toEqual(["P/B", "P/C"]);
  });

  it("finds a self-loop and a wildcard source's target", () => {
    expect(
      sorted(
        revisitedStates(
          chart([
            ["", "*", "A"],
            ["A", "again", "A"],
            ["A", "next", "B"],
          ]),
        ),
      ),
    ).toEqual(["P/A"]);
    expect(
      sorted(
        revisitedStates(
          chart([
            ["", "*", "A"],
            ["A", "next", "B"],
            ["*", "reset", "C"],
          ]),
        ),
      ),
    ).toEqual(["P/C"]);
  });

  it("re-enters every state inside a composite that can be visited again", () => {
    const inner: ProcessState = {
      key: "Work",
      transitions: [
        ["", "*", "X"],
        ["X", "next", "Y"],
        ["Y", "done", ""],
      ],
      states: [leaf("X"), leaf("Y")],
    };
    const c = chart(
      [
        ["", "*", "Work"],
        ["Work", "done", "Check"],
        ["Check", "again", "Work"],
        ["Check", "ok", ""],
      ],
      [inner, leaf("Check")],
    );
    expect(sorted(revisitedStates(c))).toEqual(["P/Check", "P/Work", "P/Work/X", "P/Work/Y"]);
  });

  it("does not count the engine's cancel, delivered once per instance (review H4)", () => {
    const c = chart([
      ["", "*", "A"],
      ["A", "ok", "B"],
      ["B", "ok", ""],
      ["*", "cancel", "C"],
      ["C", "done", ""],
    ]);
    expect(sorted(revisitedStates(c))).toEqual([]);
  });

  it("ignores transitions that name no child", () => {
    const c = chart([
      ["", "*", "A"],
      ["A", "next", "Nowhere"],
      ["Nowhere", "back", "A"],
    ]);
    expect(sorted(revisitedStates(c))).toEqual([]);
  });
});

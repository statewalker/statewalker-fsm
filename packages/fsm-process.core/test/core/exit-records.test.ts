// The exit records' owner (core/exit-records.ts): cleanup and transition records are copied with
// their own fields only, and a malformed one read from a snapshot or an entry is an error.
import { describe, expect, it } from "vitest";
import { isMove, moveTarget, newCleanup, pendingCleanups } from "../../src/core/exit-records.ts";
import {
  copyTransition,
  pathOf,
  putCleanup,
  readCleanup,
  readCleanups,
  readTransition,
} from "../../src/core/index.ts";
import { moveOps } from "../../src/core/transition.ts";

describe("cleanup records", () => {
  it("are made from a key, a kind and JSON params; anything else is refused", () => {
    expect(newCleanup("Work", 2, "tmp", "removeFolder", { path: "tmp" })).toEqual({
      state: "Work",
      visit: 2,
      key: "tmp",
      kind: "removeFolder",
      params: { path: "tmp" },
    });
    expect(() => newCleanup("Work", 1, "", "k")).toThrow(/key/);
    expect(() => newCleanup("Work", 1, "a", 3)).toThrow(/kind/);
    expect(() => newCleanup("Work", 1, "a", "k", [1])).toThrow(/not an object/);
    expect(() => newCleanup("Work", 1, "a", "k", { n: 1n })).toThrow(/not JSON/);
  });

  it("are put by state, visit and key; pending ones run newest first", () => {
    const records = [newCleanup("W", 1, "a", "k"), newCleanup("W", 1, "b", "k")];
    expect(putCleanup(records, newCleanup("W", 1, "a", "k"))).toBe(false);
    expect(putCleanup(records, { ...newCleanup("W", 1, "a", "k"), done: true })).toBe(true);
    expect(putCleanup(records, newCleanup("W", 2, "a", "k"))).toBe(true);
    expect(pendingCleanups(records, "W", 1).map((r) => r.key)).toEqual(["b"]);
    expect(pendingCleanups(records, "W", 2).map((r) => r.key)).toEqual(["a"]);
  });

  it("read back checked, with only their own fields", () => {
    const record = { state: "W", visit: 1, key: "a", kind: "k", params: {}, done: true, x: 1 };
    expect(readCleanup(record)).toEqual({
      state: "W",
      visit: 1,
      key: "a",
      kind: "k",
      params: {},
      done: true,
    });
    expect(() => readCleanup({ ...record, done: false })).toThrow(/not a cleanup record/);
    expect(() => readCleanup({ ...record, params: "x" })).toThrow(/not a cleanup record/);
    expect(readCleanups(undefined)).toEqual([]);
    expect(() => readCleanups({})).toThrow(/not a list/);
  });
});

describe("transition records", () => {
  const t = {
    event: "done",
    source: "trigger" as const,
    from: ["P", "Outer", "Work"],
    ops: [
      { op: "exit" as const, state: "Work" },
      { op: "exit" as const, state: "Outer" },
      { op: "enter" as const, state: "After" },
    ],
    done: 1,
  };

  it("give the path between their exits", () => {
    expect(pathOf(t)).toEqual(["P", "Outer"]);
    expect(pathOf({ ...t, done: 0 })).toEqual(["P", "Outer", "Work"]);
  });

  it("read back checked, with only their own fields", () => {
    expect(readTransition({ ...t, extra: 1 })).toEqual(t);
    expect(copyTransition({ ...t, end: "terminated" })).toEqual({ ...t, end: "terminated" });
    for (const bad of [
      { ...t, source: "nowhere" },
      { ...t, done: 3 },
      { ...t, done: -1 },
      { ...t, ops: [{ op: "jump", state: "X" }] },
      { ...t, end: "completed" },
      { ...t, from: "P" },
    ]) {
      expect(() => readTransition(bad)).toThrow(/not a transition record/);
    }
  });
});

describe("a debugger's move as a transition record (statewalker-fsm#151)", () => {
  const move = (from: string[], path: string[]) => ({
    event: "",
    source: "moved" as const,
    from,
    ops: moveOps(from, path),
    done: 0,
  });

  it("exits below the shared path, leaf first, and enters the target's states", () => {
    expect(moveOps(["P", "A", "A1"], ["P", "B", "B1"])).toEqual([
      { op: "exit", state: "A1" },
      { op: "exit", state: "A" },
      { op: "enter", state: "B" },
      { op: "enter", state: "B1" },
    ]);
  });

  it("restarts the leaf when moved onto the active path", () => {
    expect(moveOps(["P", "A", "A1"], ["P", "A", "A1"])).toEqual([
      { op: "exit", state: "A1" },
      { op: "enter", state: "A1" },
    ]);
  });

  it("gives its target from what it keeps and what it enters, at any point of its exits", () => {
    for (const [from, path] of [
      [
        ["P", "A", "A1"],
        ["P", "B", "B1"],
      ],
      [
        ["P", "A", "A1"],
        ["P", "A", "A2"],
      ],
      [
        ["P", "A", "A1"],
        ["P", "A", "A1"],
      ],
    ]) {
      const t = move(from, path);
      expect(isMove(t)).toBe(true);
      expect(moveTarget(t)).toEqual(path);
      expect(moveTarget(readTransition({ ...t, done: 1 }))).toEqual(path);
    }
    expect(isMove({ ...move(["P", "A"], ["P", "B"]), source: "forced" })).toBe(false);
  });
});

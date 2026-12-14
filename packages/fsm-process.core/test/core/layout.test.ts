import { describe, expect, it } from "vitest";
import {
  childInstancePath,
  chunkName,
  chunkPath,
  chunkStamp,
  dataPath,
  inputsFile,
  instanceDepth,
  instanceFilePath,
  isInstancePath,
  isWithinInstance,
  logFolder,
  parseRunPath,
  ROOT_INSTANCE,
  RUN_RECORD,
  runFolder,
  runIndexPath,
  runOfIndexFile,
  sharedPath,
  snapshotPath,
} from "../../src/core/index.ts";

const stamp = "20261210T081608123Z-000000";

describe("run repository layout", () => {
  it("builds the paths of a run folder and the run index", () => {
    expect(runFolder("r1")).toBe("/runs/r1");
    expect(RUN_RECORD).toBe("run.json");
    expect(snapshotPath("root.2")).toBe("instances/root.2/snapshot.json");
    expect(logFolder("r1", "root")).toBe("/runs/r1/instances/root/log");
    expect(chunkPath("root", chunkName(stamp))).toBe(`instances/root/log/${stamp}.jsonl`);
    expect(dataPath("root", "a/b.txt")).toBe("instances/root/data/a/b.txt");
    expect(instanceFilePath("root", inputsFile("q1", "x.png"))).toBe(
      "instances/root/inputs/q1/x.png",
    );
    expect(sharedPath("s.json")).toBe("shared/s.json");
    expect(runIndexPath("r1", 1765700000000)).toBe("/index/runs/0001765700000000-r1.json");
  });

  it("reads back chunk stamps and run index file names", () => {
    expect(chunkStamp(chunkName(stamp))).toBe(stamp);
    expect(chunkStamp("notes.txt")).toBeUndefined();
    expect(runOfIndexFile("r1.json")).toBe("r1");
    expect(runOfIndexFile("r1.tmp")).toBeUndefined();
  });

  it("parses each path it builds, relative to the run folder", () => {
    expect(parseRunPath(RUN_RECORD)).toEqual({ kind: "record" });
    expect(parseRunPath(snapshotPath("root.1"))).toEqual({ kind: "snapshot", instance: "root.1" });
    expect(parseRunPath(chunkPath("root", "a.jsonl"))).toEqual({
      kind: "log",
      instance: "root",
      name: "a.jsonl",
    });
    expect(parseRunPath(dataPath("root", "a/b"))).toEqual({
      kind: "data",
      instance: "root",
      path: "a/b",
    });
    expect(parseRunPath(instanceFilePath("root", inputsFile("q", "n")))).toEqual({
      kind: "inputs",
      instance: "root",
      path: "q/n",
    });
    expect(parseRunPath(sharedPath("x/y"))).toEqual({ kind: "shared", path: "x/y" });
    for (const other of ["instances/root", "instances/root/other/x", "shared", ".git/HEAD"]) {
      expect(parseRunPath(other), other).toBeUndefined();
    }
  });
});

describe("instance paths (statewalker-fsm#179)", () => {
  it("names the root instance and builds a child's path from its parent's and its number", () => {
    expect(ROOT_INSTANCE).toBe("root");
    expect(isInstancePath(ROOT_INSTANCE)).toBe(true);
    expect(childInstancePath(ROOT_INSTANCE, 2)).toBe("root.2");
    expect(childInstancePath("root.2", 10)).toBe("root.2.10");
    expect(isInstancePath(childInstancePath("root.2", 10))).toBe(true);
  });

  it("tells an instance's depth and whether it is within another's tree", () => {
    expect(instanceDepth("root")).toBe(1);
    expect(instanceDepth("root.2.1")).toBe(3);
    expect(isWithinInstance("root", "root")).toBe(true);
    expect(isWithinInstance("root.2.1", "root")).toBe(true);
    expect(isWithinInstance("root.2.1", "root.2")).toBe(true);
    expect(isWithinInstance("root.20", "root.2")).toBe(false);
    expect(isWithinInstance("root", "root.2")).toBe(false);
  });
});

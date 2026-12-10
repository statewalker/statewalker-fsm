import { describe, expect, it } from "vitest";
import {
  chunkName,
  chunkPath,
  chunkStamp,
  dataPath,
  inputsFile,
  instanceFilePath,
  logFolder,
  parseRunPath,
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
    expect(runIndexPath("r1")).toBe("/index/runs/r1.json");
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

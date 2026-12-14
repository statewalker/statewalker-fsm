// Child ids of a fixed width (statewalker-fsm#243): each level's segment is the child's number,
// zero-padded to the width its parent's process declares (`childIdWidth` in process.json), so the
// ids, and the folders named by them, sort in creation order.
import { describe, expect, it } from "vitest";
import {
  childInstancePath,
  childSegment,
  compareInstances,
  DEFAULT_CHILD_ID_WIDTH,
  decodeJobRecord,
  encodeInstanceId,
  encodeJobRecord,
  instanceFolderName,
  instanceOfFolder,
  isInstancePath,
  type JobRecord,
  parseRunPath,
  snapshotPath,
} from "../../src/core/index.ts";
import { MAX_CHILD_ID_WIDTH, manifestProblems } from "../../src/definitions/index.ts";
import type { HistoryEntry, SnapshotRecord } from "../../src/history/index.ts";
import { decodeEntry, encodeEntry } from "../../src/history/log.ts";
import { decodeSnapshot, encodeRecordFile } from "../../src/history/run-files.ts";

/** The ids of `count` children of `parent`, in creation order. */
const children = (parent: string, count: number, width: number) =>
  Array.from({ length: count }, (_, i) => childInstancePath(parent, i + 1, width));

describe("child id segments of a fixed width (statewalker-fsm#243)", () => {
  it("pads each segment to its width; width 1, the default, is the bare number", () => {
    expect(DEFAULT_CHILD_ID_WIDTH).toBe(1);
    expect(childSegment(3, 4)).toBe("0003");
    expect(childSegment(15, 2)).toBe("15");
    expect(childInstancePath("root", 2, 4)).toBe("root.0002");
    expect(childInstancePath("root.0002", 15, 2)).toBe("root.0002.15");
    expect(childInstancePath("root.2", 10)).toBe("root.2.10");
    expect(() => childSegment(0, 2)).toThrow();
    expect(() => childSegment(1, MAX_CHILD_ID_WIDTH + 1)).toThrow();
  });

  it("padded ids are instance paths; an all-zero segment is not", () => {
    for (const id of ["root.0001", "root.01.002.0003", "root.10", "root.0010"]) {
      expect(isInstancePath(id)).toBe(true);
    }
    for (const id of ["root.0", "root.00", "root.1.000", "root.a1", "root.-1", "root..1"]) {
      expect(isInstancePath(id)).toBe(false);
    }
  });

  it("ids of one width sort in creation order as plain strings, at every level", () => {
    for (const width of [2, 3, 4]) {
      const ids = children("root", 99, width).flatMap((child) => [
        child,
        ...children(child, 12, width),
      ]);
      expect([...ids].sort()).toEqual(ids);
      expect([...ids].sort(compareInstances)).toEqual(ids);
      // Folder names are the ids while short: a listing of `instances/` is in creation order.
      expect(ids.map(instanceFolderName).sort()).toEqual(ids.map(instanceFolderName));
    }
  });

  it("levels may have different widths", () => {
    const ids = children("root", 12, 2).flatMap((c) => [c, ...children(c, 12, 4)]);
    expect([...ids].sort()).toEqual(ids);
  });

  it("a counter past its width grows the segment: ids stay unique and in engine order", () => {
    const ids = children("root", 120, 2);
    expect(ids[98]).toBe("root.99");
    expect(ids[99]).toBe("root.100");
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every(isInstancePath)).toBe(true);
    // The engine's order (compareInstances) is the creation order still; plain string order is
    // not past the width (`root.100` < `root.99`).
    expect([...ids].reverse().sort(compareInstances)).toEqual(ids);
  });

  it("files of padded instances round-trip: log lines, snapshots, job records, instance.id", async () => {
    const parent = `root${".0007".repeat(60)}`;
    const id = childInstancePath(parent, 15, 4);
    const start = {
      stamp: "s1",
      type: "start",
      instance: id,
      process: "P",
      hash: "h",
      variables: {},
      actor: { kind: "person", id: "a" },
      parent: { instance: parent, state: "S", visit: 1 },
    } as HistoryEntry;
    expect(decodeEntry(encodeEntry(start, id), id)).toEqual(start);
    const snap = {
      instance: id,
      process: "P",
      hash: "h",
      step: 1,
      status: "running",
      machine: { path: [] },
      visits: {},
      variables: {},
      parent: { instance: parent, state: "S", visit: 1 },
      stamp: "s1",
    } as SnapshotRecord;
    expect(decodeSnapshot(encodeRecordFile({ kind: "snapshot", record: snap }), id)).toEqual(snap);
    const record = {
      version: 2,
      key: "c0",
      kind: "spawn",
      input: {},
      digest: "sha256:0",
      recovery: "probe",
      by: { state: "S", visit: 1 },
      status: "done",
      attempts: [],
      handle: id,
      outcome: { instance: id, status: "completed" },
    } as JobRecord;
    const text = encodeJobRecord(record, parent);
    expect(JSON.parse(text).child).toBe("0015");
    expect(decodeJobRecord(text, parent)).toEqual(record);
    // A hashed folder (the id is past the folder name limit) names its parent's and its segment.
    expect(instanceFolderName(id)).toMatch(/^~/);
    const files = new Map<string, Uint8Array>();
    for (let at = id; at.length > 254; at = at.slice(0, at.lastIndexOf("."))) {
      files.set(`instances/${instanceFolderName(at)}/instance.id`, encodeInstanceId(at));
    }
    const stored = new TextDecoder().decode(
      files.get(`instances/${instanceFolderName(id)}/instance.id`),
    );
    expect(stored.trim().endsWith("/0015")).toBe(true);
    expect(await instanceOfFolder(instanceFolderName(id), async (p) => files.get(p))).toBe(id);
    expect(parseRunPath(snapshotPath("root.0002"))).toEqual({
      kind: "snapshot",
      instance: "root.0002",
    });
  });

  it("process.json declares its children's width: an integer from 1 to the maximum", () => {
    const base = { name: "P", version: 1, description: "P." };
    expect(manifestProblems({ ...base, childIdWidth: 4 }, "P")).toEqual([]);
    expect(manifestProblems({ ...base, childIdWidth: MAX_CHILD_ID_WIDTH }, "P")).toEqual([]);
    for (const bad of [0, 2.5, "4", MAX_CHILD_ID_WIDTH + 1]) {
      expect(manifestProblems({ ...base, childIdWidth: bad }, "P")).toEqual([
        `childIdWidth must be an integer from 1 to ${MAX_CHILD_ID_WIDTH}`,
      ]);
    }
  });
});

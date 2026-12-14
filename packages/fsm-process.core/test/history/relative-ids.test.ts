// Ids relative to the instance folder (statewalker-fsm#243, option a): what the files store, and
// that layout 1's files (ids whole) still read the same.
import { describe, expect, it } from "vitest";
import {
  decodeJobRecord,
  encodeInstanceId,
  encodeJobRecord,
  instanceFolderName,
  instanceOfFolder,
  type JobRecord,
} from "../../src/core/index.ts";
import type { HistoryEntry, SnapshotRecord } from "../../src/history/index.ts";
import { decodeEntry, encodeEntry } from "../../src/history/log.ts";
import { decodeSnapshot, encodeRecordFile } from "../../src/history/run-files.ts";

const deep = `root${".1".repeat(200)}`;
const parent = deep.slice(0, -2);

describe("ids relative to the instance folder (statewalker-fsm#243)", () => {
  it("log lines hold no instance nor parent, and read back whole", () => {
    const start = {
      stamp: "s1",
      type: "start",
      instance: deep,
      process: "P",
      hash: "h",
      variables: {},
      actor: { kind: "person", id: "a" },
      parent: { instance: parent, state: "S", visit: 1 },
    } as HistoryEntry;
    const line = encodeEntry(start, deep);
    expect(line).not.toContain("root");
    expect(decodeEntry(line, deep)).toEqual(start);
    // Layout 1: the line holds them.
    expect(decodeEntry(JSON.stringify(start), deep)).toEqual(start);
  });

  it("snapshots hold no instance nor parent, and read back whole", () => {
    const snap = {
      instance: deep,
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
    const bytes = encodeRecordFile({ kind: "snapshot", record: snap });
    expect(new TextDecoder().decode(bytes)).not.toContain("root");
    expect(decodeSnapshot(bytes, deep)).toEqual(snap);
    expect(decodeSnapshot(JSON.stringify(snap), deep)).toEqual(snap);
  });

  it("a spawn's job record stores its child by segment (version 2), and reads version 1", () => {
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
      handle: `${parent}.3`,
      outcome: { instance: `${parent}.3`, status: "completed" },
    } as JobRecord;
    const text = encodeJobRecord(record, parent);
    expect(text).not.toContain("root");
    expect(JSON.parse(text).child).toBe("3");
    expect(decodeJobRecord(text, parent)).toEqual(record);
    expect(decodeJobRecord(JSON.stringify({ ...record, version: 1 }), parent)).toEqual(record);
  });

  it("a hashed folder's instance.id names its parent's folder, read through it", async () => {
    const files = new Map<string, Uint8Array>();
    for (let id = deep; id.length > 254; id = id.slice(0, -2)) {
      files.set(`instances/${instanceFolderName(id)}/instance.id`, encodeInstanceId(id));
    }
    const text = new TextDecoder().decode(
      files.get(`instances/${instanceFolderName(deep)}/instance.id`),
    );
    expect(text.length).toBeLessThan(50);
    const read = async (p: string) => files.get(p);
    expect(await instanceOfFolder(instanceFolderName(deep), read)).toBe(deep);
    // Layout 1: the whole path.
    const old = new Map([[`instances/${instanceFolderName(deep)}/instance.id`, `${deep}\n`]]);
    expect(await instanceOfFolder(instanceFolderName(deep), async (p) => old.get(p))).toBe(deep);
  });
});

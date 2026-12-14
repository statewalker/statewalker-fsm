import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nodeRunStore } from "@statewalker/fsm-process.core/node";
import { afterEach, describe, expect, it } from "vitest";
import { readBatches, writeBatch } from "./scale/store-transfer.ts";

const dirs: string[] = [];
const store = async () => {
  const dir = await mkdtemp(join(tmpdir(), "fsm-transfer-"));
  dirs.push(dir);
  return nodeRunStore(dir);
};
afterEach(async () => {
  for (const dir of dirs.splice(0)) await rm(dir, { recursive: true, force: true });
});

const bytes = (text: string) => new TextEncoder().encode(text);
async function text(files: { read(path: string): AsyncIterable<Uint8Array> }, path: string) {
  const parts: Uint8Array[] = [];
  for await (const part of files.read(path)) parts.push(part);
  return Buffer.concat(parts).toString("utf8");
}

describe("the transfer of a run store's files", () => {
  it("copies every file, binary ones and nested ones, into another store", async () => {
    const from = await store();
    await from.files.write("runs/a/run.json", [bytes('{"run":"a"}')]);
    await from.files.write("runs/a/.git/objects/ab/cdef", [new Uint8Array([0, 255, 1, 128])]);
    await from.files.write("runs/b/instances/root/log/1.jsonl", [bytes("é\n")]);
    const to = await store();
    for await (const batch of readBatches(from.files, { bytes: 1 << 20 })) {
      await writeBatch(to.files, batch);
    }
    expect(await text(to.files, "runs/a/run.json")).toBe('{"run":"a"}');
    expect(await text(to.files, "runs/b/instances/root/log/1.jsonl")).toBe("é\n");
    const parts: Uint8Array[] = [];
    for await (const part of to.files.read("runs/a/.git/objects/ab/cdef")) parts.push(part);
    expect([...Buffer.concat(parts)]).toEqual([0, 255, 1, 128]);
  });

  it("cuts the files into batches of about the given size", async () => {
    const from = await store();
    for (let i = 0; i < 10; i++) await from.files.write(`f${i}`, [bytes("x".repeat(100))]);
    const batches: string[] = [];
    for await (const batch of readBatches(from.files, { bytes: 300 })) batches.push(batch);
    expect(batches.length).toBeGreaterThanOrEqual(3);
    const to = await store();
    let written = 0;
    for (const batch of batches) written += await writeBatch(to.files, batch);
    expect(written).toBe(10);
  });

  it("refuses what is not a batch", async () => {
    const to = await store();
    await expect(writeBatch(to.files, '{"format":2}')).rejects.toThrow(/batch/);
  });
});

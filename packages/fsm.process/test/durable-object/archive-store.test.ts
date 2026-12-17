// The archive stores of the Durable Object hosts (statewalker/statewalker-fsm#451) in Node: the
// archive store contract on a folder of memory files (workerd runs it on the object's SQLite store
// and on R2: test/workerd/ports.workerd.test.ts), and what each store keeps apart.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import type { RunFiles } from "../../src/core/index.ts";
import { folderArchiveStore, r2ArchiveStore } from "../../src/durable-object/index.ts";
import { archiveStoreContract } from "./archive-store-contract.ts";

describe("the archive store contract on a folder of memory files", () => {
  for (const test of archiveStoreContract) {
    it(test.name, () =>
      test.run(folderArchiveStore(new MemFilesApi() as unknown as RunFiles, "/archive")),
    );
  }
});

describe("folderArchiveStore", () => {
  it("keeps its files under its folder, and nothing of the store beside it", async () => {
    const files = new MemFilesApi() as unknown as RunFiles;
    await files.write("/runs/r1/run.json", [new TextEncoder().encode("{}")]);
    const archive = folderArchiveStore(files, "archive/");
    await archive.files.write("/runs/r1.bundle", [new Uint8Array([1])]);
    expect(await files.exists("/archive/runs/r1.bundle")).toBe(true);
    expect(await archive.files.exists("/runs/r1")).toBe(false);
    const listed: string[] = [];
    for await (const e of archive.files.list("/runs")) listed.push(e.path);
    expect(listed).toEqual(["/runs/r1.bundle"]);
    expect(await archive.files.remove("/runs")).toBe(true);
    expect(await files.exists("/runs/r1/run.json")).toBe(true);
  });

  it("is never the store's root", () => {
    const files = new MemFilesApi() as unknown as RunFiles;
    expect(() => folderArchiveStore(files, "/")).toThrow(/root/);
  });
});

describe("r2ArchiveStore", () => {
  it("refuses parts smaller than R2 takes", () => {
    expect(() => r2ArchiveStore({} as never, { partSize: 1024 })).toThrow(/5 MiB/);
  });
});

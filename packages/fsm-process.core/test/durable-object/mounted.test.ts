// A run object's store: its own SQLite for the run repository, the run directory for the run index.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { runStoreSuite } from "../../src/conformance/index.ts";
import { filesRunStore } from "../../src/core/index.ts";
import { mountedRunStore } from "../../src/durable-object/index.ts";

const text = (s: string) => [new TextEncoder().encode(s)];
async function read(files: MemFilesApi, path: string) {
  let out = "";
  for await (const c of files.read(path)) out += new TextDecoder().decode(c);
  return out;
}

describe("mountedRunStore", () => {
  it("sends paths under a mount to its files, the rest to the base store", async () => {
    const own = new MemFilesApi();
    const index = new MemFilesApi();
    const store = mountedRunStore(filesRunStore(own), { "/index/runs": index });
    await store.files.write("/runs/r1/run.json", text("run"));
    await store.files.write("/index/runs/r1.json", text("entry"));
    expect(await read(own, "/runs/r1/run.json")).toBe("run");
    expect(await own.exists("/index/runs/r1.json")).toBe(false);
    expect(await read(index, "/r1.json")).toBe("entry");
    const listed: string[] = [];
    for await (const e of store.files.list("/index/runs")) listed.push(e.path);
    expect(listed).toEqual(["/index/runs/r1.json"]);
    expect(await store.files.exists("/index/runs")).toBe(true);
    expect(await store.files.remove("/index/runs/r1.json")).toBe(true);
    expect(await index.exists("/r1.json")).toBe(false);
  });

  it("appends through the base store's append when the path is not mounted", async () => {
    const appended: string[] = [];
    const store = mountedRunStore(
      { files: new MemFilesApi(), append: async (p) => void appended.push(p) },
      { "/index/runs": new MemFilesApi() },
    );
    await store.append?.("/runs/r1/log/a.jsonl", new Uint8Array([1]));
    expect(appended).toEqual(["/runs/r1/log/a.jsonl"]);
  });

  it("forwards the rest of the base's FilesApi (what webrun-vcs uses) for unmounted paths", async () => {
    const own = new MemFilesApi();
    const store = mountedRunStore(filesRunStore(own), { "/index/runs": new MemFilesApi() });
    const files = store.files as unknown as MemFilesApi;
    await files.mkdir("/runs/r1/.git");
    expect((await files.stats("/runs/r1/.git"))?.kind).toBe("directory");
    await files.write("/runs/r1/a", text("a"));
    expect(await files.move("/runs/r1/a", "/runs/r1/b")).toBe(true);
    expect(await files.copy("/runs/r1/b", "/runs/r1/c")).toBe(true);
    expect(await read(own, "/runs/r1/c")).toBe("a");
    expect(await own.exists("/runs/r1/a")).toBe(false);
  });

  for (const test of runStoreSuite.tests) {
    it(`passes the run store suite: ${test.name}`, () =>
      test.run({
        runStore: mountedRunStore(filesRunStore(new MemFilesApi()), {
          "/index/runs": new MemFilesApi(),
        }),
      }));
  }
});

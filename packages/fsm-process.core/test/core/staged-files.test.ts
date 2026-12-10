// Staged writes (statewalker-root#696, decision 10): an overlay over an instance's files whose
// writes and removals stay in a staging folder until they are applied.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { type RunFiles, stagedFiles } from "../../src/core/index.ts";

const enc = new TextEncoder();
const text = async (files: RunFiles, path: string) => {
  let out = "";
  for await (const b of files.read(path)) out += new TextDecoder().decode(b);
  return out;
};

describe("staged files", () => {
  it("keep writes and removals out of the files until applied, and show them through the overlay", async () => {
    const store = new MemFilesApi() as unknown as RunFiles;
    await store.write("/d/keep.md", [enc.encode("keep")]);
    await store.write("/d/gone.md", [enc.encode("gone")]);
    const staged = stagedFiles(store, "/d", "/s");
    await staged.files.write("/d/new/a.md", [enc.encode("a")]);
    await staged.files.write("/d/keep.md", [enc.encode("changed")]);
    expect(await staged.files.remove("/d/gone.md")).toBe(true);
    // The files themselves are untouched.
    expect(await text(store, "/d/keep.md")).toBe("keep");
    expect(await store.exists("/d/new/a.md")).toBe(false);
    expect(await store.exists("/d/gone.md")).toBe(true);
    // The overlay shows the changes.
    expect(await text(staged.files, "/d/keep.md")).toBe("changed");
    expect(await staged.files.exists("/d/gone.md")).toBe(false);
    expect(await staged.files.exists("/d/new/a.md")).toBe(true);
    const listed: string[] = [];
    for await (const e of staged.files.list("/d", { recursive: true })) {
      if (e.kind === "file") listed.push(e.path);
    }
    expect(listed).toEqual(["/d/keep.md", "/d/new/a.md"]);
    expect(await staged.changes()).toEqual([
      { path: "gone.md", content: null },
      { path: "keep.md", content: "changed" },
      { path: "new/a.md", content: "a" },
    ]);
    await staged.discard();
    expect(await store.exists("/s")).toBe(false);
  });
});

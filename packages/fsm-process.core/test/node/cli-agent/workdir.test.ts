// The CLI agent's working directory: the call's files copied into a real directory, and the
// agent's changes written back through the call's FilesApi view (so the engine records them).
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import type { RunFiles } from "../../../src/core/index.ts";
import { materialise } from "../../../src/node/cli-agent/workdir.ts";

const enc = new TextEncoder();
const dec = new TextDecoder();

async function text(files: RunFiles, path: string) {
  let out = "";
  for await (const b of files.read(path)) out += dec.decode(b, { stream: true });
  return out + dec.decode();
}

/** A FilesApi view that logs the writes and removals made through it. */
function logged(files: RunFiles, log: string[]): RunFiles {
  return {
    read: (p, o) => files.read(p, o),
    list: (p, o) => files.list(p, o),
    exists: (p) => files.exists(p),
    write: (p, c) => {
      log.push(`write ${p}`);
      return files.write(p, c);
    },
    remove: (p) => {
      log.push(`remove ${p}`);
      return files.remove(p);
    },
  };
}

async function seeded() {
  const files = new MemFilesApi() as unknown as RunFiles;
  await files.write("/notes.md", [enc.encode("notes\n")]);
  await files.write("/docs/a.txt", [enc.encode("a\n")]);
  await files.write("/docs/keep.txt", [enc.encode("keep\n")]);
  await files.write("/bin.dat", [new Uint8Array([0, 255, 1])]);
  return files;
}

describe("materialise", () => {
  it("copies the call's files into a fresh directory", async () => {
    const files = await seeded();
    const dir = await materialise(files);
    try {
      expect(await readFile(join(dir.path, "notes.md"), "utf8")).toBe("notes\n");
      expect(await readFile(join(dir.path, "docs/a.txt"), "utf8")).toBe("a\n");
      expect([...(await readFile(join(dir.path, "bin.dat")))]).toEqual([0, 255, 1]);
    } finally {
      await dir.dispose();
    }
  });

  it("writes back only what the agent changed, added or removed", async () => {
    const base = await seeded();
    const log: string[] = [];
    const files = logged(base, log);
    const dir = await materialise(files);
    await writeFile(join(dir.path, "notes.md"), "changed\n");
    await mkdir(join(dir.path, "out/deep"), { recursive: true });
    await writeFile(join(dir.path, "out/deep/new.md"), "new\n");
    await rm(join(dir.path, "docs/a.txt"));
    await writeFile(join(dir.path, "docs/keep.txt"), "keep\n"); // rewritten, same content
    await dir.syncBack();
    await dir.dispose();
    expect(log.sort()).toEqual(["remove /docs/a.txt", "write /notes.md", "write /out/deep/new.md"]);
    expect(await text(base, "/notes.md")).toBe("changed\n");
    expect(await text(base, "/out/deep/new.md")).toBe("new\n");
    expect(await base.exists("/docs/a.txt")).toBe(false);
  });

  it("starts empty when the view has no files", async () => {
    const files = new MemFilesApi() as unknown as RunFiles;
    const dir = await materialise(files);
    await writeFile(join(dir.path, "made.txt"), "x");
    await dir.syncBack();
    await dir.dispose();
    expect(await text(files, "/made.txt")).toBe("x");
  });

  it("removes the directory when disposed, and skips symbolic links", async () => {
    const files = new MemFilesApi() as unknown as RunFiles;
    const dir = await materialise(files);
    const { symlink } = await import("node:fs/promises");
    await symlink("/etc/hostname", join(dir.path, "link"));
    await dir.syncBack();
    expect(await files.exists("/link")).toBe(false);
    await dir.dispose();
    await expect(stat(dir.path)).rejects.toThrow();
  });
});

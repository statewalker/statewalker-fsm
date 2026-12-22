// Restart from here across objects: the copy of a run (`bundleRun`) carries its repository as one
// bundle, and beside it only the working files its last commit does not hold: the unbundle checks
// that commit out, so the other files would travel twice (statewalker/statewalker-fsm#489).
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { alice, apiSetup, until } from "../../src/conformance/api-scenarios.ts";
import { loopLibrary } from "../../src/conformance/breakpoint-scenarios.ts";
import { CI_SCALE, filesRunStore, type RunFiles, runFolder } from "../../src/core/index.ts";
import { bundleRun, type RunCopy } from "../../src/debug/index.ts";
import { nodeBundler } from "../../src/node/index.ts";

const vcs = webrunVcs({ reflog: false });

async function bytesOf(content: AsyncIterable<Uint8Array>) {
  const parts: Uint8Array[] = [];
  for await (const part of content) parts.push(part);
  return Buffer.concat(parts);
}

/** Every file of `dir` outside `.git`, by path in it, with its bytes. */
async function folderFiles(files: RunFiles, dir: string) {
  const out: Record<string, string> = {};
  for await (const file of files.list(dir, { recursive: true })) {
    const path = file.path.slice(dir.length + 1);
    if (file.kind !== "file" || path === ".git" || path.startsWith(".git/")) continue;
    out[path] = (await bytesOf(files.read(file.path))).toString("base64");
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

/** A copy's working files, read whole, by path. */
async function workingOf(copy: RunCopy) {
  for await (const _ of copy.bundle) {
    // The bundle is read first.
  }
  for await (const _ of copy.lfs ?? []) {
    // Then its LFS objects.
  }
  const out: Record<string, string> = {};
  for await (const file of copy.working) {
    out[file.path] = (await bytesOf(file.content)).toString("base64");
  }
  return out;
}

/** Loop run to its end as `r1`, in an engine over a store of its own. */
async function endedLoop() {
  const store = filesRunStore(new MemFilesApi());
  const host = {
    bundler: nodeBundler(),
    runStore: () => filesRunStore(new MemFilesApi()),
    scale: CI_SCALE,
  };
  const { api, engine, bundles } = await apiSetup(host, loopLibrary(), undefined, {
    runStore: store,
  });
  await api.publish(alice, bundles);
  await api.start(alice, { process: "Loop", runId: "r1" });
  await until(async () => (await api.run(alice, "r1")).status !== "running", "the end of r1");
  return { engine, files: store.files, folder: runFolder("r1") };
}

/** A log chunk of the run folder (a path below `instances/`, under a `log` folder). */
async function aLogChunk(files: RunFiles, folder: string) {
  for (const path of Object.keys(await folderFiles(files, folder))) {
    if (/(^|\/)log\//.test(path)) return path;
  }
  throw new Error("the run has no log chunk");
}

/** Unbundles `copy` into a new store as `run`'s folder, its working files written back. */
async function unbundled(copy: RunCopy, run: string) {
  const files = filesRunStore(new MemFilesApi()).files;
  const folder = runFolder(run);
  if (!vcs.unbundle) throw new Error("this vcs unbundles no run");
  await vcs.unbundle(files, folder, copy.bundle, copy.lfs);
  for await (const file of copy.working) {
    await files.write(`${folder}/${file.path}`, file.content);
  }
  return folderFiles(files, folder);
}

describe("bundleRun: the working files of a run's copy", () => {
  it("are only those its last commit does not hold: one changed log chunk travels alone", async () => {
    const { engine, files, folder } = await endedLoop();
    // What the folder holds outside the last commit today (records kept beside the run).
    const before = await workingOf(await bundleRun({ engine, vcs }, alice, "r1"));
    const chunk = await aLogChunk(files, folder);
    expect(before[chunk]).toBeUndefined();
    // One log chunk grows after the last commit.
    const grown = Buffer.concat([
      await bytesOf(files.read(`${folder}/${chunk}`)),
      Buffer.from('{"after":"the commit"}\n'),
    ]);
    await files.write(`${folder}/${chunk}`, [grown]);
    const after = await workingOf(await bundleRun({ engine, vcs }, alice, "r1"));
    expect(Object.keys(after).sort()).toEqual([...Object.keys(before), chunk].sort());
    expect(after[chunk]).toBe(grown.toString("base64"));
  });

  it("of a shallow copy (no bundle, statewalker-fsm#491) are only those its head does not hold", async () => {
    const { engine, files, folder } = await endedLoop();
    const head = (await (await vcs.read(files, folder))?.head()) as string;
    const shallow = () => bundleRun({ engine, vcs }, alice, "r1", { bundle: false, lfs: [], head });
    const before = await workingOf(await shallow());
    const chunk = await aLogChunk(files, folder);
    expect(before[chunk]).toBeUndefined();
    const grown = Buffer.concat([
      await bytesOf(files.read(`${folder}/${chunk}`)),
      Buffer.from('{"after":"the commit"}\n'),
    ]);
    await files.write(`${folder}/${chunk}`, [grown]);
    const after = await workingOf(await shallow());
    expect(Object.keys(after).sort()).toEqual([...Object.keys(before), chunk].sort());
  });

  it("leave a file of the last commit out, and send one absent from it or changed", async () => {
    const { engine, files, folder } = await endedLoop();
    // Two files committed: a small one and a large one (an LFS object).
    const large = new Uint8Array(1024 * 1024 + 7).map((_, i) => i % 251);
    await files.write(`${folder}/shared/small.txt`, [Buffer.from("small")]);
    await files.write(`${folder}/shared/large.bin`, [large]);
    await files.write(`${folder}/shared/large-changed.bin`, [large]);
    const repo = await vcs.open(files, folder);
    await repo.commit({
      paths: ["shared/small.txt", "shared/large.bin", "shared/large-changed.bin"],
      message: "files",
      time: Date.now(),
    });
    const base = await workingOf(await bundleRun({ engine, vcs }, alice, "r1"));
    expect(Object.keys(base).filter((p) => p.startsWith("shared/"))).toEqual([]);
    // The same size, other bytes: the LFS object's hash tells them apart.
    const changed = large.slice();
    changed[changed.length - 1] ^= 1;
    await files.write(`${folder}/shared/large-changed.bin`, [changed]);
    await files.write(`${folder}/shared/new.txt`, [Buffer.from("new")]);
    await files.write(`${folder}/shared/small.txt`, [Buffer.from("SMALL")]);
    const sent = await workingOf(await bundleRun({ engine, vcs }, alice, "r1"));
    expect(
      Object.keys(sent)
        .filter((p) => p.startsWith("shared/"))
        .sort(),
    ).toEqual(["shared/large-changed.bin", "shared/new.txt", "shared/small.txt"]);
  });

  it("unbundle into the run folder the original holds, byte for byte", async () => {
    const { engine, files, folder } = await endedLoop();
    const chunk = await aLogChunk(files, folder);
    await files.write(`${folder}/${chunk}`, [
      Buffer.concat([await bytesOf(files.read(`${folder}/${chunk}`)), Buffer.from("x\n")]),
    ]);
    await files.write(`${folder}/shared/new.txt`, [Buffer.from("new")]);
    const copy = await bundleRun({ engine, vcs }, alice, "r1");
    expect(await unbundled(copy, "r1")).toEqual(await folderFiles(files, folder));
  });

  it("compare with the commit the bundle carries, though the run commits as it is made", async () => {
    const { engine, files, folder } = await endedLoop();
    await files.write(`${folder}/shared/moving.txt`, [Buffer.from("before")]);
    await (await vcs.open(files, folder)).commit({
      paths: ["shared/moving.txt"],
      message: "before",
      time: Date.now(),
    });
    // A commit lands once the bundle's refs are fixed: the folder and the new head agree, the
    // bundle (what the receiver checks out) holds the file as it was.
    const racing: typeof vcs = {
      ...vcs,
      async bundle(f, dir) {
        if (!vcs.bundle) throw new Error("this vcs bundles no run");
        const made = await vcs.bundle(f, dir);
        await f.write(`${dir}/shared/moving.txt`, [Buffer.from("after")]);
        await (await vcs.open(f, dir)).commit({
          paths: ["shared/moving.txt"],
          message: "after",
          time: Date.now(),
        });
        return made;
      },
    };
    const copy = await bundleRun({ engine, vcs: racing }, alice, "r1");
    expect(await unbundled(copy, "r1")).toEqual(await folderFiles(files, folder));
  });
});

// The delta search of run archives (statewalker-fsm#230): only the versions of one path are
// compared, and a path with one version is not searched. A log chunk is not a good base for
// another chunk, so comparing them cost most of an archive's time and made it bigger.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { beforeAll, describe, expect, it } from "vitest";
import { deltaCandidates, readBundle, writeBundle } from "../../src/adapters/vcs/bundle.ts";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";

const blob = (id: string, path: string) => ({ id, type: "blob" as const, path });

describe("the delta candidates of a run archive", () => {
  it("searches only the blobs of paths with several versions, each path apart", () => {
    const listed = [
      { id: "c1", type: "commit" as const },
      { id: "t1", type: "tree" as const, path: "instances" },
      blob("a1", "instances/root/log/0001.jsonl"),
      blob("a2", "instances/root/log/0001.jsonl"),
      blob("b1", "instances/root/log/0002.jsonl"),
      blob("c2", "instances/root/log/0003.jsonl"),
      blob("c3", "instances/root/log/0003.jsonl"),
    ];
    const out = deltaCandidates(listed);
    const by = new Map(out.map((o) => [o.id, o]));
    expect(by.get("b1")?.noDelta).toBe(true);
    for (const id of ["a1", "a2", "c2", "c3"]) expect(by.get(id)?.noDelta).toBeUndefined();
    expect(by.get("a1")?.nameHash).toBe(by.get("a2")?.nameHash);
    expect(by.get("c2")?.nameHash).toBe(by.get("c3")?.nameHash);
    expect(by.get("a1")?.nameHash).not.toBe(by.get("c2")?.nameHash);
    // Commits and trees are left as listed.
    expect(by.get("c1")).toEqual(listed[0]);
    expect(by.get("t1")).toEqual(listed[1]);
  });

  it("keeps a growing chunk's versions as deltas, and the bundle reads back whole", async () => {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files as never, "/runs/r1");
    const enc = new TextEncoder();
    const line = (i: number) =>
      `${JSON.stringify({ stamp: String(i).padStart(12, "0"), n: i * 7919 })}\n`;
    let text = "";
    for (let c = 0; c < 10; c++) {
      for (let i = 0; i < 500; i++) text += line(c * 500 + i);
      await files.write("/runs/r1/instances/root/log/a.jsonl", [enc.encode(text)]);
      await files.write(`/runs/r1/instances/root/data/${c}.json`, [enc.encode(line(-c))]);
      await repo.commit({
        paths: ["instances/root/log/a.jsonl", `instances/root/data/${c}.json`],
        message: `c${c}`,
        time: Date.UTC(2026, 0, 1) + c * 1000,
      });
    }
    const parts: Uint8Array[] = [];
    for await (const part of (await writeBundle(files as never, "/runs/r1")).bundle)
      parts.push(part);
    const bytes = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const part of parts) {
      bytes.set(part, at);
      at += part.length;
    }
    // Ten versions of a ~180 KB file: whole, they would take several times the last one.
    expect(bytes.length).toBeLessThan(text.length);
    const into = new MemFilesApi();
    // Read back in small pieces: the header split across them, the pack streamed.
    const pieces = (async function* () {
      for (let i = 0; i < bytes.length; i += 1000) yield bytes.subarray(i, i + 1000);
    })();
    await readBundle(into as never, "/runs/r1", pieces);
    let back = "";
    const decoder = new TextDecoder();
    for await (const part of into.read("/runs/r1/instances/root/log/a.jsonl")) {
      back += decoder.decode(part, { stream: true });
    }
    expect(back + decoder.decode()).toBe(text);
  });
});

describe("LFS objects beside a run bundle (statewalker-fsm#411)", () => {
  const enc = new TextEncoder();
  const big = (fill: number) => new Uint8Array(1_048_577 + fill).fill(fill);

  /** Every file of the repository's object store (loose objects and packs). */
  async function objectFiles(files: MemFilesApi, dir: string): Promise<string[]> {
    const out: string[] = [];
    for await (const entry of files.list(`${dir}/.git/objects`, { recursive: true })) {
      if (entry.kind === "file") out.push(entry.path);
    }
    return out.sort();
  }

  async function lfsRun() {
    const files = new MemFilesApi();
    const repo = await webrunVcs({ reflog: false }).open(files as never, "/runs/r1");
    await files.write("/runs/r1/big.bin", [big(1)]);
    await files.write("/runs/r1/small.txt", [enc.encode("small\n")]);
    await repo.commit({
      paths: ["big.bin", "small.txt"],
      message: "c1",
      time: Date.UTC(2026, 0, 1),
    });
    await files.write("/runs/r1/big.bin", [big(2)]);
    await repo.commit({ paths: ["big.bin"], message: "c2", time: Date.UTC(2026, 0, 2) });
    return files;
  }

  const join = (parts: Uint8Array[]) => {
    const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
    let at = 0;
    for (const p of parts) {
      out.set(p, at);
      at += p.length;
    }
    return out;
  };
  /** Byte equality without `toEqual`, which takes seconds over a MiB. */
  const same = (a: Uint8Array, b: Uint8Array) =>
    a.length === b.length && a.every((byte, i) => byte === b[i]);
  const all = async (stream: AsyncIterable<Uint8Array>) => {
    const parts: Uint8Array[] = [];
    for await (const part of stream) parts.push(part);
    return join(parts);
  };

  // One run for every case: making its commits takes most of the time.
  let files: MemFilesApi;
  beforeAll(async () => {
    files = await lfsRun();
  }, 30_000);

  it("streams them from the LFS store, adding no blob to the repository", async () => {
    const before = await objectFiles(files, "/runs/r1");
    const written = await writeBundle(files as never, "/runs/r1");
    const bundle = await all(written.bundle);
    const objects: Array<{ oid: string; size?: number; bytes: Uint8Array }> = [];
    for await (const { oid, size, content } of written.lfs) {
      objects.push({ oid, size, bytes: await all(content) });
    }
    expect(await objectFiles(files, "/runs/r1")).toEqual(before);
    // Both versions of big.bin, each its own size; the pack holds neither.
    expect(objects.map((o) => o.size).sort()).toEqual([1_048_578, 1_048_579]);
    for (const o of objects) expect(o.bytes.length).toBe(o.size);
    expect(bundle.length).toBeLessThan(1_048_577);
    expect(new TextDecoder().decode(bundle.subarray(0, 200))).not.toContain("refs/lfs/");

    // Loaded with them: the head's big.bin reads its content through its pointer.
    const into = new MemFilesApi();
    await readBundle(
      into as never,
      "/runs/r1",
      [bundle],
      objects.map(({ oid, bytes }) => ({
        oid,
        content: (async function* () {
          yield bytes;
        })(),
      })),
    );
    expect(same(await all(into.read("/runs/r1/big.bin")), big(2))).toBe(true);
    const repo = await webrunVcs({ reflog: false }).read(into as never, "/runs/r1");
    const head = (await repo?.head()) as string;
    const commits: string[] = [];
    for await (const c of repo?.log(head) ?? []) commits.push(c.id);
    const first = commits.at(-1) as string;
    expect((await repo?.read(first, "big.bin"))?.length).toBe(1_048_578);
  });

  it("refuses an LFS object whose bytes are not its oid's", async () => {
    const written = await writeBundle(files as never, "/runs/r1");
    const bundle = await all(written.bundle);
    const objects: Array<{ oid: string; content: AsyncIterable<Uint8Array> }> = [];
    for await (const { oid } of written.lfs) {
      objects.push({
        oid,
        content: (async function* () {
          yield enc.encode("forged");
        })(),
      });
    }
    await expect(
      readBundle(new MemFilesApi() as never, "/runs/r1", [bundle], objects),
    ).rejects.toThrow(/LFS object/);
  });

  it("still loads a bundle of before #411, its LFS objects in the pack", async () => {
    const written = await writeBundle(files as never, "/runs/r1");
    const bundle = await all(written.bundle);
    // The old form: each LFS object stored as a blob, named by a `refs/lfs/<oid>` line.
    const { createGitFilesBackend } = await import("@statewalker/vcs-store-files");
    const { importPack, writePack } = await import("@statewalker/vcs-core");
    const { scopedFiles } = await import("../../src/adapters/vcs/webrun-vcs.ts");
    const scratch = new MemFilesApi();
    const { history, objects, packs } = await createGitFilesBackend({
      files: scopedFiles(scratch as never, "/x") as never,
      create: true,
      logAllRefUpdates: false,
    });
    const end = (() => {
      for (let i = 0; i + 1 < bundle.length; i++)
        if (bundle[i] === 10 && bundle[i + 1] === 10) return i;
      return -1;
    })();
    await importPack(
      objects,
      (async function* () {
        yield bundle.subarray(end + 2);
      })(),
      { packs },
    );
    const lines = new TextDecoder().decode(bundle.subarray(0, end)).split("\n");
    const listed: Array<{ id: string; type: "blob" }> = [];
    for await (const { oid, content } of written.lfs) {
      const id = await history.blobs.store([await all(content)]);
      listed.push({ id, type: "blob" });
      lines.push(`${id} refs/lfs/${oid}`);
    }
    const { listObjects } = await import("@statewalker/vcs-core");
    const tips = lines.slice(1).map((l) => l.split(" ")[0] as string);
    const all2: Array<{ id: string }> = [];
    for await (const o of listObjects(objects, { wants: tips })) all2.push(o);
    const pack = await all(writePack(objects, all2, { packs }));
    const old = join([enc.encode(`${lines.join("\n")}\n\n`), pack]);

    const into = new MemFilesApi();
    await readBundle(into as never, "/runs/r1", [old]);
    expect(same(await all(into.read("/runs/r1/big.bin")), big(2))).toBe(true);
  });
});

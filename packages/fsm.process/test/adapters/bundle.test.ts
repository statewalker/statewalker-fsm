// The delta search of run archives (statewalker-fsm#230): only the versions of one path are
// compared, and a path with one version is not searched. A log chunk is not a good base for
// another chunk, so comparing them cost most of an archive's time and made it bigger.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, expect, it } from "vitest";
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
    for await (const part of await writeBundle(files as never, "/runs/r1")) parts.push(part);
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

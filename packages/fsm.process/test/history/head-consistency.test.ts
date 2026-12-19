// statewalker-fsm#476: a reader of a run repository never sees a head commit whose tree does not
// read back, even on a store whose calls yield while commits and repacks are written: a commit
// stores its objects before it moves the branch, and a repack removes loose objects only once
// its pack holds them. (The replay mode's failure came from a copy of the store taken during a
// commit, not from the repository.)
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { yielding } from "../yielding-files.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder();
const T0 = Date.UTC(2026, 0, 1);
const COMMITS = 12;

it("a reader polling the head while commits and repacks are written always reads its tree", async () => {
  const files = yielding(new MemFilesApi());
  const vcs = webrunVcs();
  const repo = await vcs.open(files, "/runs/r1");
  let done = false;
  const writer = (async () => {
    try {
      for (let i = 0; i < COMMITS; i++) {
        await files.write("/runs/r1/run.json", [encoder.encode(`{"layout":3,"n":${i}}\n`)]);
        await files.write(`/runs/r1/instances/root/data/${i}.txt`, [encoder.encode(`${i}`)]);
        await repo.commit({
          paths: ["run.json", `instances/root/data/${i}.txt`],
          message: `commit ${i}`,
          time: T0 + i * 1000,
        });
        if (i % 4 === 3) await repo.repack?.();
      }
    } finally {
      done = true;
    }
  })();
  const seen = new Set<string>();
  const missing: string[] = [];
  while (!done) {
    const reader = await vcs.read(files, "/runs/r1");
    const head = await reader?.head();
    if (!reader || !head) {
      await new Promise((resolve) => setImmediate(resolve));
      continue;
    }
    seen.add(head);
    const record = await reader.read(head, "run.json");
    if (!record) missing.push(head);
    else expect(JSON.parse(decoder.decode(record)).layout).toBe(3);
  }
  await writer;
  expect(missing).toEqual([]);
  expect(seen.size).toBeGreaterThan(1);
});

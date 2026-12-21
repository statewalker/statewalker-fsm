// statewalker-fsm#415 prototype "shallow" (throwaway): a seed whose run has a history of H versions
// of a working set of F incompressible files under the LFS threshold (640 KiB) and L LFS files
// (6 MiB), each version a stamped run commit the restart can branch from:
//
//   start (…-000000) ─ c1 (…-000001, step 1) ─ c2…c(H-1) (…-000001.NNNN) ─ cH (…-000004, step 4)
//                                                                         ─ end (…-000027)
//
// A restart at …-000004 ("head") branches from cH, two commits below the head; one at …-000001
// ("far") from c1, H+1 commits below it. Every commit holds the whole working set.
import { cp, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { nodeRunStore } from "@statewalker/fsm.process/node";
import { webrunVcs } from "../../../../packages/fsm.process/src/adapters/vcs/index.ts";
import { type Seed, seedShape } from "../scale/seed.ts";

export const MiB = 1024 * 1024;
export const FILE_SIZE = 640 * 1024;
export const LFS_SIZE = 6 * MiB;
export const STAMP = (n: string) => `20260101T000000000Z-${n}`;
export const HEAD_AT = STAMP("000004");
export const FAR_AT = STAMP("000001");

export type Shape = { files: number; lfs: number; versions: number };

export const workingBytes = (s: Shape) => s.files * FILE_SIZE + s.lfs * LFS_SIZE;
export const historyBytes = (s: Shape) => workingBytes(s) * s.versions;

function randomBytes(seed: number, size: number): Uint8Array {
  const out = new Uint8Array(size);
  const words = new Uint32Array(out.buffer, 0, size >>> 2);
  let x = (seed * 2 + 1) >>> 0;
  for (let i = 0; i < words.length; i++) {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    words[i] = x >>> 0;
  }
  return out;
}

export async function historySeed(shape: Shape): Promise<Seed & { run: string }> {
  const base = await seedShape({});
  const dir = await mkdtemp(join(tmpdir(), "fsm-415-seed-"));
  await cp(base.dir, dir, { recursive: true });
  const store = nodeRunStore(dir);
  const run = "scale-0";
  const folder = `/runs/${run}`;
  const vcs = webrunVcs({ reflog: false });
  const repo = await vcs.open(store.files, folder);
  const log: string[] = [];
  for await (const c of repo.log()) log.push(c.id);
  const start = log[log.length - 1];
  // The final working files (the run as it ended), kept aside while the versions are committed.
  const finals: string[] = [];
  for await (const e of store.files.list(folder, { recursive: true })) {
    const path = e.path.slice(folder.length + 1);
    if (e.kind === "file" && !path.startsWith(".git")) finals.push(path);
  }
  const large = (version: number) => {
    const out: Array<[string, Uint8Array]> = [];
    for (let i = 0; i < shape.files; i++) {
      out.push([
        `instances/root/data/large/${String(i).padStart(3, "0")}.bin`,
        randomBytes(version * 10_000 + i, FILE_SIZE),
      ]);
    }
    for (let i = 0; i < shape.lfs; i++) {
      out.push([`instances/root/data/lfs/${i}.bin`, randomBytes(version * 10_000 + 5000 + i, LFS_SIZE)]);
    }
    return out;
  };
  let parent: string | undefined = start;
  for (let v = 1; v <= shape.versions; v++) {
    const paths: string[] = [];
    for (const [path, bytes] of large(v)) {
      await store.files.write(`${folder}/${path}`, [bytes]);
      paths.push(path);
    }
    const stamp =
      v === shape.versions ? HEAD_AT : v === 1 ? FAR_AT : `${FAR_AT}.${String(v).padStart(4, "0")}`;
    // c1 also when H = 1: then the head point and the far point are the same commit (HEAD_AT).
    parent = await repo.commit({
      paths,
      message: `${shape.versions === 1 ? HEAD_AT : stamp} version ${v}`,
      time: Date.UTC(2026, 0, 1) + v * 1000,
      ...(parent === start ? { parent: start } : {}),
    });
  }
  const end = await repo.commit({
    paths: [...finals, ...large(shape.versions).map(([p]) => p)],
    message: `${STAMP("000027")} root completed`,
    time: Date.UTC(2026, 0, 2),
  });
  const indexPath = join(dir, "index/runs/scale-0.json");
  const entry = JSON.parse(await readFile(indexPath, "utf8"));
  entry.commit = end;
  await writeFile(indexPath, JSON.stringify(entry, null, 2));
  return { ...base, dir, run };
}

// Staged writes (statewalker-root#696, decision 10 of #687): an effect that writes files (an agent
// call) sees the instance's files through an overlay. Its writes and removals go to a staging
// folder of its job, never to the files themselves; they are applied with the job's outcome, so a
// crash mid-call leaves no partial files. Paths outside `base` pass through unchanged.
import type { RunFiles } from "./ports.ts";

export type StagedChange = { path: string; content: string | null };

export type StagedFiles = {
  /** The overlay: reads see the staged changes over `base`, writes go to the staging folder. */
  readonly files: RunFiles;
  /** The changes staged so far, by path relative to `base` (removals as `null`), sorted. */
  changes(): Promise<StagedChange[]>;
  /** Removes the staging folder. */
  discard(): Promise<void>;
};

const decoder = new TextDecoder();

async function readText(files: RunFiles, path: string): Promise<string> {
  let text = "";
  for await (const bytes of files.read(path)) text += decoder.decode(bytes, { stream: true });
  return text + decoder.decode();
}

export function stagedFiles(store: RunFiles, base: string, staging: string): StagedFiles {
  const removed = new Set<string>();
  /** The path relative to `base`, or undefined when it is outside. */
  const inside = (path: string): string | undefined => {
    if (path === base) return "";
    return path.startsWith(`${base}/`) ? path.slice(base.length + 1) : undefined;
  };
  const staged = (rel: string) => (rel ? `${staging}/${rel}` : staging);
  const isRemoved = (rel: string) => {
    for (const r of removed) if (rel === r || rel.startsWith(`${r}/`)) return true;
    return false;
  };
  const files: RunFiles = {
    read(path, options) {
      const rel = inside(path);
      if (rel === undefined) return store.read(path, options);
      const target = staged(rel);
      return (async function* () {
        if (isRemoved(rel)) throw new Error(`${path} was removed`);
        yield* store.read((await store.exists(target)) ? target : path, options);
      })();
    },
    async write(path, content) {
      const rel = inside(path);
      if (rel === undefined) return store.write(path, content);
      removed.delete(rel);
      await store.write(staged(rel), content);
    },
    async exists(path) {
      const rel = inside(path);
      if (rel === undefined) return store.exists(path);
      if (await store.exists(staged(rel))) return true;
      return !isRemoved(rel) && store.exists(path);
    },
    async remove(path) {
      const rel = inside(path);
      if (rel === undefined) return store.remove(path);
      const existed = await files.exists(path);
      if (await store.exists(staged(rel))) await store.remove(staged(rel));
      if (existed && (await store.exists(path))) removed.add(rel);
      return existed;
    },
    async *list(path, options) {
      const rel = inside(path);
      if (rel === undefined) {
        yield* store.list(path, options);
        return;
      }
      const seen = new Map<string, { name: string; path: string; kind: "file" | "directory" }>();
      if (!isRemoved(rel) && (await store.exists(path))) {
        for await (const e of store.list(path, options)) {
          const r = inside(e.path);
          if (r !== undefined && !isRemoved(r)) seen.set(e.path, e);
        }
      }
      if (await store.exists(staged(rel))) {
        for await (const e of store.list(staged(rel), options)) {
          const r = e.path.slice(staging.length + 1);
          const full = `${base}/${r}`;
          seen.set(full, { ...e, path: full });
        }
      }
      yield* [...seen.values()].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    },
  };
  return {
    files,
    async changes() {
      const out: StagedChange[] = [];
      if (await store.exists(staging)) {
        for await (const e of store.list(staging, { recursive: true })) {
          if (e.kind !== "file") continue;
          out.push({
            path: e.path.slice(staging.length + 1),
            content: await readText(store, e.path),
          });
        }
      }
      for (const r of removed) out.push({ path: r, content: null });
      return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
    },
    async discard() {
      removed.clear();
      if (await store.exists(staging)) await store.remove(staging);
    },
  };
}

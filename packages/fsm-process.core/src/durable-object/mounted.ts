// A run store over several stores: each mount serves the paths under its prefix.
import type { RunFiles, RunStore } from "../core/index.ts";

/**
 * A run store whose paths under each mount's prefix go to that mount's files (with the prefix
 * removed), and every other path to `base`. A run object mounts the run directory at
 * `/index/runs`, so the run index is the host's while the run repository stays in the object's
 * own storage. `append` goes to `base.append` for unmounted paths; on a mount, it rewrites the file.
 */
export function mountedRunStore(base: RunStore, mounts: Record<string, RunFiles>): RunStore {
  const prefixes = Object.keys(mounts).sort((a, b) => b.length - a.length);
  const route = (path: string): { files: RunFiles; path: string; prefix: string } | undefined => {
    for (const prefix of prefixes) {
      if (path === prefix) return { files: mounts[prefix], path: "/", prefix };
      if (path.startsWith(`${prefix}/`)) {
        return { files: mounts[prefix], path: path.slice(prefix.length), prefix };
      }
    }
    return undefined;
  };
  const files: RunFiles = {
    read: (path, options) => {
      const r = route(path);
      return r ? r.files.read(r.path, options) : base.files.read(path, options);
    },
    write: (path, content) => {
      const r = route(path);
      return r ? r.files.write(r.path, content) : base.files.write(path, content);
    },
    async *list(path, options) {
      const r = route(path);
      if (!r) {
        yield* base.files.list(path, options);
        return;
      }
      for await (const entry of r.files.list(r.path, options)) {
        yield { ...entry, path: `${r.prefix}${entry.path}` };
      }
    },
    exists: (path) => {
      const r = route(path);
      return r ? r.files.exists(r.path) : base.files.exists(path);
    },
    remove: (path) => {
      const r = route(path);
      return r ? r.files.remove(r.path) : base.files.remove(path);
    },
  };
  return {
    files,
    async append(path, bytes) {
      const r = route(path);
      if (!r && base.append) return base.append(path, bytes);
      const before: Uint8Array[] = [];
      if (await files.exists(path)) for await (const chunk of files.read(path)) before.push(chunk);
      await files.write(path, [...before, bytes]);
    },
  };
}

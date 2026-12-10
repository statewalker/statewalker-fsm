// A run store over several stores: each mount serves the paths under its prefix.
import type { RunFiles, RunStore } from "../core/index.ts";

/** The rest of a FilesApi (`@statewalker/webrun-files`), which webrun-vcs uses. */
type MoreFiles = {
  mkdir?(path: string): Promise<void>;
  stats?(path: string): Promise<unknown>;
  move?(source: string, target: string): Promise<boolean>;
  copy?(source: string, target: string): Promise<boolean>;
};

/**
 * A run store whose paths under each mount's prefix go to that mount's files (with the prefix
 * removed), and every other path to `base`. A run object mounts the run directory at
 * `/index/runs`, so the run index is the host's while the run repository stays in the object's
 * own storage. `append` goes to `base.append` for unmounted paths; on a mount, it rewrites the file.
 * The base's other FilesApi methods (`mkdir`, `stats`, `move`, `copy`) are forwarded too, for
 * unmounted paths; on a mount `mkdir` does nothing (the mount's folders are implicit), `stats`
 * tells a file from a missing path, and `move` and `copy` within one mount rewrite the file.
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
  const more = base.files as RunFiles & MoreFiles;
  const unmounted = (path: string, method: keyof MoreFiles) => {
    if (route(path)) return undefined;
    const fn = more[method];
    if (!fn) throw new Error(`the base store has no ${method}`);
    return fn.bind(more) as (...args: string[]) => Promise<never>;
  };
  const readAll = async (path: string) => {
    const parts: Uint8Array[] = [];
    for await (const part of files.read(path)) parts.push(part);
    return parts;
  };
  const extended = files as RunFiles & Required<MoreFiles>;
  extended.mkdir = async (path) => {
    await unmounted(path, "mkdir")?.(path);
  };
  extended.stats = async (path) => {
    const own = unmounted(path, "stats");
    if (own) return own(path);
    const r = route(path) as NonNullable<ReturnType<typeof route>>;
    if (r.path === "/") return { kind: "directory" };
    if (!(await r.files.exists(r.path))) return undefined;
    const parts = await readAll(path);
    return { kind: "file", size: parts.reduce((n, p) => n + p.length, 0), lastModified: 0 };
  };
  const relocate = async (source: string, target: string, keep: boolean) => {
    const own =
      !route(source) && !route(target) ? unmounted(source, keep ? "copy" : "move") : undefined;
    if (own) return own(source, target);
    if (!(await files.exists(source))) return false;
    await files.write(target, await readAll(source));
    if (!keep) await files.remove(source);
    return true;
  };
  extended.move = (source, target) => relocate(source, target, false);
  extended.copy = (source, target) => relocate(source, target, true);

  return {
    files: extended,
    async append(path, bytes) {
      const r = route(path);
      if (!r && base.append) return base.append(path, bytes);
      const before: Uint8Array[] = [];
      if (await files.exists(path)) for await (const chunk of files.read(path)) before.push(chunk);
      await files.write(path, [...before, bytes]);
    },
  };
}

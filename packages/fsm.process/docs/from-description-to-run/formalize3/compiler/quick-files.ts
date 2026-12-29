// Files in memory for the explorer's many short runs. The store it extends looks through all its files to learn that a
// path is free or what a folder holds; here each folder knows what is in it, so one look tells. The answers are the
// same: every folder of a file is an entry of its own there too.

import { MemFilesApi } from "@statewalker/webrun-files-mem";

type Entry = { kind: "file" | "directory" };
/** What the store keeps to itself: the entries by path, and what looks through all of them. */
type Own = {
  entries: Entries;
  existsSync(path: string): boolean;
  moveSync(from: string, to: string): boolean;
  ensureParentDirs(path: string): void;
};

const normal = (path: string) => `/${path.split("/").filter(Boolean).join("/")}`;
/** Plain paths only: anything with dots is left to the store itself. */
const plain = (path: string) => !/(^|\/)\.\.?(\/|$)/.test(path);
const parentOf = (path: string) => path.slice(0, path.lastIndexOf("/")) || "/";

/** The entries, and for each folder the paths right in it. */
class Entries extends Map<string, Entry> {
  readonly #within = new Map<string, Set<string>>();
  set(path: string, entry: Entry): this {
    if (path !== "/") {
      const up = parentOf(path);
      const there = this.#within.get(up);
      if (there) there.add(path);
      else this.#within.set(up, new Set([path]));
    }
    return super.set(path, entry);
  }
  delete(path: string): boolean {
    this.#within.get(parentOf(path))?.delete(path);
    return super.delete(path);
  }
  /** The folder, and what is in it, all the way down or not. */
  under(folder: string, deep: boolean): Map<string, Entry> {
    const out = new Map([[folder, this.get(folder)!]]);
    const add = (at: string) => {
      for (const path of this.#within.get(at) ?? []) {
        out.set(path, this.get(path)!);
        if (deep) add(path);
      }
    };
    add(folder);
    return out;
  }
}

export class QuickFiles extends MemFilesApi {
  constructor() {
    super();
    const own = this as unknown as Own;
    const entries = new Entries();
    for (const [path, entry] of own.entries) entries.set(path, entry);
    own.entries = entries;
    own.existsSync = (path) => entries.has(path);
    const move = own.moveSync.bind(this);
    own.moveSync = (from, to) => {
      const source = entries.get(from);
      if (source?.kind !== "file" || from === to || to === "/") return move(from, to);
      if (entries.get(to)?.kind === "directory") return false;
      for (let i = to.lastIndexOf("/"); i > 0; i = to.lastIndexOf("/", i - 1))
        if (entries.get(to.slice(0, i))?.kind === "file") return false;
      entries.delete(to);
      entries.delete(from);
      own.ensureParentDirs(to);
      entries.set(to, source);
      return true;
    };
    const { list, stats, remove } = this;
    // the store lists what it is given: only what is in that folder
    this.list = (path, options) => {
      const at = plain(path) ? normal(path) : undefined;
      if (!at || entries.get(at)?.kind !== "directory") return list.call(this, path, options);
      const part = Object.create(this, {
        entries: { value: entries.under(at, !!options?.recursive) },
      });
      return list.call(part, path, options);
    };
    this.stats = async (path) =>
      plain(path) && !entries.has(normal(path)) ? undefined : stats.call(this, path);
    this.remove = async (path) => {
      if (!plain(path)) return remove.call(this, path);
      const at = normal(path);
      if (entries.get(at)?.kind === "directory") return remove.call(this, path);
      return entries.delete(at);
    };
  }
}

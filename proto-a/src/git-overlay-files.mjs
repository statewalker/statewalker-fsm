// GitOverlayFiles: a FilesApi (vcs-utils shape) whose files live only in git history.
// Writes go to an in-memory overlay (path -> blob id | buffered bytes | tree id | tombstone);
// reads merge the overlay over the HEAD tree; commit() folds the overlay into a new tree,
// rewriting only the trees on changed paths, writes one commit and clears the overlay.
//
// mode "eager":    write() stores the blob at once, the overlay keeps only its id.
// mode "buffered": write() keeps the bytes; blobs are stored at commit() (a path written N times
//                  in a step stores one blob). Committed bytes stay in a small hot cache so the
//                  next append() need not read (inflate) the blob back.
const MODE_FILE = 0o100644;
const MODE_TREE = 0o040000;
const enc = new TextEncoder();

const norm = (p) => p.replace(/^\/+|\/+$/g, "").replace(/\/+/g, "/");
const parentOf = (p) => {
  const i = p.lastIndexOf("/");
  return i < 0 ? "" : p.slice(0, i);
};
const baseOf = (p) => p.slice(p.lastIndexOf("/") + 1);

async function collect(content) {
  const parts = [];
  let size = 0;
  for await (const part of content) {
    parts.push(part);
    size += part.length;
  }
  if (parts.length === 1) return parts[0];
  const out = new Uint8Array(size);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0);
  out.set(b, a.length);
  return out;
}
async function* once(bytes) {
  yield bytes;
}

/** Bounded LRU map. */
class Lru {
  constructor(limit, weigh = () => 1) {
    this.limit = limit;
    this.weigh = weigh;
    this.map = new Map();
    this.weight = 0;
  }
  get(k) {
    const v = this.map.get(k);
    if (v !== undefined) {
      this.map.delete(k);
      this.map.set(k, v);
    }
    return v;
  }
  set(k, v) {
    const old = this.map.get(k);
    if (old !== undefined) {
      this.weight -= this.weigh(old);
      this.map.delete(k);
    }
    this.map.set(k, v);
    this.weight += this.weigh(v);
    while (this.weight > this.limit && this.map.size > 1) {
      const [k0, v0] = this.map.entries().next().value;
      this.map.delete(k0);
      this.weight -= this.weigh(v0);
    }
  }
}

export class GitOverlayFiles {
  /**
   * @param {import("@statewalker/vcs-core").History} history
   * @param {{ branch?: string, mode?: "eager"|"buffered", lfs?: any, lfsThreshold?: number,
   *           treeCache?: number, hotBytes?: number, author?: any }} options
   */
  constructor(history, options = {}) {
    this.history = history;
    this.ref = `refs/heads/${options.branch ?? "main"}`;
    this.mode = options.mode ?? "buffered";
    this.lfs = options.lfs; // an LfsObjectStore, or undefined
    this.lfsThreshold = options.lfsThreshold ?? 1024 * 1024;
    this.author = options.author ?? { name: "fsm-process", email: "fsm@statewalker.com" };
    /** path -> {kind:"blob", id?, bytes?, size} | {kind:"tree", id} | null (tombstone) */
    this.overlay = new Map();
    /** tree id -> Map(name -> entry); trees are immutable so this never goes stale */
    this.trees = new Lru(options.treeCache ?? 4096);
    /** blob id -> bytes of recently committed small blobs (append without inflating) */
    this.hot = new Lru(options.hotBytes ?? 8 * 1024 * 1024, (b) => b.length);
    this.head = undefined;
    this.rootTree = undefined;
    this.stats_ = { blobsStored: 0, treesStored: 0, treesLoaded: 0, commits: 0 };
  }

  async open() {
    this.head = (await this.history.refs.resolve(this.ref))?.objectId;
    this.rootTree = this.head ? await this.history.commits.getTree(this.head) : undefined;
    return this;
  }

  // ---- HEAD tree access -------------------------------------------------------------------
  async entriesOf(treeId) {
    if (!treeId) return new Map();
    let m = this.trees.get(treeId);
    if (m) return m;
    m = new Map();
    const loaded = this.history.trees.entries
      ? await this.history.trees.entries(treeId)
      : await this.history.trees.load(treeId);
    if (loaded) for await (const e of loaded) m.set(e.name, e);
    this.stats_.treesLoaded++;
    this.trees.set(treeId, m);
    return m;
  }

  /** The HEAD entry at `path` ("" = root). */
  async headEntry(path) {
    if (!this.rootTree) return undefined;
    let entry = { name: "", mode: MODE_TREE, id: this.rootTree };
    if (!path) return entry;
    for (const name of path.split("/")) {
      if (entry.mode !== MODE_TREE) return undefined;
      entry = (await this.entriesOf(entry.id)).get(name);
      if (!entry) return undefined;
    }
    return entry;
  }

  /**
   * What is at `path` once the overlay is applied: {kind:"blob"|"tree", ...} or undefined.
   * Walks from the path up: the nearest overlay record on the path or an ancestor decides.
   */
  async resolve(path) {
    if (this.overlay.has(path)) {
      const o = this.overlay.get(path);
      if (o === null) return this.hasOverlayChildren(path) ? { kind: "dir" } : undefined;
      return o;
    }
    // an ancestor replaced by a tombstone or a copied tree?
    for (let p = parentOf(path); ; p = parentOf(p)) {
      if (this.overlay.has(p)) {
        const o = this.overlay.get(p);
        if (o === null) return this.hasOverlayChildren(path) ? { kind: "dir" } : undefined;
        if (o.kind === "blob") return undefined;
        if (o.kind === "tree") return this.underTree(o.id, path.slice(p.length + 1));
        break;
      }
      if (!p) break;
    }
    const e = await this.headEntry(path);
    if (e) return e.mode === MODE_TREE ? { kind: "tree", id: e.id } : { kind: "blob", id: e.id };
    return this.hasOverlayChildren(path) ? { kind: "dir" } : undefined;
  }

  async underTree(treeId, rel) {
    let entry = { mode: MODE_TREE, id: treeId };
    for (const name of rel.split("/")) {
      if (entry.mode !== MODE_TREE) return undefined;
      entry = (await this.entriesOf(entry.id)).get(name);
      if (!entry) return undefined;
    }
    return entry.mode === MODE_TREE ? { kind: "tree", id: entry.id } : { kind: "blob", id: entry.id };
  }

  hasOverlayChildren(path) {
    const prefix = path ? `${path}/` : "";
    for (const [k, v] of this.overlay) if (v !== null && k.startsWith(prefix) && k !== path) return true;
    return false;
  }

  async bytesOf(rec) {
    if (rec.bytes) return rec.bytes;
    const hot = this.hot.get(rec.id);
    if (hot) return hot;
    const content = await this.history.blobs.load(rec.id);
    return content ? collect(content) : new Uint8Array(0);
  }

  // ---- FilesApi ---------------------------------------------------------------------------
  async *read(path, options = {}) {
    const rec = await this.resolve(norm(path));
    if (!rec || rec.kind !== "blob") return;
    if (options.start === undefined && options.length === undefined && !rec.bytes) {
      const hot = this.hot.get(rec.id);
      if (hot) {
        yield hot;
        return;
      }
      const content = await this.history.blobs.load(rec.id);
      if (content) yield* content; // streams from the store
      return;
    }
    const bytes = await this.bytesOf(rec);
    const start = options.start ?? 0;
    const end = options.length === undefined ? bytes.length : start + options.length;
    yield bytes.subarray(start, end);
  }

  async write(path, content, size) {
    path = norm(path);
    if (this.mode === "eager") {
      const id = await this.history.blobs.store(content, size);
      this.stats_.blobsStored++;
      this.overlay.set(path, { kind: "blob", id });
    } else {
      const bytes = content instanceof Uint8Array ? content : await collect(content);
      this.overlay.set(path, { kind: "blob", bytes, size: bytes.length });
    }
  }

  /** O_APPEND: in buffered mode the step's bytes grow in memory; the blob is stored once. */
  async append(path, content) {
    path = norm(path);
    const add = content instanceof Uint8Array ? content : await collect(content);
    const rec = await this.resolve(path);
    const prev = rec?.kind === "blob" ? await this.bytesOf(rec) : new Uint8Array(0);
    const next = concat(prev, add);
    if (this.mode === "eager") {
      const id = await this.history.blobs.store([next], next.length);
      this.stats_.blobsStored++;
      this.hot.set(id, next);
      this.overlay.set(path, { kind: "blob", id });
    } else {
      this.overlay.set(path, { kind: "blob", bytes: next, size: next.length });
    }
  }

  async mkdir() {} // git keeps no empty folders

  async remove(path) {
    path = norm(path);
    const had = await this.resolve(path);
    for (const k of [...this.overlay.keys()]) if (k.startsWith(`${path}/`)) this.overlay.delete(k);
    this.overlay.set(path, null);
    return !!had;
  }

  async stats(path) {
    const rec = await this.resolve(norm(path));
    if (!rec) return undefined;
    if (rec.kind !== "blob") return { kind: "directory" };
    return { kind: "file", size: rec.size ?? (await this.history.blobs.size(rec.id)) };
  }

  async exists(path) {
    return !!(await this.resolve(norm(path)));
  }

  async *list(path, options = {}) {
    path = norm(path);
    const rec = await this.resolve(path);
    if (!rec || rec.kind === "blob") return;
    const names = new Map(); // name -> "file"|"directory"
    if (rec.kind === "tree") {
      for (const [name, e] of await this.entriesOf(rec.id))
        names.set(name, e.mode === MODE_TREE ? "directory" : "file");
    }
    const prefix = path ? `${path}/` : "";
    for (const [k, v] of this.overlay) {
      if (!k.startsWith(prefix)) continue;
      const rest = k.slice(prefix.length);
      const slash = rest.indexOf("/");
      const name = slash < 0 ? rest : rest.slice(0, slash);
      if (slash < 0) {
        if (v === null) names.delete(name);
        else names.set(name, v.kind === "blob" ? "file" : "directory");
      } else if (v !== null) names.set(name, "directory");
    }
    // a tombstoned child folder with live overlay files below survives
    for (const name of [...names.keys()].sort()) {
      const child = prefix + name;
      if (!(await this.resolve(child))) continue;
      const kind = names.get(name);
      yield { name, path: `/${child}`, kind };
      if (options.recursive && kind === "directory") yield* this.list(child, options);
    }
  }

  async move(source, target) {
    const ok = await this.copy(source, target);
    if (ok) await this.remove(source);
    return ok;
  }

  /** Copies share objects: a file copies its blob id, a folder its tree id (no bytes move). */
  async copy(source, target) {
    source = norm(source);
    target = norm(target);
    const rec = await this.resolve(source);
    if (!rec) return false;
    if (rec.kind === "dir" || (rec.kind === "tree" && this.hasOverlayChildren(source))) {
      for await (const e of this.list(source, { recursive: true })) {
        if (e.kind === "file") await this.copy(e.path, target + e.path.slice(source.length + 1));
      }
      return true;
    }
    this.overlay.set(target, rec.bytes ? { ...rec } : { kind: rec.kind, id: rec.id, size: rec.size });
    return true;
  }

  // ---- commit -----------------------------------------------------------------------------
  get dirty() {
    return this.overlay.size > 0;
  }

  async storeBlob(path, rec) {
    if (rec.id) return rec.id;
    let bytes = rec.bytes;
    if (this.lfs && bytes.length > this.lfsThreshold) {
      const { createLfsPointer, formatLfsPointer } = await import("@statewalker/vcs-transport-lfs");
      const pointer = await createLfsPointer(bytes);
      const put = await this.lfs.put(bytes, pointer);
      if (!put.ok) throw new Error(`LFS ${path}: ${put.reason}`);
      bytes = enc.encode(formatLfsPointer(pointer));
    }
    const id = await this.history.blobs.store([bytes], bytes.length);
    this.stats_.blobsStored++;
    if (bytes.length <= 2 * 1024 * 1024) this.hot.set(id, bytes);
    return id;
  }

  /** Folds `changes` (relative path -> rec|null) into `treeId`; undefined when empty. */
  async applyChanges(treeId, changes, prefix) {
    const here = new Map();
    const below = new Map();
    for (const [p, rec] of changes) {
      const slash = p.indexOf("/");
      if (slash < 0) here.set(p, rec);
      else {
        const head = p.slice(0, slash);
        let sub = below.get(head);
        if (!sub) below.set(head, (sub = new Map()));
        sub.set(p.slice(slash + 1), rec);
      }
    }
    const entries = new Map(await this.entriesOf(treeId)); // copy: cached maps are shared
    for (const [name, rec] of here) {
      if (rec === null) entries.delete(name);
      else if (rec.kind === "tree") entries.set(name, { name, mode: MODE_TREE, id: rec.id });
      else entries.set(name, { name, mode: MODE_FILE, id: await this.storeBlob(prefix + name, rec) });
    }
    for (const [name, sub] of below) {
      const prev = entries.get(name);
      const base = here.has(name) ? (here.get(name)?.kind === "tree" ? here.get(name).id : undefined)
        : prev?.mode === MODE_TREE ? prev.id : undefined;
      const id = await this.applyChanges(base, sub, `${prefix}${name}/`);
      if (id === undefined) entries.delete(name);
      else entries.set(name, { name, mode: MODE_TREE, id });
    }
    if (entries.size === 0) return undefined;
    const id = await this.history.trees.store([...entries.values()]);
    this.stats_.treesStored++;
    this.trees.set(id, entries); // write-through: the next commit reads it without inflating
    return id;
  }

  async commit(message, time = Date.now()) {
    const tree = (await this.applyChanges(this.rootTree, this.overlay, "")) ??
      (await this.history.trees.store([]));
    const who = { ...this.author, timestamp: Math.floor(time / 1000), tzOffset: "+0000" };
    const id = await this.history.commits.store({
      tree,
      parents: this.head ? [this.head] : [],
      author: who,
      committer: who,
      message: message.endsWith("\n") ? message : `${message}\n`,
    });
    await this.history.refs.set(this.ref, id);
    this.stats_.commits++;
    this.head = id;
    this.rootTree = tree;
    this.overlay.clear();
    return id;
  }

  /** The log as the commit chain: yields commit messages from HEAD back. */
  async *commitLog(from = this.head) {
    let id = from;
    while (id) {
      const c = await this.history.commits.load(id);
      if (!c) return;
      yield { id, message: c.message };
      id = c.parents[0];
    }
  }
}

export { collect, once };

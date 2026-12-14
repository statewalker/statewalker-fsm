// Backends for the prototype: the files backend on a real temp folder (byte-counting FilesApi
// wrapper), and the mem backend (vcs-core MemoryRawStorage, byte-counting).
import fs from "node:fs";
import path from "node:path";
import { createHistoryFromComponents, createGitObjects, MemoryRawStorage, rawStorageStaging } from "@statewalker/vcs-core";
import { createGitFilesBackend } from "@statewalker/vcs-store-files";
import { createNodeFilesApi } from "@statewalker/vcs-utils-node";
import { createFilesLfsStore } from "@statewalker/vcs-transport-lfs";

/** Wraps a FilesApi, counting the bytes written (write/append/createExclusive). */
export function countingFiles(files, counter) {
  const count = (content) =>
    (async function* () {
      for await (const c of content) {
        counter.bytes += c.length;
        counter.writes += 0;
        yield c;
      }
    })();
  const proxy = Object.create(files);
  proxy.write = (p, c) => (counter.writes++, files.write(p, count(c)));
  if (files.append) proxy.append = (p, c) => (counter.writes++, files.append(p, count(c)));
  if (files.createExclusive) proxy.createExclusive = (p, c) => (counter.writes++, files.createExclusive(p, count(c)));
  if (files.withLstatCache) proxy.withLstatCache = (o) => countingFiles(files.withLstatCache(o), counter);
  // bind the rest
  for (const k of ["read", "mkdir", "remove", "stats", "list", "exists", "move", "copy", "touch", "lstat", "rmdir", "listKinds"]) {
    if (typeof files[k] === "function") proxy[k] = files[k].bind(files);
  }
  return proxy;
}

export function duBytes(dir) {
  let bytes = 0, files = 0;
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else { bytes += fs.statSync(p).size; files++; }
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return { bytes, files };
}

export async function filesBackend(root, { lfs = false } = {}) {
  fs.rmSync(root, { recursive: true, force: true });
  fs.mkdirSync(root, { recursive: true });
  const counter = { bytes: 0, writes: 0 };
  const files = countingFiles(createNodeFilesApi({ rootDir: root }), counter);
  const { history } = await createGitFilesBackend({ files, create: true, defaultBranch: "main", logAllRefUpdates: false });
  return {
    kind: "files",
    history,
    counter,
    lfs: lfs ? createFilesLfsStore(files, ".git") : undefined,
    // loose objects + everything under .git
    usage() {
      const all = duBytes(path.join(root, ".git"));
      const objs = duBytes(path.join(root, ".git", "objects"));
      return { storedBytes: all.bytes, objectFiles: objs.files };
    },
    cleanup() { fs.rmSync(root, { recursive: true, force: true }); },
  };
}

export async function memBackend() {
  const raw = new MemoryRawStorage();
  const counter = { bytes: 0, writes: 0 };
  const store = raw.store.bind(raw);
  raw.store = (key, content) => {
    counter.writes++;
    return store(key, (async function* () { for await (const c of content) { counter.bytes += c.length; yield c; } })());
  };
  const history = createHistoryFromComponents({ objects: createGitObjects(rawStorageStaging(raw)), refs: { type: "memory" } });
  await history.initialize?.();
  return {
    kind: "mem",
    history,
    counter,
    raw,
    async usage() {
      let bytes = 0;
      for await (const k of raw.keys()) bytes += await raw.size(k);
      return { storedBytes: bytes, objectFiles: raw.count };
    },
    cleanup() { raw.clear(); },
  };
}

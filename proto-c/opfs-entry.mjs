// Runs the workload on webrun-vcs's files backend over OPFS (BrowserFilesApi), in headless Chrome.
import { BrowserFilesApi } from "@statewalker/webrun-files-browser";
import { createGitFilesBackend, gc } from "@statewalker/vcs-store-files";
import { run, snapshotPathParts } from "./workload.mjs";

async function countFiles(dir) {
  let n = 0, bytes = 0;
  for await (const [, h] of dir.entries()) {
    if (h.kind === "file") { n++; bytes += (await h.getFile()).size; }
    else { const r = await countFiles(h); n += r.n; bytes += r.bytes; }
  }
  return { n, bytes };
}

window.bench = async ({ depth, siblings, chunk, steps, every, doGc }) => {
  const root = await navigator.storage.getDirectory();
  try { await root.removeEntry("bench", { recursive: true }); } catch {}
  const dirH = await root.getDirectoryHandle("bench", { create: true });
  const files = new BrowserFilesApi({ rootHandle: dirH });
  const fb = await createGitFilesBackend({ files, create: true, logAllRefUpdates: false });
  const history = fb.history;
  await history.initialize?.();
  const store = {
    blob: (b) => history.blobs.store([b]),
    tree: (es) => history.trees.store(es.map((e) => ({ mode: e.mode === "40000" ? 0o40000 : 0o100644, name: e.name, id: e.id }))),
    commit: ({ tree, parents, ts, message }) => {
      const who = { name: "Engine", email: "engine@example.org", timestamp: ts, tzOffset: "+0000" };
      return history.commits.store({ tree, parents, author: who, committer: who, message });
    },
  };
  const ids = [];
  const samples = [];
  let lt = performance.now();
  const t0 = performance.now();
  const r = await run(store, { depth, siblings, chunkEntries: chunk }, { steps, every, onCommit: async (i, id) => {
    ids.push(id);
    await history.refs.set("refs/heads/main", id);
    if (i % 500 === 0) { const now = performance.now(); samples.push({ at: i, msPerCommit: +((now - lt) / 500).toFixed(2) }); lt = now; }
  } });
  const out = { backend: "files-opfs", depth, siblings, chunk, steps, every, commits: r.commits, head: r.head, wallMs: Math.round(performance.now() - t0) };
  out.msPerCommit = +(out.wallMs / r.commits).toFixed(2);
  out.samples = samples;
  const objDir = await (await dirH.getDirectoryHandle(".git")).getDirectoryHandle("objects");
  out.objects = await countFiles(objDir);
  out.estimate = await navigator.storage.estimate();
  const readOld = async () => {
    const old = ids[Math.floor(ids.length / 10)];
    const once = async () => {
      let id = (await history.commits.load(old)).tree;
      for (const n of snapshotPathParts(depth)) id = (await history.trees.getEntry(id, n)).id;
      let n = 0; for await (const c of await history.blobs.load(id)) n += c.length; return n;
    };
    const t = performance.now(); await once(); const first = performance.now() - t;
    const t2 = performance.now(); for (let i = 0; i < 20; i++) await once();
    return { firstMs: +first.toFixed(2), avgMs: +((performance.now() - t2) / 20).toFixed(2) };
  };
  const walk = async () => { const t = performance.now(); let n = 0; for await (const id of history.commits.walkAncestry(r.head, { limit: 1000 })) { await history.commits.load(id); n++; } return { n, ms: Math.round(performance.now() - t) }; };
  out.readOld = await readOld();
  out.log1000 = await walk();
  if (doGc) {
    const t = performance.now();
    try {
      await gc({ history, files, gitDir: ".git", objects: fb.objects, packs: fb.packs, pruneExpireMs: 0, writeCommitGraph: false });
    } catch (e) { out.gcError = String(e?.stack ?? e).slice(0, 600); }
    out.gcMs = Math.round(performance.now() - t);
    out.afterGc = { objects: await countFiles(objDir), estimate: await navigator.storage.estimate(), readOld: await readOld(), log1000: await walk() };
  }
  return out;
};
window.ready = true;

// Raw OPFS floor: N small files through createWritable (what BrowserFilesApi.write uses),
// and through a worker's createSyncAccessHandle is not reachable from here; main thread only.
window.probe = async (n) => {
  const root = await navigator.storage.getDirectory();
  try { await root.removeEntry("probe", { recursive: true }); } catch {}
  const d = await root.getDirectoryHandle("probe", { create: true });
  const data = new Uint8Array(300).fill(7);
  const t = performance.now();
  for (let i = 0; i < n; i++) {
    const sub = await d.getDirectoryHandle((i % 256).toString(16).padStart(2, "0"), { create: true });
    const fh = await sub.getFileHandle(`f${i}`, { create: true });
    const w = await fh.createWritable();
    await w.write(data);
    await w.close();
  }
  const writeMs = (performance.now() - t) / n;
  const t2 = performance.now();
  for (let i = 0; i < n; i++) {
    const sub = await d.getDirectoryHandle((i % 256).toString(16).padStart(2, "0"));
    const fh = await sub.getFileHandle(`f${i}`);
    await (await fh.getFile()).arrayBuffer();
  }
  const readMs = (performance.now() - t2) / n;
  const t3 = performance.now();
  for (let i = 0; i < n; i++) {
    const sub = await d.getDirectoryHandle((i % 256).toString(16).padStart(2, "0"));
    try { await sub.getFileHandle(`missing${i}`); } catch {}
  }
  const missMs = (performance.now() - t3) / n;
  const t4 = performance.now();
  for (let i = 0; i < Math.min(n, 200); i++) await navigator.locks.request(`l${i}`, { ifAvailable: true }, async () => {});
  const lockMs = (performance.now() - t4) / Math.min(n, 200);
  return { n, writeMsPerFile: +writeMs.toFixed(3), readMsPerFile: +readMs.toFixed(3), missingLookupMs: +missMs.toFixed(3), lockMs: +lockMs.toFixed(3) };
};

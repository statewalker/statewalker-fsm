// Large files written once: plain blob (size known / unknown), through the overlay (buffered),
// and LFS (pointer blob + LFS object). Each case in its own process:
// node bench/large.mjs '{"backend":"files","size":16777216,"how":"blob-sized"}'
import { createFilesLfsStore, createLfsPointer, formatLfsPointer } from "@statewalker/vcs-transport-lfs";
import { createInMemoryFilesApi } from "@statewalker/vcs-utils/files";
import { filesBackend, memBackend } from "../src/backends.mjs";
import { GitOverlayFiles } from "../src/git-overlay-files.mjs";

const cfg = JSON.parse(process.argv[2]);
const root = `/tmp/claude-0/s/731387645006/scratchpad/proto-a/tmp/large-${process.pid}`;
const b = cfg.backend === "files" ? await filesBackend(root) : await memBackend();
const CH = 64 * 1024;

let base = 0, peak = 0;
const mem = () => { const m = process.memoryUsage(); return m.heapUsed + m.external; };
const sample = () => { peak = Math.max(peak, mem() - base); };
const timer = setInterval(sample, 2);

/** Deterministic, incompressible content, produced chunk by chunk (the source is never whole). */
async function* source(size) {
  let x = 0x9e3779b9;
  for (let off = 0; off < size; off += CH) {
    const n = Math.min(CH, size - off);
    const c = new Uint8Array(n);
    const v = new Uint32Array(c.buffer, 0, n >> 2);
    for (let i = 0; i < v.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; v[i] = x >>> 0; }
    sample();
    yield c;
    await null;
  }
}

globalThis.gc?.();
base = mem();
const t0 = performance.now();
const c0 = process.cpuUsage();
let note = "";
const { history } = b;
if (cfg.how === "blob-sized") {
  await history.blobs.store(source(cfg.size), cfg.size);
} else if (cfg.how === "blob-unsized") {
  await history.blobs.store(source(cfg.size));
} else if (cfg.how === "overlay-eager") {
  const f = await new GitOverlayFiles(history, { mode: "eager" }).open();
  await f.write("big.bin", source(cfg.size));
  await f.commit("big");
} else if (cfg.how === "overlay-buffered") {
  const f = await new GitOverlayFiles(history, { mode: "buffered" }).open();
  await f.write("big.bin", source(cfg.size));
  await f.commit("big");
} else if (cfg.how === "lfs-2pass") {
  // git-lfs's clean: the oid is needed before the object is put, so the content is read twice
  // (a regenerable source here; an unknown stream would have to be spooled first).
  const { countingFiles } = await import("../src/backends.mjs");
  const { createNodeFilesApi } = await import("@statewalker/vcs-utils-node");
  const lfsFiles = countingFiles(cfg.backend === "files" ? createNodeFilesApi({ rootDir: root }) : createInMemoryFilesApi(), b.counter);
  const lfs = createFilesLfsStore(lfsFiles, ".git");
  const pointer = await createLfsPointer(source(cfg.size));
  const put = await lfs.put(source(cfg.size), pointer);
  if (!put.ok) throw new Error(put.reason);
  await history.blobs.store([new TextEncoder().encode(formatLfsPointer(pointer))]);
  note = "content read twice";
}
const wallMs = performance.now() - t0;
const c = process.cpuUsage(c0);
clearInterval(timer);
sample();
const usage = await b.usage();
console.log(JSON.stringify({ ...cfg, wallMs: Math.round(wallMs), cpuMs: Math.round((c.user + c.system) / 1000), bytesWritten: b.counter.bytes, storedGitBytes: usage.storedBytes, objects: usage.objectFiles, peakExtraMB: +(peak / 1048576).toFixed(1), note }));
b.cleanup();

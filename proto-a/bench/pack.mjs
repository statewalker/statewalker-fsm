// Loose-object growth and packing: N one-commit steps on the files backend, then repack.
// node bench/pack.mjs '{"steps":100000,"strategy":"commit","incremental":0}'
//  incremental: when >0, `repack({all:false})` (git repack -d: loose objects only) every that many steps.
import { createGitFilesBackend, repack } from "@statewalker/vcs-store-files";
import { createNodeFilesApi } from "@statewalker/vcs-utils-node";
import fs from "node:fs";
import { execSync } from "node:child_process";
const diskKB = (d) => Number(execSync(`du -sk ${d}`).toString().split("\t")[0]);
import { GitOverlayFiles } from "../src/git-overlay-files.mjs";
import { countingFiles, duBytes } from "../src/backends.mjs";

const cfg = { steps: 100000, strategy: "commit", incremental: 0, deltaSearch: true, ...JSON.parse(process.argv[2] ?? "{}") };
const root = `/tmp/claude-0/s/731387645006/scratchpad/proto-a/tmp/pack-${process.pid}`;
fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(root, { recursive: true });
const counter = { bytes: 0, writes: 0 };
const files = countingFiles(createNodeFilesApi({ rootDir: root }), counter);
const backend = await createGitFilesBackend({ files, create: true, logAllRefUpdates: false });
const enc = new TextEncoder();
const f = await new GitOverlayFiles(backend.history, { mode: "buffered" }).open();
const SNAP_BODY = Array.from({ length: 24 }, (_, i) => `"k${i}":"${(i * 7919).toString(36).repeat(6)}"`).join(",");
let peak = 0;
const sample = () => { const m = process.memoryUsage(); peak = Math.max(peak, m.heapUsed + m.external); };
const t0 = performance.now();
let repackMs = 0, repacks = 0;
for (let s = 0; s < cfg.steps; s++) {
  const entry = `${JSON.stringify({ stamp: String(s).padStart(12, "0"), inst: "inst", type: "transition", from: `S${s % 7}`, to: `S${(s + 1) % 7}`, data: { n: s, r: (s * 2654435761) % 1e9 } })}\n`;
  await f.write("inst/snapshot.json", [enc.encode(`{"step":${s},"state":"S${s % 7}",${SNAP_BODY},"h":"${((s * 2654435761) >>> 0).toString(16)}"}`)]);
  await f.commit(entry, 1_700_000_000_000 + s * 1000);
  if ((s & 255) === 0) sample();
  if (cfg.incremental && (s + 1) % cfg.incremental === 0) {
    const r0 = performance.now();
    await repack({ ...backend, all: false, deltaSearch: cfg.deltaSearch });
    repackMs += performance.now() - r0;
    repacks++;
    sample();
  }
}
const stepMs = performance.now() - t0 - repackMs;
const before = { diskKB: diskKB(`${root}/.git`), git: duBytes(`${root}/.git`), loose: duBytes(`${root}/.git/objects`).files };
const out = { ...cfg, stepUs: Math.round((stepMs * 1000) / cfg.steps), incrementalRepacks: repacks, incrementalRepackMs: Math.round(repackMs), beforeFinal: before };
if (!cfg.incremental) {
  const r0 = performance.now();
  const timer = setInterval(sample, 20);
  const res = await repack({ ...backend, all: true, deltaSearch: cfg.deltaSearch });
  clearInterval(timer);
  out.finalRepackMs = Math.round(performance.now() - r0);
  out.finalRepack = res && { objects: res.objectCount ?? res.objects, packs: res.packs?.length };
}
const packDir = `${root}/.git/objects/pack`;
out.after = { diskKB: diskKB(`${root}/.git`), git: duBytes(`${root}/.git`), packFiles: fs.existsSync(packDir) ? fs.readdirSync(packDir).length : 0, loose: duBytes(`${root}/.git/objects`).files - (fs.existsSync(packDir) ? fs.readdirSync(packDir).length : 0) };
out.peakHeapMB = +(peak / 1048576).toFixed(1);
// a read after packing still works
const g = await new GitOverlayFiles(backend.history).open();
let n = 0;
const r0 = performance.now();
for await (const _ of g.commitLog()) n++;
out.readLog = { entries: n, ms: Math.round(performance.now() - r0) };
fs.rmSync(root, { recursive: true, force: true });
console.log(JSON.stringify(out));

// One measurement, in its own process: node bench/run.mjs '<json config>' -> prints one JSON line.
// config: { backend: "files"|"mem", steps, strategy, mode, depth, width, baselineK, capMs }
//  strategy: "chunk"     log chunk rewritten (appended) each step, closed at 1 MiB / 10,000 entries
//            "entry-flat" one blob per entry, log/<seq>.json in one folder
//            "entry-fan"  one blob per entry, log/<seq div 1000>/<seq mod 1000>.json
//            "commit"     the entry is the commit message; the log is the commit chain
//  baselineK: when set, a plain node fs working folder is written each step and committed every
//             K steps with the engine's approach (changed paths read from disk, applied onto the
//             parent's tree); otherwise GitOverlayFiles commits every step.
import fs from "node:fs";
import path from "node:path";
import { GitOverlayFiles } from "../src/git-overlay-files.mjs";
import { filesBackend, memBackend, duBytes } from "../src/backends.mjs";

const cfg = { backend: "files", steps: 1000, strategy: "chunk", mode: "buffered", depth: 1, width: 1, capMs: 180_000, ...JSON.parse(process.argv[2] ?? "{}") };
const SCRATCH = "/tmp/claude-0/s/731387645006/scratchpad/proto-a/tmp";
const root = path.join(SCRATCH, `run-${process.pid}`);
const enc = new TextEncoder();
const CHUNK_BYTES = 1024 * 1024, CHUNK_ENTRIES = 10_000;

const b = cfg.backend === "files" ? await filesBackend(root) : await memBackend();
const overlay = await new GitOverlayFiles(b.history, { mode: cfg.mode }).open();

// instance folders
const deep = Array.from({ length: Math.max(0, cfg.depth - 1) }, (_, i) => `d${i}`).join("/");
const instances = Array.from({ length: cfg.width }, (_, i) =>
  [deep, cfg.width > 1 ? (cfg.widthFan ? `runs/${Math.floor(i / cfg.widthFan)}/i${i % cfg.widthFan}` : `runs/i${String(i).padStart(4, "0")}`) : "inst"].filter(Boolean).join("/"));
const state = instances.map(() => ({ seq: 0, chunk: undefined, chunkBytes: 0, chunkEntries: 0 }));

const filler = "x".repeat(0); // keep entries ~120 bytes
const entryOf = (step, inst) => `${JSON.stringify({ stamp: String(step).padStart(12, "0"), inst: inst.slice(-5), type: "transition", from: `S${step % 7}`, to: `S${(step + 1) % 7}`, data: { n: step, r: (step * 2654435761) % 1e9 } })}${filler}\n`;
const SNAP_BODY = Array.from({ length: 24 }, (_, i) => `"k${i}":"${(i * 7919).toString(36).repeat(6)}"`).join(",");
const snapshotOf = (step) => `{"step":${step},"state":"S${step % 7}","rand":${(step * 40503) % 65521},${SNAP_BODY},"vars":{"counter":${step},"h":"${((step * 2654435761) >>> 0).toString(16)}"}}`;

// working folder for the baseline
const work = path.join(root, "work");
if (cfg.baselineK) fs.mkdirSync(work, { recursive: true });
let workBytes = 0;
const dirtyPaths = new Set();
function wfWrite(rel, text, append) {
  const p = path.join(work, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  if (append) fs.appendFileSync(p, text); else fs.writeFileSync(p, text);
  workBytes += Buffer.byteLength(text);
  dirtyPaths.add(rel);
}

let peak = 0;
const sample = () => {
  const m = process.memoryUsage();
  peak = Math.max(peak, m.heapUsed + m.external);
};
const commitTimes = [];

async function step(s) {
  const i = s % cfg.width;
  const inst = instances[i];
  const st = state[i];
  const entry = entryOf(s, inst);
  const snap = snapshotOf(s);
  let logPath;
  if (cfg.strategy === "chunk") {
    if (!st.chunk || st.chunkBytes + entry.length > CHUNK_BYTES || st.chunkEntries >= CHUNK_ENTRIES) {
      st.chunk = `${inst}/log/${String(s).padStart(12, "0")}.jsonl`;
      st.chunkBytes = 0;
      st.chunkEntries = 0;
    }
    st.chunkBytes += entry.length;
    st.chunkEntries++;
    logPath = st.chunk;
  } else if (cfg.strategy === "entry-flat") logPath = `${inst}/log/${String(st.seq).padStart(8, "0")}.json`;
  else if (cfg.strategy === "entry-fan") {
    // fan F per folder, enough levels for the run's length: log/<a>/<b>/<c>.json
    const F = cfg.fan ?? 100;
    const levels = Math.max(1, Math.ceil(Math.log(cfg.steps / cfg.width) / Math.log(F) - 1e-9));
    const parts = [];
    let n = st.seq;
    for (let l = 0; l < levels; l++) { parts.unshift(String(n % F).padStart(String(F - 1).length, "0")); n = Math.floor(n / F); }
    parts[0] = `${n}_${parts[0]}`;
    logPath = `${inst}/log/${parts.join("/")}.json`;
  }
  st.seq++;

  if (cfg.baselineK) {
    if (logPath) wfWrite(logPath, entry, cfg.strategy === "chunk");
    wfWrite(`${inst}/snapshot.json`, snap, false);
    if ((s + 1) % cfg.baselineK === 0) await baselineCommit(s, entry);
    return;
  }
  if (logPath) {
    if (cfg.strategy === "chunk") await overlay.append(logPath, enc.encode(entry));
    else await overlay.write(logPath, [enc.encode(entry)]);
  }
  await overlay.write(`${inst}/snapshot.json`, [enc.encode(snap)]);
  await overlay.commit(cfg.strategy === "commit" ? entry : `step ${s}`, 1_700_000_000_000 + s * 1000);
}

// The engine's run commit: read each changed path from the working folder, apply onto the parent tree.
async function baselineCommit(s, entry) {
  for (const rel of dirtyPaths) {
    const bytes = fs.readFileSync(path.join(work, rel));
    overlay.overlay.set(rel, { kind: "blob", bytes, size: bytes.length });
  }
  dirtyPaths.clear();
  await overlay.commit(`run commit ${s}`, 1_700_000_000_000 + s * 1000);
}

const t0 = performance.now();
const c0 = process.cpuUsage();
let done = 0;
let capped = false;
const checkpoints = [];
for (let s = 0; s < cfg.steps; s++) {
  await step(s);
  done++;
  if ((s & 63) === 0) sample();
  if ((s + 1) % Math.max(1, Math.floor(cfg.steps / 10)) === 0) {
    const c = process.cpuUsage(c0);
    checkpoints.push({ steps: s + 1, cpuMs: Math.round((c.user + c.system) / 1000), bytes: b.counter.bytes });
  }
  if ((s & 15) === 0 && performance.now() - t0 > cfg.capMs) { capped = true; break; }
}
if (cfg.baselineK && dirtyPaths.size) await baselineCommit(done, "");
sample();
const c = process.cpuUsage(c0);
const wallMs = performance.now() - t0;
const usage = await b.usage();
const cpuUs = c.user + c.system;
const out = {
  ...cfg,
  stepsDone: done,
  capped,
  wallMs: Math.round(wallMs),
  cpuUsPerStep: Math.round(cpuUs / done),
  bytesPerStep: Math.round(b.counter.bytes / done),
  workBytesPerStep: cfg.baselineK ? Math.round(workBytes / done) : 0,
  storedBytes: usage.storedBytes,
  objects: usage.objectFiles,
  workFolderBytes: cfg.baselineK ? duBytes(work).bytes : 0,
  peakHeapMB: +(peak / 1048576).toFixed(1),
  commits: overlay.stats_.commits,
  treesStored: overlay.stats_.treesStored,
  treesLoaded: overlay.stats_.treesLoaded,
  checkpoints,
};
// log read cost for the commit strategy: walk the whole chain
if (cfg.strategy === "commit" && cfg.readLog) {
  const r0 = performance.now();
  let n = 0;
  for await (const _ of overlay.commitLog()) n++;
  out.readLogMs = Math.round(performance.now() - r0);
  out.readLogEntries = n;
}
b.cleanup();
console.log(JSON.stringify(out));

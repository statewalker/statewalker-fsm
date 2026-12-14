// Deterministic FSM-run workload: each engine step appends one ~120 B log entry to the
// instance's current log chunk, rewrites snapshot.json (~1.5 KB) and run.json (~1 KB).
//
// Tree layout for depth d, s sibling instances, chunk limit L entries:
//   root / l01 / ... / l(d-1) / { run.json, i0000/, i0001/, ... i(s-1)/ }
//   i0000/ { log/ { <stamp>.jsonl ... }, snapshot.json }     (the active instance)
//   i0001.. / { snapshot.json }                               (static siblings)
// Trees rewritten per commit: log, i0000, the d-1 "l" folders, root = d + 2.
//
// A Store adapter: { blob(bytes) -> id, tree(entries[{mode:"40000"|"100644",name,id}]) -> id,
//                    commit({tree, parents, ts, message}) -> id }

const enc = new TextEncoder();

function mulberry32(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STATES = ["Idle", "Load", "Parse", "Validate", "Plan", "Execute", "Wait", "Retry", "Commit", "Done"];
const EVENTS = ["tick", "next", "ok", "fail", "timeout", "input", "resume"];

export function gitTreeSort(entries) {
  const key = (e) => (e.mode === "40000" ? `${e.name}/` : e.name);
  return entries.sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
}

export class Workload {
  constructor({ depth = 1, siblings = 1, chunkEntries = 100, seed = 42 } = {}) {
    this.depth = depth;
    this.siblings = siblings;
    this.chunkEntries = chunkEntries;
    this.rand = mulberry32(seed);
    this.step = 0;
    this.state = "Idle";
    this.vars = {};
    for (let i = 0; i < 50; i++) this.vars[`var_${String(i).padStart(2, "0")}`] = Math.floor(this.rand() * 1e6);
    this.history = []; // state stack
    this.chunkName = null;
    this.chunkParts = []; // current chunk lines
    this.sealed = []; // [{name, id}] closed chunks (ids in the current store)
    this.chunkBlobId = null;
    this.pendingSeals = [];
  }

  stamp(n = this.step) {
    return String(n).padStart(10, "0");
  }

  /** Advance one engine step (no store writes). */
  advance() {
    this.step++;
    const from = this.state;
    const event = EVENTS[Math.floor(this.rand() * EVENTS.length)];
    const to = STATES[Math.floor(this.rand() * STATES.length)];
    this.state = to;
    const k1 = `var_${String(Math.floor(this.rand() * 50)).padStart(2, "0")}`;
    const k2 = `var_${String(Math.floor(this.rand() * 50)).padStart(2, "0")}`;
    this.vars[k1] = Math.floor(this.rand() * 1e6);
    this.vars[k2] = Math.floor(this.rand() * 1e6);
    this.history.push(to);
    if (this.history.length > 6) this.history.shift();
    const entry = `${JSON.stringify({ stamp: this.stamp(), from, event, to, set: { [k1]: this.vars[k1] }, t: 1765000000000 + this.step * 137 })}\n`;
    // roll the chunk
    if (this.chunkName === null || this.chunkParts.length >= this.chunkEntries) {
      if (this.chunkName !== null) this.pendingSeals.push({ name: this.chunkName, bytes: this.chunkBytes() });
      this.chunkName = `${this.stamp()}.jsonl`;
      this.chunkParts = [];
    }
    this.chunkParts.push(entry);
    this.lastEntryLen = entry.length;
  }

  chunkBytes() {
    return enc.encode(this.chunkParts.join(""));
  }

  snapshotBytes() {
    const snap = {
      instance: "i0000",
      run: "run-0001",
      stamp: this.stamp(),
      step: this.step,
      state: this.state,
      stack: this.history,
      status: "running",
      vars: this.vars,
      timers: [{ id: "t1", at: 1765000000000 + this.step * 137 + 5000 }],
    };
    return enc.encode(`${JSON.stringify(snap, null, 2)}\n`);
  }

  runBytes() {
    const run = {
      id: "run-0001",
      process: "org.example.process",
      version: "1.4.2",
      status: "running",
      stamp: this.stamp(),
      steps: this.step,
      startedAt: "2026-12-01T00:00:00.000Z",
      updatedAt: new Date(Date.UTC(2026, 11, 1) + this.step * 137).toISOString(),
      instances: this.siblings,
      root: "i0000",
      layout: { version: 1, chunkBytes: 1048576, chunkEntries: 10000 },
      labels: { owner: "user-1234", env: "prod", region: "eu-west" },
      inputs: { request: "req-000123", args: ["alpha", "beta", "gamma"] },
      notes: "x".repeat(400),
    };
    return enc.encode(`${JSON.stringify(run, null, 2)}\n`);
  }

  static siblingSnapshot(i) {
    return enc.encode(
      `${JSON.stringify({ instance: `i${String(i).padStart(4, "0")}`, state: "Done", status: "done", vars: { a: i, b: i * 7, note: "y".repeat(900) } }, null, 2)}\n`,
    );
  }
}

/** Builds the static parts once per store (sibling instance trees). */
export async function prepare(store, w) {
  const sibs = [];
  for (let i = 1; i < w.siblings; i++) {
    const b = await store.blob(Workload.siblingSnapshot(i));
    const t = await store.tree([{ mode: "100644", name: "snapshot.json", id: b }]);
    sibs.push({ mode: "40000", name: `i${String(i).padStart(4, "0")}`, id: t });
  }
  return { sibs };
}

/** Writes the current state as one commit: 3 blobs + d+2 trees + 1 commit. */
export async function commitState(store, w, ctx, parent) {
  for (const seal of w.pendingSeals) {
    const id = await store.blob(seal.bytes);
    w.sealed.push({ mode: "100644", name: seal.name, id });
  }
  w.pendingSeals = [];
  const chunkId = await store.blob(w.chunkBytes());
  const snapId = await store.blob(w.snapshotBytes());
  const runId = await store.blob(w.runBytes());
  const logTree = await store.tree(gitTreeSort([...w.sealed, { mode: "100644", name: w.chunkName, id: chunkId }]));
  const inst = await store.tree(
    gitTreeSort([
      { mode: "40000", name: "log", id: logTree },
      { mode: "100644", name: "snapshot.json", id: snapId },
    ]),
  );
  let cur = await store.tree(
    gitTreeSort([{ mode: "100644", name: "run.json", id: runId }, { mode: "40000", name: "i0000", id: inst }, ...ctx.sibs]),
  );
  for (let level = w.depth - 1; level >= 1; level--) {
    cur = await store.tree([{ mode: "40000", name: `l${String(level).padStart(2, "0")}`, id: cur }]);
  }
  return store.commit({
    tree: cur,
    parents: parent ? [parent] : [],
    ts: 1765000000 + w.step,
    message: `${w.stamp()} step\n`,
  });
}

/** The path of snapshot.json from the root. */
export function snapshotPathParts(depth) {
  const parts = [];
  for (let level = 1; level <= depth - 1; level++) parts.push(`l${String(level).padStart(2, "0")}`);
  parts.push("i0000", "snapshot.json");
  return parts;
}

/** Run `steps` engine steps, committing every `every` steps. Calls onCommit(i, id). */
export async function run(store, opts, { steps, every = 1, onCommit } = {}) {
  const w = new Workload(opts);
  const ctx = await prepare(store, w);
  let head = null;
  let commits = 0;
  for (let s = 1; s <= steps; s++) {
    w.advance();
    if (s % every === 0 || s === steps) {
      head = await commitState(store, w, ctx, head);
      commits++;
      if (onCommit) await onCommit(commits, head, s);
    }
  }
  return { head, commits, workload: w };
}

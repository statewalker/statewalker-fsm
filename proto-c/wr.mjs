// webrun-vcs backends under the same workload.
// usage: node wr.mjs <backend> <dir> depth siblings chunk steps every [gc]
//   backend: files-node | files-do-sqlite | sql-native | sql-raw | mem-raw
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { run, snapshotPathParts } from "./workload.mjs";

const [backend, dir, depth, siblings, chunk, steps, every, doGc] = process.argv.slice(2);
fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const out = { kind: "webrun", backend, depth: +depth, siblings: +siblings, chunk: +chunk, steps: +steps, every: +every };
let history; // { blobs, trees, commits, refs? }
let sizes; // async () => {...}
let db;
let files;
let filesBackend;

// --- a DatabaseClient over better-sqlite3 (sequential use only)
// prepared statements cached by text: better-sqlite3 frees a statement's native memory only at GC
const stmtCache = new WeakMap();
function prep(db, sql) {
  let m = stmtCache.get(db);
  if (!m) stmtCache.set(db, (m = new Map()));
  let st = m.get(sql);
  if (!st) m.set(sql, (st = db.prepare(sql)));
  return st;
}
function betterSqliteClient(db) {
  const client = {
    async query(sql, params = []) {
      return prep(db, sql).all(...params.map(bind));
    },
    async execute(sql, params = []) {
      const st = prep(db, sql);
      if (st.reader) {
        st.all(...params.map(bind));
        return { lastInsertRowId: 0, changes: 0 };
      }
      const r = st.run(...params.map(bind));
      return { lastInsertRowId: Number(r.lastInsertRowid), changes: r.changes };
    },
    depth: 0,
    async transaction(fn) {
      if (client.depth > 0) return fn(client);
      db.exec("BEGIN");
      client.depth++;
      try {
        const r = await fn(client);
        client.depth--;
        db.exec("COMMIT");
        return r;
      } catch (e) {
        client.depth--;
        db.exec("ROLLBACK");
        throw e;
      }
    },
    async close() {},
  };
  return client;
}
const bind = (v) => (v instanceof Uint8Array && !Buffer.isBuffer(v) ? Buffer.from(v.buffer, v.byteOffset, v.byteLength) : v);

function sqliteSizes(db, file) {
  return async () => {
    db.pragma("wal_checkpoint(TRUNCATE)");
    const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map((r) => r.name);
    const rows = {};
    let total = 0;
    for (const t of tables) {
      const n = db.prepare(`SELECT count(*) c FROM "${t}"`).get().c;
      if (n) rows[t] = n;
      total += n;
    }
    const pageCount = db.pragma("page_count", { simple: true });
    const pageSize = db.pragma("page_size", { simple: true });
    let payload;
    try {
      payload = db.prepare("SELECT sum(pgsize) s FROM dbstat").get().s;
    } catch {}
    return { rows, totalRows: total, dbBytes: pageCount * pageSize, fileBytes: fs.statSync(file).size, dbstatBytes: payload };
  };
}

function duSizes(root) {
  return async () => {
    const obj = path.join(root, ".git", "objects");
    const filesN = Number(execFileSync("sh", ["-c", `find ${obj} -type f | wc -l`]).toString().trim());
    const app = Number(execFileSync("du", ["-sb", obj]).toString().split("\t")[0]);
    const alloc = Number(execFileSync("du", ["-sk", obj]).toString().split("\t")[0]);
    const logs = fs.existsSync(path.join(root, ".git", "logs")) ? Number(execFileSync("du", ["-sb", path.join(root, ".git", "logs")]).toString().split("\t")[0]) : 0;
    return { files: filesN, apparentBytes: app, allocKiB: alloc, reflogBytes: logs };
  };
}

if (backend === "files-node") {
  const { createNodeFilesApi } = await import("@statewalker/vcs-utils-node/files");
  const { createGitFilesBackend } = await import("@statewalker/vcs-store-files");
  files = createNodeFilesApi({ rootDir: dir });
  filesBackend = await createGitFilesBackend({ files, create: true, logAllRefUpdates: process.env.REFLOG === "1" });
  history = filesBackend.history;
  await history.initialize?.();
  sizes = duSizes(dir);
} else if (backend === "files-do-sqlite") {
  // fsm-process.core's Durable Object run store (fs_entries + fs_extents) on better-sqlite3,
  // with the files backend on top, as run-object.ts wires it.
  const { sqlRunStore } = await import("./fsm-sql-store.ts");
  const file = path.join(dir, "do.sqlite");
  db = new Database(file);
  db.pragma("journal_mode = WAL");
  const sql = {
    exec(query, ...b) {
      const st = prep(db, query);
      const rows = st.reader ? st.all(...b.map(bind)) : (st.run(...b.map(bind)), []);
      return { toArray: () => rows, one: () => rows[0], [Symbol.iterator]: () => rows[Symbol.iterator]() };
    },
  };
  const store = sqlRunStore({ sql, transactionSync: (fn) => db.transaction(fn)() });
  const { createGitFilesBackend } = await import("@statewalker/vcs-store-files");
  files = store.files;
  filesBackend = await createGitFilesBackend({ files, gitDir: "/repo/.git", create: true, logAllRefUpdates: process.env.REFLOG === "1" });
  history = filesBackend.history;
  await history.initialize?.();
  sizes = sqliteSizes(db, file);
} else if (backend === "sql-native" || backend === "sql-raw") {
  const file = path.join(dir, "vcs.sqlite");
  db = new Database(file);
  db.pragma("journal_mode = WAL");
  const client = betterSqliteClient(db);
  if (backend === "sql-native") {
    const { SQLHistoryFactory } = await import("@statewalker/vcs-store-sql");
    history = await new SQLHistoryFactory().createHistory({ db: client });
    await history.initialize();
  } else {
    const { createSqlObjectStores } = await import("@statewalker/vcs-store-sql");
    const { initializeSchema } = await import("@statewalker/vcs-store-sql");
    await initializeSchema(client);
    history = createSqlObjectStores({ db: client });
  }
  sizes = sqliteSizes(db, file);
} else if (backend === "mem-raw") {
  const { createMemoryObjectStores } = await import("@statewalker/vcs-store-mem");
  const { MemoryRawStorage } = await import("@statewalker/vcs-core");
  const storage = new MemoryRawStorage();
  history = createMemoryObjectStores({ storage });
  sizes = async () => {
    let n = 0;
    let bytes = 0;
    for await (const k of storage.keys()) {
      n++;
      bytes += await storage.size(k);
    }
    global.gc?.();
    return { objects: n, storedBytes: bytes, heapUsed: process.memoryUsage().heapUsed, rss: process.memoryUsage().rss };
  };
}

const store = {
  blob: (bytes) => history.blobs.store([bytes]),
  tree: (entries) => history.trees.store(entries.map((e) => ({ mode: e.mode === "40000" ? 0o40000 : 0o100644, name: e.name, id: e.id }))),
  commit: ({ tree, parents, ts, message }) => {
    const who = { name: "Engine", email: "engine@example.org", timestamp: ts, tzOffset: "+0000" };
    return history.commits.store({ tree, parents, author: who, committer: who, message });
  },
};

const commitIds = [];
const samples = [];
let lastT = performance.now();
let lastC = process.cpuUsage();
const t0 = performance.now();
const c0 = process.cpuUsage();
const sampleEvery = Math.max(1, Math.floor(+steps / +every / 10));
const r = await run(
  store,
  { depth: +depth, siblings: +siblings, chunkEntries: +chunk },
  {
    steps: +steps,
    every: +every,
    onCommit: async (i, id) => {
      commitIds.push(id);
      if (history.refs) await history.refs.set("refs/heads/main", id);
      if (i % sampleEvery === 0) {
        const now = performance.now();
        const c = process.cpuUsage(lastC);
        samples.push({ at: i, usPerCommit: Math.round(((now - lastT) * 1000) / sampleEvery), cpuUsPerCommit: Math.round((c.user + c.system) / sampleEvery), rssMB: Math.round(process.memoryUsage().rss / 1e6), heapMB: Math.round(process.memoryUsage().heapUsed / 1e6) });
        lastT = now;
        lastC = process.cpuUsage();
      }
    },
  },
);
const wallMs = performance.now() - t0;
if (db) out.rowChangesPerCommit = +(db.prepare("SELECT total_changes() c").get().c / (+steps / +every)).toFixed(1);
const cpu = process.cpuUsage(c0);
out.commits = r.commits;
out.head = r.head;
out.wallMs = Math.round(wallMs);
out.usPerCommit = Math.round((wallMs * 1000) / r.commits);
out.cpuUsPerCommit = Math.round((cpu.user + cpu.system) / r.commits);
out.samples = samples;
out.sizes = await sizes();

async function readOld() {
  const old = commitIds[Math.floor(commitIds.length / 10)];
  const parts = snapshotPathParts(+depth);
  const once = async () => {
    let id = (await history.commits.load(old)).tree;
    for (const name of parts) id = (await history.trees.getEntry(id, name)).id;
    let n = 0;
    const stream = await history.blobs.load(id);
    for await (const c of stream) n += c.length;
    return n;
  };
  const t1 = performance.now();
  const bytes = await once();
  const first = performance.now() - t1;
  const t2 = performance.now();
  for (let i = 0; i < 20; i++) await once();
  const avg = (performance.now() - t2) / 20;
  return { firstMs: +first.toFixed(2), avgMs: +avg.toFixed(2), bytes };
}
async function walk() {
  const t = performance.now();
  let n = 0;
  for await (const _ of history.commits.walkAncestry(r.head, { limit: 1000 })) n++;
  const idsMs = performance.now() - t;
  const t2 = performance.now();
  let m = 0;
  for await (const id of history.commits.walkAncestry(r.head, { limit: 1000 })) {
    await history.commits.load(id);
    m++;
  }
  return { commits: n, idsMs: +idsMs.toFixed(1), withLoadMs: +(performance.now() - t2).toFixed(1) };
}
out.readOld = await readOld();
out.log1000 = await walk();

if (doGc === "gc" && filesBackend) {
  const { gc } = await import("@statewalker/vcs-store-files");
  const tg = performance.now();
  const cg = process.cpuUsage();
  let res;
  try {
    res = await gc({
      history,
      files,
      gitDir: backend === "files-do-sqlite" ? "/repo/.git" : ".git",
      objects: filesBackend.objects,
      packs: filesBackend.packs,
      pruneExpireMs: 0,
      writeCommitGraph: process.env.CG === "1",
      aggressive: process.env.AGGR === "1",
    });
  } catch (e) {
    out.gcError = String(e?.stack ?? e).slice(0, 800);
  }
  const cgu = process.cpuUsage(cg);
  out.gc = { ms: Math.round(performance.now() - tg), cpuMs: Math.round((cgu.user + cgu.system) / 1000), result: res && JSON.parse(JSON.stringify(res, (k, v) => (typeof v === "bigint" ? Number(v) : v instanceof Set || v instanceof Map ? undefined : v))) };
  out.afterGc = { sizes: await sizes(), readOld: await readOld(), log1000: await walk() };
  if (backend === "files-node") {
    try {
      const idx = execFileSync("sh", ["-c", `ls ${dir}/.git/objects/pack/*.idx`]).toString().trim().split("\n");
      out.afterGc.verifyPack = idx.map((f) =>
        execFileSync("sh", ["-c", `git verify-pack -v ${f} | awk '/^[0-9a-f]{40}/ { n++; if (NF>=7) d++; if ($6>mx && NF>=7) mx=$6 } END { printf "%d objects, %d deltas, max chain %d", n, d, mx }'`]).toString(),
      );
      out.afterGc.fsck = execFileSync("sh", ["-c", `cd ${dir} && git fsck 2>&1 | tail -2; git count-objects -v | tr '\\n' ' '`]).toString();
    } catch (e) {
      out.afterGc.verifyError = String(e).slice(0, 300);
    }
  }
}
console.log(JSON.stringify(out));
process.exit(0);

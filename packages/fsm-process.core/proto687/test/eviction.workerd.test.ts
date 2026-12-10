// Re-arming on workerd: a real eviction is a Miniflare restart on persisted storage (dispose, then
// a new Miniflare on the same directory: a new workerd process, nothing in memory survives). Data
// is changed while the object is gone, straight in its SQLite file (an outside writer); the next
// event re-arms from data and the trigger fires.
import { readdirSync, statSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { Miniflare } from "miniflare";
import { afterEach, beforeAll, expect, it } from "vitest";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));
const bundle = async (entry: string) =>
  (
    await build({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: "esm",
      platform: "neutral",
      target: "es2022",
      external: ["cloudflare:*"],
      logLevel: "silent",
    })
  ).outputFiles[0].text;

let worker: string;
let isolate: string;
beforeAll(async () => {
  worker = await bundle(here("../workerd/worker.ts"));
  isolate = await bundle(here("../workerd/isolate.ts"));
});

let mf: Miniflare | undefined;
afterEach(async () => {
  await mf?.dispose();
  mf = undefined;
});

async function start(persist: string) {
  mf = new Miniflare({
    name: "p687",
    modules: [{ type: "ESModule", path: "worker.js", contents: worker }],
    compatibilityDate: "2025-09-01",
    durableObjects: { RUN: { className: "TriggerRun", useSQLite: true } },
    durableObjectsPersist: persist,
    workerLoaders: { LOADER: {} },
    bindings: { ISOLATE_CODE: isolate },
  });
  await mf.ready;
  return mf;
}
type State = {
  fresh: boolean;
  instance: string;
  isolate: string;
  armed: number;
  events: { id: string; event: string; facts?: unknown }[];
  rpc: { evaluate: number; reads: number };
  evaluations: number;
};
async function call(path: string, body: unknown = {}, run = "run"): Promise<State> {
  const r = await mf!.dispatchFetch(`http://p687${path}?run=${run}`, { method: "POST", body: JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${path}: ${r.status} ${text}`);
  return JSON.parse(text);
}
async function restart(persist: string) {
  await mf!.dispose();
  mf = undefined;
  return start(persist);
}
/** The object's SQLite file (the only one holding our table). */
function sqliteOf(persist: string): string {
  const files: string[] = [];
  const walk = (d: string) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n.endsWith(".sqlite")) files.push(p);
    }
  };
  walk(persist);
  const found = files.filter((f) => {
    const db = new DatabaseSync(f);
    try {
      return db.prepare("SELECT name FROM sqlite_master WHERE name = 'p687_kv'").all().length > 0;
    } finally {
      db.close();
    }
  });
  expect(found).toHaveLength(1);
  return found[0];
}

it("a file written while the object is gone: the next event re-arms and the subscription fires", async () => {
  const persist = await mkdtemp(join(tmpdir(), "p687-do-"));
  await start(persist);
  await call("/write", { changes: [{ key: "file:/inbox/old.txt", value: "x" }] });
  const armed = await call("/arm", { leaf: "1:Collect", triggers: ["Inbox", "Ready.D"] });
  expect(armed.events).toEqual([]);
  expect(armed.armed).toBe(2);

  await mf!.dispose();
  mf = undefined;
  // The object is gone (workerd stopped). Another writer changes its data.
  const db = new DatabaseSync(sqliteOf(persist));
  db.prepare("INSERT INTO p687_kv (key, value, version) VALUES (?, ?, 1)").run("file:/inbox/new.txt", "hi");
  db.close();

  await start(persist);
  const after = await call("/poke");
  expect(after.fresh).toBe(true);
  expect(after.instance).not.toBe(armed.instance);
  expect(after.isolate).not.toBe(armed.isolate);
  expect(after.events).toEqual([
    { id: "1:Collect#0", event: "fileArrived", facts: { name: "new.txt", path: "/inbox/new.txt" } },
  ]);
  expect(after.armed).toBe(0);
});

it("a timer past due while the object is gone fires after the restart (no stored timer)", async () => {
  const persist = await mkdtemp(join(tmpdir(), "p687-do-"));
  await start(persist);
  const armed = await call("/arm", { leaf: "1:Due", triggers: ["at:deadline"], extra: [{ key: "var:deadline", value: Date.now() + 800 }] });
  await mf!.dispose();
  mf = undefined;
  await new Promise((r) => setTimeout(r, 1000));
  await start(persist);
  // The persisted alarm (set from the evaluation's wake-up time) may wake the new object first;
  // either way the object is new and re-armed from data.
  const s = await call("/poke");
  expect(s.instance).not.toBe(armed.instance);
  expect(s.events.map((e) => e.event)).toEqual(["late"]);
});

it("a write through the object's API after a restart: the write is the event", async () => {
  const persist = await mkdtemp(join(tmpdir(), "p687-do-"));
  await start(persist);
  await call("/arm", { leaf: "1:Approve", triggers: ["Approve.D"] });
  await restart(persist);
  const s = await call("/write", { changes: [{ key: "form:approve", value: { submitted: true } }] });
  expect(s.fresh).toBe(true);
  expect(s.events.map((e) => e.event)).toEqual(["approved"]);
});

it("RPC per evaluation: declared = 1 call, no stub; tracked = 1 call + 1 per read", async () => {
  const persist = await mkdtemp(join(tmpdir(), "p687-do-"));
  await start(persist);
  const rows = [];
  for (const mode of ["T", "D"]) {
    const run = `rpc-${mode}`;
    await call("/write", { changes: [{ key: "child:1", value: { status: "completed" } }, { key: "child:2", value: { status: "completed" } }] }, run);
    const base = await call("/poke", {}, run);
    const a = await call("/arm", { leaf: "1:Wait", triggers: [`Children.${mode}`] }, run);
    const b = await call("/write", { changes: [{ key: "child:3", value: { status: "completed" } }] }, run);
    expect(b.events.map((e) => e.event)).toEqual(["childrenDone"]);
    rows.push({
      mode,
      evaluations: b.evaluations - base.evaluations,
      evaluateCalls: b.rpc.evaluate - base.rpc.evaluate,
      readCalls: b.rpc.reads - base.rpc.reads,
      armReadCalls: a.rpc.reads - base.rpc.reads,
    });
  }
  console.table(rows);
  expect(rows[1].readCalls).toBe(0);
  expect(rows[0].readCalls).toBeGreaterThan(rows[0].evaluations);
});

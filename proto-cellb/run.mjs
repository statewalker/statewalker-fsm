// Re-arming on CellB (Node): evictAll() inside one process, then a real restart (close, load the
// project again on the same data directory) with the file written straight into the cell's SQLite
// while the project is closed.
import { mkdtempSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { loadProject } from "@statewalker/cellb/node";

const dir = new URL("./project/", import.meta.url).pathname;
const data = mkdtempSync(join(tmpdir(), "p687-cellb-"));
const call = async (p, path, body = {}) => {
  const r = await p.fetch(new Request(`http://p687${path}?run=run`, { method: "POST", body: JSON.stringify(body) }));
  const t = await r.text();
  if (!r.ok) throw new Error(`${path} ${r.status} ${t}`);
  return JSON.parse(t);
};
const check = (cond, msg) => {
  if (!cond) throw new Error(`FAILED: ${msg}`);
  console.log(`ok - ${msg}`);
};

let p = await loadProject(dir, { data });
console.log("unsupported:", p.unsupported);
const armed = await call(p, "/arm", { leaf: "1:Collect", triggers: ["Inbox", "Ready.D"] });
check(armed.events.length === 0 && armed.armed === 2, "armed, no event");

// 1. evictAll: the instance goes, storage stays; an API write wakes a new instance.
p.runtime.evictAll();
const w = await call(p, "/write", { changes: [{ key: "file:/inbox/api.txt", value: "x" }] });
check(w.fresh && w.instance !== armed.instance, "evictAll gave a new instance");
check(w.events.map((e) => e.event).join() === "fileArrived", "API write after evictAll fires");

// 2. Real restart: close, write into the SQLite file while closed, load again, poke.
const a2 = await call(p, "/arm", { leaf: "2:Collect", triggers: ["Inbox"] });
await p.close();
const files = [];
const walk = (d) => { for (const n of readdirSync(d)) { const f = join(d, n); statSync(f).isDirectory() ? walk(f) : files.push(f); } };
walk(data);
const db = files.filter((f) => !/-(wal|shm|journal)$/.test(f)).find((f) => {
  try { const d = new DatabaseSync(f); const ok = d.prepare("SELECT name FROM sqlite_master WHERE name='p687_kv'").all().length > 0; d.close(); return ok; } catch { return false; }
});
check(!!db, `found the cell's SQLite: ${db?.slice(data.length)}`);
const d = new DatabaseSync(db);
d.prepare("INSERT INTO p687_kv (key, value, version) VALUES (?, ?, 1)").run("file:/inbox/outside.txt", "y");
d.close();
p = await loadProject(dir, { data });
const after = await call(p, "/poke");
check(after.fresh && after.instance !== a2.instance, "restart gave a new instance");
check(after.events.at(-1)?.facts?.name === "outside.txt", "write made while closed fires after restart");
await p.close();

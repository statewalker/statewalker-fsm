// The fake issue tracker's command line. Items live in items/<n>.json; every write is logged to log.jsonl.
// Server-side switches (locked items) live in ../.server/, outside the tracker folder.
import { readFileSync, writeFileSync, appendFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const server = join(here, "..", ".server");
const [cmd, n, ...rest] = process.argv.slice(2);
const file = (k) => join(here, "items", `${k}.json`);
const load = (k) => {
  if (!existsSync(file(k))) { console.error(`no item #${k}`); process.exit(2); }
  return JSON.parse(readFileSync(file(k), "utf8"));
};
const save = (it) => writeFileSync(file(it.number), JSON.stringify(it, null, 2) + "\n");
const log = (op) => appendFileSync(join(here, "log.jsonl"), JSON.stringify({ ...op, at: new Date().toISOString() }) + "\n");
const refuseLocked = (k) => {
  if (existsSync(join(server, "locked", String(k)))) { console.error(`refused: #${k} is locked`); log({ op: "refused", item: Number(k) }); process.exit(3); }
};
const today = new Date().toISOString().slice(0, 10);
if (cmd === "list") {
  const items = readdirSync(join(here, "items")).map((f) => JSON.parse(readFileSync(join(here, "items", f), "utf8")));
  items.sort((a, b) => a.number - b.number);
  for (const i of items) console.log(JSON.stringify({ number: i.number, kind: i.kind, title: i.title, author: i.author, created: i.created, updated: i.updated, state: i.state, labels: i.labels, comments: i.comments.length }));
} else if (cmd === "show") {
  console.log(JSON.stringify(load(n), null, 2));
} else if (cmd === "comment") {
  const it = load(n); refuseLocked(n);
  const body = readFileSync(rest[0], "utf8");
  it.comments.push({ author: "maint", date: today, body }); it.updated = today; save(it);
  log({ op: "comment", item: it.number, body });
} else if (cmd === "labels") {
  const it = load(n); refuseLocked(n);
  it.labels = rest; it.updated = today; save(it);
  log({ op: "labels", item: it.number, labels: rest });
} else if (cmd === "close") {
  const it = load(n); refuseLocked(n);
  it.state = "closed"; it.updated = today; save(it);
  log({ op: "close", item: it.number });
} else {
  console.error("usage: tracker.sh list | show N | comment N FILE | labels N LABEL... | close N"); process.exit(1);
}

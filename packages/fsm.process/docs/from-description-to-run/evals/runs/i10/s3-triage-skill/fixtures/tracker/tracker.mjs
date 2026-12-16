#!/usr/bin/env node
// A local issue tracker (fake). Data in data.json next to this file; every change is appended to log.jsonl.
//   node tracker.mjs config                     the tracker config (PRs in scope, who is external)
//   node tracker.mjs list [--label <l>] [--unlabeled]   open items, one JSON line each
//   node tracker.mjs show <n>                   one item: body, comments, labels, author, dates (a PR: its diff and branch)
//   node tracker.mjs label <n> [--add a,b] [--remove c,d]
//   node tracker.mjs comment <n> --file <path>
//   node tracker.mjs close <n>
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(here, "data.json");
const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
const [cmd, ...args] = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const find = (n) => { const it = data.items.find((i) => i.number === Number(String(n).replace("#", ""))); if (!it) { console.error(`no item #${n}`); process.exit(1); } return it; };
const save = (entry) => { fs.writeFileSync(dataFile, JSON.stringify(data, null, 2)); fs.appendFileSync(path.join(here, "log.jsonl"), JSON.stringify({ ...entry, at: new Date().toISOString() }) + "\n"); };
const summary = (i) => ({ number: i.number, type: i.type, title: i.title, author: i.author, created: i.created, updated: i.updated, labels: i.labels, state: i.state });
switch (cmd) {
  case "config": console.log(JSON.stringify(data.config, null, 2)); break;
  case "list": {
    const label = opt("--label");
    for (const i of data.items.filter((i) => i.state === "open")) {
      if (label && !i.labels.includes(label)) continue;
      if (args.includes("--unlabeled") && i.labels.length) continue;
      console.log(JSON.stringify(summary(i)));
    }
    break; }
  case "show": console.log(JSON.stringify(find(args[0]), null, 2)); break;
  case "label": {
    const it = find(args[0]);
    const add = (opt("--add") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const remove = (opt("--remove") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    it.labels = [...it.labels.filter((l) => !remove.includes(l)), ...add.filter((l) => !it.labels.includes(l))];
    save({ op: "label", issue: it.number, add, remove, labels: it.labels });
    console.log(JSON.stringify(it.labels)); break; }
  case "comment": {
    const it = find(args[0]);
    const file = opt("--file");
    if (!file) { console.error("comment needs --file <path>"); process.exit(1); }
    const body = fs.readFileSync(file, "utf8");
    it.comments.push({ author: "maint", created: new Date().toISOString().slice(0, 10), body });
    save({ op: "comment", issue: it.number, body });
    console.log(`commented on #${it.number}`); break; }
  case "close": { const it = find(args[0]); it.state = "closed"; save({ op: "close", issue: it.number }); console.log(`closed #${it.number}`); break; }
  default: console.error("usage: tracker.mjs config|list|show|label|comment|close"); process.exit(2);
}

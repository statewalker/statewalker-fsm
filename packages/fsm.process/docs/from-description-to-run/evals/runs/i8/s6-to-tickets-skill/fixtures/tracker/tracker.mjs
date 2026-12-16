#!/usr/bin/env node
// A small issue tracker kept in issues/<n>.json, with native blocked-by links, labels and sub-issues.
// Every change is appended to log.jsonl.
import fs from "node:fs";
import path from "node:path";
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), "issues");
const log = path.join(path.dirname(dir), "log.jsonl");
const [cmd, ...rest] = process.argv.slice(2);
const opts = {}; const args = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith("--")) { const k = rest[i].slice(2); (opts[k] ??= []).push(rest[++i]); } else args.push(rest[i]);
}
const file = (n) => path.join(dir, `${Number(String(n).replace(/^#/, ""))}.json`);
const load = (n) => { if (!fs.existsSync(file(n))) { console.error(`no issue #${n}`); process.exit(1); } return JSON.parse(fs.readFileSync(file(n), "utf8")); };
const save = (i) => fs.writeFileSync(file(i.number), JSON.stringify(i, null, 2) + "\n");
const record = (op) => fs.appendFileSync(log, JSON.stringify(op) + "\n");
const all = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).sort((a, b) => a.number - b.number);
const nums = (v) => (v ?? []).flatMap((s) => String(s).split(",")).map((s) => Number(s.trim().replace(/^#/, ""))).filter(Boolean);
const body = () => (opts["body-file"] ? fs.readFileSync(opts["body-file"][0], "utf8") : (opts.body?.[0] ?? ""));
switch (cmd) {
  case "list": for (const i of all()) console.log(`#${i.number}\t${i.state}\t${i.title}\t[${i.labels.join(",")}]${i.parent ? `\tparent #${i.parent}` : ""}${i.blockedBy.length ? `\tblocked by ${i.blockedBy.map((b) => "#" + b).join(",")}` : ""}`); break;
  case "view": {
    const i = load(args[0]);
    console.log(`#${i.number} ${i.title}\nstate: ${i.state}\nlabels: ${i.labels.join(", ") || "-"}\nparent: ${i.parent ? "#" + i.parent : "-"}\nblocked by: ${i.blockedBy.map((b) => "#" + b).join(", ") || "-"}\nsub-issues: ${all().filter((s) => s.parent === i.number).map((s) => "#" + s.number).join(", ") || "-"}\n\n${i.body}\n`);
    for (const c of i.comments) console.log(`--- comment by ${c.author}\n${c.body}\n`);
    break; }
  case "create": {
    const number = Math.max(0, ...all().map((i) => i.number)) + 1;
    const blockedBy = nums(opts["blocked-by"]); blockedBy.forEach(load);
    const parent = opts.parent ? nums(opts.parent)[0] : null; if (parent) load(parent);
    const i = { number, title: opts.title?.[0] ?? "", state: "open", labels: opts.label ?? [], parent, blockedBy, body: body(), comments: [] };
    if (!i.title) { console.error("--title is required"); process.exit(1); }
    save(i); record({ op: "create", number, parent, blockedBy, labels: i.labels }); console.log(`#${number}`); break; }
  case "block": { const i = load(args[0]); for (const b of nums(opts.by)) { load(b); if (!i.blockedBy.includes(b)) i.blockedBy.push(b); } save(i); record({ op: "block", number: i.number, by: i.blockedBy }); console.log(`#${i.number} blocked by ${i.blockedBy.map((b) => "#" + b).join(", ")}`); break; }
  case "label": { const i = load(args[0]); for (const l of args.slice(1)) if (!i.labels.includes(l)) i.labels.push(l); save(i); record({ op: "label", number: i.number, labels: args.slice(1) }); console.log(`#${i.number} labels: ${i.labels.join(", ")}`); break; }
  case "set-parent": { const i = load(args[0]); const p = nums(opts.parent)[0]; load(p); i.parent = p; save(i); record({ op: "set-parent", number: i.number, parent: p }); console.log(`#${i.number} is a sub-issue of #${p}`); break; }
  case "comment": { const i = load(args[0]); i.comments.push({ author: "agent", body: body() }); save(i); record({ op: "comment", number: i.number }); console.log(`commented on #${i.number}`); break; }
  case "edit": { const i = load(args[0]); if (opts.title) i.title = opts.title[0]; if (opts["body-file"] || opts.body) i.body = body(); save(i); record({ op: "edit", number: i.number }); console.log(`edited #${i.number}`); break; }
  case "close": { const i = load(args[0]); i.state = "closed"; save(i); record({ op: "close", number: i.number }); console.log(`closed #${i.number}`); break; }
  default: console.log(`usage: node tracker.mjs <command>\n  list\n  view <n>\n  create --title T (--body-file F | --body B) [--label L]... [--parent N] [--blocked-by N,M]\n  block <n> --by N,M          native blocked-by link\n  label <n> <label>...\n  set-parent <n> --parent N   make <n> a sub-issue of N\n  comment <n> (--body-file F | --body B)\n  edit <n> [--title T] [--body-file F]\n  close <n>`);
}

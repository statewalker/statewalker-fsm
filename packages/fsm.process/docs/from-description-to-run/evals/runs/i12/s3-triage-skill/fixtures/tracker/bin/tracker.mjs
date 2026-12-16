#!/usr/bin/env node
// A fake issue tracker's command line. Items live in ../items/<n>.json; every write is appended to ../log.jsonl.
//   tracker.mjs config                         the tracker config (who is external, are PRs in scope)
//   tracker.mjs list [--label <l>] [--state open|closed|all]   one JSON line per item (no comments)
//   tracker.mjs show <n>                       the full item (body, comments, labels, author, dates; a PR's branch)
//   tracker.mjs diff <n>                       a PR's diff against main (from the repository given by --repo <path>)
//   tracker.mjs label <n> [--add <l>]… [--remove <l>]…
//   tracker.mjs comment <n> <file>             posts the file's text as a comment by "triage-bot"
//   tracker.mjs close <n>
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const [cmd, ...args] = process.argv.slice(2);
const num = (s) => { const m = /^#?(\d+)$/.exec(String(s ?? "")); if (!m) fail(`not an item number: ${s}`); return Number(m[1]); };
const file = (n) => join(root, "items", `${n}.json`);
const load = (n) => { if (!existsSync(file(n))) fail(`#${n} not found`); return JSON.parse(readFileSync(file(n), "utf8")); };
const save = (it) => writeFileSync(file(it.number), JSON.stringify(it, null, 2) + "\n");
const log = (e) => appendFileSync(join(root, "log.jsonl"), JSON.stringify({ ...e, at: new Date().toISOString() }) + "\n");
function fail(m) { console.error(`tracker: ${m}`); process.exit(1); }
const opts = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));
switch (cmd) {
  case "config": console.log(readFileSync(join(root, "config.json"), "utf8")); break;
  case "list": {
    const state = opts("--state")[0] ?? "open"; const label = opts("--label")[0];
    for (const f of readdirSync(join(root, "items")).sort((a, b) => parseInt(a) - parseInt(b))) {
      const it = JSON.parse(readFileSync(join(root, "items", f), "utf8"));
      if (state !== "all" && it.state !== state) continue;
      if (label && !it.labels.includes(label)) continue;
      const last = it.comments.at(-1);
      console.log(JSON.stringify({ number: it.number, kind: it.kind, title: it.title, author: it.author, created: it.created, state: it.state, labels: it.labels, comments: it.comments.length, lastCommentBy: last?.author ?? null, lastCommentAt: last?.date ?? null }));
    }
    break; }
  case "show": console.log(JSON.stringify(load(num(args[0])), null, 2)); break;
  case "diff": {
    const it = load(num(args[0])); if (it.kind !== "pr") fail(`#${it.number} is not a PR`);
    const repo = opts("--repo")[0]; if (!repo) fail("diff needs --repo <path>");
    console.log(execFileSync("git", ["-C", repo, "diff", `main...${it.branch}`], { encoding: "utf8" })); break; }
  case "label": {
    const it = load(num(args[0])); const add = opts("--add"), remove = opts("--remove");
    it.labels = [...it.labels.filter((l) => !remove.includes(l)), ...add.filter((l) => !it.labels.includes(l))];
    save(it); log({ op: "label", item: it.number, add, remove, labels: it.labels }); console.log(JSON.stringify(it.labels)); break; }
  case "comment": {
    const it = load(num(args[0])); if (!args[1] || !existsSync(args[1])) fail("comment needs a file");
    const body = readFileSync(args[1], "utf8"); it.comments.push({ author: "triage-bot", date: new Date().toISOString().slice(0, 10), body });
    save(it); log({ op: "comment", item: it.number, body }); console.log(`commented on #${it.number}`); break; }
  case "close": {
    const it = load(num(args[0])); it.state = "closed"; save(it); log({ op: "close", item: it.number }); console.log(`closed #${it.number}`); break; }
  default: fail("commands: config, list, show, diff, label, comment, close");
}

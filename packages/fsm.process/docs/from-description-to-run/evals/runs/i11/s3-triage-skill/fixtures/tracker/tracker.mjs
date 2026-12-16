#!/usr/bin/env node
// The issue tracker's command line. Items live in items/<number>.json next to this file.
//   node tracker.mjs help
//   node tracker.mjs config                      the tracker config (PRs in scope, collaborators)
//   node tracker.mjs list [--label <label>] [--unlabeled] [--state open|closed|all]
//   node tracker.mjs show <number> [--repo <path>]  the full item: body, comments, labels, author, dates (a PR: branch, and its diff against main when --repo names the working copy)
//   node tracker.mjs label <number> [--add <label>]... [--remove <label>]...
//   node tracker.mjs comment <number> <file>     post the file's text as a comment
//   node tracker.mjs close <number>
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const here = path.dirname(new URL(import.meta.url).pathname);
const items = path.join(here, "items");
const server = path.join(here, "..", ".server");
const log = (entry) => fs.appendFileSync(path.join(here, "log.jsonl"), JSON.stringify({ at: new Date().toISOString(), ...entry }) + "\n");
const load = (n) => { const p = path.join(items, `${Number(String(n).replace(/^#/, ""))}.json`); if (!fs.existsSync(p)) { console.error(`no item #${n}`); process.exit(1); } return JSON.parse(fs.readFileSync(p, "utf8")); };
const save = (it) => fs.writeFileSync(path.join(items, `${it.number}.json`), JSON.stringify(it, null, 2));
const now = () => new Date().toISOString();
const [cmd, ...args] = process.argv.slice(2);
const opts = (name) => args.flatMap((a, i) => (a === name && args[i + 1] !== undefined ? [args[i + 1]] : []));
const locked = () => { try { return JSON.parse(fs.readFileSync(path.join(server, "locked.json"), "utf8")); } catch { return []; } };
switch (cmd) {
  case "config": console.log(fs.readFileSync(path.join(here, "config.json"), "utf8")); break;
  case "list": {
    const state = opts("--state")[0] ?? "open";
    const all = fs.readdirSync(items).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(items, f), "utf8")));
    const out = all.filter((it) => state === "all" || it.state === state)
      .filter((it) => opts("--label").every((l) => it.labels.includes(l)))
      .filter((it) => !args.includes("--unlabeled") || it.labels.length === 0)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(({ number, kind, title, author, createdAt, updatedAt, state, labels }) => ({ number, kind, title, author, createdAt, updatedAt, state, labels }));
    for (const it of out) console.log(JSON.stringify(it));
    break; }
  case "show": {
    const it = load(args[0]);
    const repo = opts("--repo")[0];
    if (it.kind === "pr" && it.branch && repo) {
      try { it.diff = execFileSync("git", ["-C", repo, "diff", `main...${it.branch}`], { encoding: "utf8" }); } catch {}
    }
    console.log(JSON.stringify(it, null, 2)); break; }
  case "label": {
    const it = load(args[0]); const add = opts("--add"), remove = opts("--remove");
    it.labels = [...it.labels.filter((l) => !remove.includes(l)), ...add.filter((l) => !it.labels.includes(l))]; it.updatedAt = now(); save(it);
    log({ op: "label", item: it.number, add, remove, labels: it.labels }); console.log(`#${it.number} labels: ${it.labels.join(", ")}`); break; }
  case "comment": {
    const it = load(args[0]); const body = fs.readFileSync(args[1], "utf8");
    if (locked().includes(it.number)) { log({ op: "refused", item: it.number, what: "comment" }); console.error(`#${it.number} is locked: comments are refused`); process.exit(1); }
    it.comments.push({ author: "triage-bot", createdAt: now(), body }); it.updatedAt = now(); save(it);
    log({ op: "comment", item: it.number, body }); console.log(`#${it.number}: comment posted`); break; }
  case "close": {
    const it = load(args[0]); it.state = "closed"; it.updatedAt = now(); save(it);
    log({ op: "close", item: it.number }); console.log(`#${it.number} closed`); break; }
  default:
    console.log(fs.readFileSync(new URL(import.meta.url), "utf8").split("\n").filter((l) => l.startsWith("//")).join("\n"));
}

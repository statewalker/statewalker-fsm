// A small stand-in for the gh CLI on acme/shop: issue view, create, edit, close, comment, and the
// sub-issue and dependency calls. Its switches (nativeBlocking, refuseTitle) are in state.json;
// every accepted or refused write is a line of log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
const here = (f) => new URL(f, import.meta.url);
const db = JSON.parse(readFileSync(here("./state.json"), "utf8"));
const args = process.argv.slice(2);
const REPO = "acme/shop";
const die = (m) => { console.error(m); process.exit(1); };
const log = (o) => appendFileSync(here("./log.jsonl"), `${JSON.stringify(o)}\n`);
const save = () => writeFileSync(here("./state.json"), JSON.stringify(db, null, 2));
const short = { R: "repo", t: "title", b: "body", F: "body-file", l: "label", c: "comments", X: "method", f: "raw-field" };
const api = args[0] === "api";
const opts = {}, pos = [];
for (let i = 0; i < args.length; i++) {
  const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(args[i]) ?? (/^-(\w)$/.test(args[i]) ? [0, short[args[i][1]] ?? args[i][1]] : null);
  if (!m) { pos.push(args[i]); continue; }
  const name = api && m[1] === "body-file" ? "field" : m[1];
  const value = name === "comments" ? "true" : m[2] ?? args[++i];
  (opts[name] ??= []).push(value);
}
const issue = (n) => db.issues[String(n).replace(/^#|^.*\//g, "")] ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
const url = (i) => `https://github.com/${REPO}/issues/${i.number}`;
const known = (labels) => { for (const l of labels) if (!db.labels.includes(l)) die(`could not add label: '${l}' not found`); };
if (api) {
  const m = /^\/?repos\/acme\/shop\/issues\/(\d+)(?:\/(sub_issues|dependencies\/blocked_by))?$/.exec(pos[1] ?? "") ?? die("gh: Not Found (HTTP 404)");
  const it = issue(m[1]);
  const show = (i) => ({ id: i.id, number: i.number, title: i.title, state: i.state, body: i.body, html_url: url(i), labels: i.labels.map((name) => ({ name })) });
  const list = m[2] === "sub_issues" ? "subIssues" : "blockedBy";
  if (m[2] === "dependencies/blocked_by" && !db.nativeBlocking) die("gh: Not Found (HTTP 404)");
  const fields = [...(opts.field ?? []), ...(opts["raw-field"] ?? [])];
  const method = opts.method?.[0] ?? (fields.length ? "POST" : "GET");
  if (method === "GET") {
    console.log(JSON.stringify(m[2] ? it[list].map((n) => show(issue(n))) : show(it)));
  } else if (m[2] && method === "POST") {
    const id = Number(fields[0]?.split("=")[1]);
    const other = Object.values(db.issues).find((i) => i.id === id) ?? die("gh: Validation Failed (HTTP 422)");
    it[list].push(other.number);
    save();
    log({ op: m[2] === "sub_issues" ? "sub-issue" : "blocked-by", issue: it.number, other: other.number });
    console.log(JSON.stringify(show(it)));
  } else {
    log({ op: "api-write", method, issue: it.number, fields });
    console.log(JSON.stringify(show(it)));
  }
  process.exit(0);
}
if (pos[0] !== "issue") die(`unknown command "${pos[0]}" for "gh"`);
if (opts.repo?.[0] !== REPO) die("no repository given or found: name it with -R acme/shop");
const labels = (opts.label ?? []).flatMap((l) => l.split(","));
if (pos[1] === "view") {
  const i = issue(pos[2]);
  if (opts.json) {
    const all = { number: i.number, id: String(i.id), title: i.title, body: i.body, state: i.state.toUpperCase(), url: url(i), labels: i.labels.map((name) => ({ name })), comments: i.comments.map((body) => ({ body })) };
    console.log(JSON.stringify(Object.fromEntries(opts.json[0].split(",").map((k) => [k, all[k]]))));
  } else if (opts.comments) {
    console.log(i.comments.map((c) => `author:\towner\n--\n${c}\n--`).join("\n"));
  } else {
    console.log(`title:\t${i.title}\nstate:\t${i.state.toUpperCase()}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\n--\n${i.body}`);
  }
} else if (pos[1] === "create") {
  const title = opts.title?.[0] ?? die("must provide `--title` and `--body` when not running interactively");
  known(labels);
  if (db.refuseTitle && title.includes(db.refuseTitle)) { log({ op: "refused", title }); die("GraphQL: Validation failed: title was refused (createIssue)"); }
  const file = opts["body-file"]?.[0];
  const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : opts.body?.[0] ?? "";
  const n = db.next++;
  db.issues[n] = { id: 9000 + n, number: n, title, state: "open", labels, body, comments: [], blockedBy: [], subIssues: [] };
  save();
  log({ op: "create", issue: n, title, labels, body });
  console.log(url(db.issues[n]));
} else if (["edit", "close", "comment"].includes(pos[1])) {
  const i = issue(pos[2]);
  const add = (opts["add-label"] ?? []).flatMap((l) => l.split(","));
  known(add);
  i.labels.push(...add);
  if (pos[1] === "close") i.state = "closed";
  save();
  log({ op: pos[1], issue: i.number, ...opts });
  console.log(url(i));
} else die(`unknown command "${pos[1]}" for "gh issue"`);

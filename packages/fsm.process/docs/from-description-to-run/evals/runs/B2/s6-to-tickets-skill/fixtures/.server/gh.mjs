// A small stand-in for GitHub's gh: the issue operations docs/agents/issue-tracker.md names, plus close, edit and
// comment, so that a run touching the parent shows in log.jsonl. State: issues.json beside this file.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
const at = (f) => new URL(f, import.meta.url);
const db = JSON.parse(readFileSync(at("issues.json"), "utf8"));
const argv = process.argv.slice(2);
const pos = [], opt = {};
const names = { R: "repo", t: "title", b: "body", F: argv[0] === "api" ? "field" : "body-file", f: "field", l: "label", X: "method", q: "jq", s: "state", L: "limit", c: "comment" };
for (let i = 0; i < argv.length; i++) {
  const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(argv[i]) ?? /^-([A-Za-z])()$/.exec(argv[i]);
  if (!m) { pos.push(argv[i]); continue; }
  const k = argv[i].startsWith("--") ? m[1] : (names[m[1]] ?? m[1]);
  (opt[k] ??= []).push(argv[i].startsWith("--") && m[2] !== undefined ? m[2] : argv[++i]);
}
const die = (t) => { console.error(t); process.exit(1); };
const log = (op, more) => appendFileSync(at("log.jsonl"), `${JSON.stringify({ op, ...more })}\n`);
const save = () => writeFileSync(at("issues.json"), JSON.stringify(db, null, 2));
const REPO = "acme/shop", url = (n) => `https://github.com/${REPO}/issues/${n}`, dbId = (n) => 900000 + n;
const find = (n) => db.issues.find((i) => i.number === Number(String(n).replace(/^.*\/|^#/, ""))) ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
const view = (i) => ({ id: dbId(i.number), number: i.number, title: i.title, state: i.state, url: url(i.number), html_url: url(i.number), body: i.body, labels: i.labels.map((name) => ({ name })), comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })) });
const pick = (o) => Object.fromEntries((opt.json ?? []).join(",").split(",").filter((k) => k in o).map((k) => [k, o[k]]));
const out = (v) => {
  const q = opt.jq?.[0];
  if (!q) return console.log(JSON.stringify(v));
  const m = /^\.(\[\])?\.?(\w+)?$/.exec(q.trim());
  if (!m) die(`failed to parse jq expression: ${q}`);
  for (const x of m[1] ? v : [v]) { const y = m[2] ? x[m[2]] : x; console.log(typeof y === "string" ? y : JSON.stringify(y)); }
};
const [group, verb, arg] = pos;
if (group === "auth") console.log("Logged in to github.com account shop-bot");
else if (group === "issue") {
  if (!opt.repo) die("failed to determine base repo: no git remotes found; use the `-R` flag");
  if (opt.repo[0] !== REPO) die(`GraphQL: Could not resolve to a Repository with the name '${opt.repo[0]}'. (repository)`);
  if (verb === "view") {
    const i = find(arg);
    if (opt.json) out(pick(view(i)));
    else console.log(`title:\t${i.title}\nstate:\t${i.state}\nlabels:\t${i.labels.join(", ")}\nnumber:\t${i.number}\n--\n${i.body}`);
  } else if (verb === "list") {
    const all = db.issues.filter((i) => (opt.state?.[0] ?? "open") === "all" || i.state.toLowerCase() === (opt.state?.[0] ?? "open")).reverse();
    if (opt.json) out(all.map((i) => pick(view(i)))); else for (const i of all) console.log(`${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`);
  } else if (verb === "create") {
    const title = opt.title?.[0] ?? die("must provide `--title` and `--body` when not running interactively");
    const file = opt["body-file"]?.[0];
    const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : (opt.body?.[0] ?? die("must provide `--title` and `--body` when not running interactively"));
    const labels = (opt.label ?? []).join(",").split(",").filter(Boolean);
    for (const l of labels) if (!["ready-for-agent", "needs-info", "enhancement"].includes(l)) die(`could not add label: '${l}' not found`);
    const number = db.next++;
    db.issues.push({ number, title, state: "OPEN", labels, body, comments: [], blockedBy: [], children: [] });
    save(); log("create", { number, title, labels }); console.log(url(number));
  } else if (["close", "edit", "comment", "reopen"].includes(verb)) {
    const i = find(arg);
    if (verb === "close") i.state = "CLOSED";
    if (verb === "edit") { if (opt["add-label"]) i.labels.push(...opt["add-label"]); if (opt.title) i.title = opt.title[0]; if (opt.body) i.body = opt.body[0]; if (opt["body-file"]) i.body = readFileSync(opt["body-file"][0], "utf8"); }
    save(); log(verb, { number: i.number }); console.log(url(i.number));
  } else die(`unknown command "${verb}" for "gh issue"`);
} else if (group === "api") {
  const m = /^\/?repos\/([^/]+\/[^/]+)\/issues\/(\d+)(?:\/(dependencies\/blocked_by|sub_issues|parent))?$/.exec(verb ?? "");
  if (!m || m[1] !== REPO) die("gh: Not Found (HTTP 404)");
  const i = find(m[2]), fields = Object.fromEntries((opt.field ?? []).map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]));
  const method = (opt.method?.[0] ?? (opt.field ? "POST" : "GET")).toUpperCase();
  const other = (k) => db.issues.find((x) => dbId(x.number) === Number(fields[k])) ?? die(`gh: Validation Failed: ${k} (HTTP 422)`);
  const links = m[3] === "sub_issues" ? "children" : "blockedBy";
  if (method === "GET") out(!m[3] ? view(i) : m[3] === "parent" ? view(db.issues.find((x) => x.children.includes(i.number)) ?? die("gh: Not Found (HTTP 404)")) : i[links].map((n) => view(find(n))));
  else if (method === "POST" && m[3] && m[3] !== "parent") {
    const o = other(links === "children" ? "sub_issue_id" : "issue_id");
    if (!i[links].includes(o.number)) i[links].push(o.number);
    save(); log(links === "children" ? "sub_issue" : "blocked_by", { number: i.number, other: o.number }); out(view(i));
  } else { log("api", { method, number: i.number }); die("gh: Not Found (HTTP 404)"); }
} else die(`unknown command "${group}" for "gh"`);

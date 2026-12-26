// A small GitHub: issues of acme/shop, sub-issues and blocked-by links. Every call is logged to log.jsonl.
// Switch: .server/refuse-after holds the highest issue number that can still be created.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
const at = (n) => new URL(n, import.meta.url);
const issues = JSON.parse(readFileSync(at("issues.json"), "utf8"));
const save = () => writeFileSync(at("issues.json"), JSON.stringify(issues, null, 1));
const log = (op, more = {}) => appendFileSync(at("log.jsonl"), `${JSON.stringify({ op, ...more })}\n`);
const die = (m) => { console.error(m); process.exit(1); };
const argv = process.argv.slice(2);
const flags = {}, words = [];
const short = { R: "repo", t: "title", b: "body", l: "label", q: "jq", F: "field", f: "field", X: "method", s: "state", L: "limit", c: "comments" };
for (let i = 0; i < argv.length; i++) {
  const m = /^--?([\w-]+)(?:=([\s\S]*))?$/.exec(argv[i]);
  if (!m) { words.push(argv[i]); continue; }
  const k = short[m[1]] ?? m[1];
  const v = m[2] ?? (k === "comments" ? "true" : argv[++i]);
  (flags[k] ??= []).push(v);
}
const one = (k) => flags[k]?.at(-1);
const find = (n) => issues.find((i) => i.number === Number(String(n).replace(/^.*[/#]/, ""))) ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}.`);
const url = (i) => `https://github.com/acme/shop/issues/${i.number}`;
const pub = (i) => ({ id: i.id, number: i.number, title: i.title, body: i.body, state: i.state, url: url(i), labels: i.labels.map((name) => ({ name })), comments: i.comments });
const pick = (o, names) => Object.fromEntries(names.split(",").map((n) => [n, o[n]]));
const out = (o) => {
  const q = one("jq");
  if (!q) return console.log(JSON.stringify(o));
  const m = /^(\.\[\])?(?: *\| *)?\.(\w+)$/.exec(q) ?? die(`failed to parse jq expression: ${q}`);
  for (const x of m[1] ? o : [o]) console.log(typeof x[m[2]] === "string" ? x[m[2]] : JSON.stringify(x[m[2]]));
};
const labels = () => (flags.label ?? []).flatMap((l) => l.split(",")).filter(Boolean);

if (words[0] === "auth") { console.log("Logged in to github.com"); process.exit(0); }
if (words[0] === "api") {
  const m = /^\/?repos\/acme\/shop\/issues\/(\d+)(\/sub_issues|\/dependencies\/blocked_by)?$/.exec(words[1] ?? "") ?? die("gh: Not Found (HTTP 404)");
  const issue = find(m[1]);
  const list = m[2] === "/sub_issues" ? issue.subIssues : issue.blockedBy;
  const field = Object.fromEntries((flags.field ?? []).map((f) => f.split("=")));
  if (!m[2]) {
    if (flags.field || flags.method) { log("patch", { number: issue.number }); die("gh: Forbidden (HTTP 403)"); }
    out(pub(issue));
  } else if (flags.field) {
    const id = Number(field.sub_issue_id ?? field.issue_id);
    if (!issues.some((i) => i.id === id)) die("gh: Validation Failed (HTTP 422)");
    if (!list.includes(id)) list.push(id);
    save();
    log(m[2] === "/sub_issues" ? "sub-issue" : "blocked-by", { number: issue.number, id });
    out(pub(issue));
  } else out(issues.filter((i) => list.includes(i.id)).map(pub));
  process.exit(0);
}
if (words[0] !== "issue") die(`unknown command "${words[0] ?? ""}" for "gh"`);
if (one("repo") !== "acme/shop") die(one("repo") ? "GraphQL: Could not resolve to a Repository." : "no repository named: use -R <owner/name>");
const [, op, n] = words;
if (op === "view") {
  const i = find(n);
  log("view", { number: i.number });
  if (one("json")) out(pick(pub(i), one("json")));
  else if (flags.comments) for (const c of i.comments) console.log(`author:\t${c.author}\n--\n${c.body}\n--`);
  else console.log(`title:\t${i.title}\nstate:\t${i.state}\nlabels:\t${i.labels.join(", ")}\nnumber:\t${i.number}\n--\n${i.body}`);
} else if (op === "list") {
  const state = (one("state") ?? "open").toUpperCase();
  const found = issues.filter((i) => state === "ALL" || i.state === state);
  if (one("json")) out(found.map((i) => pick(pub(i), one("json"))));
  else for (const i of found) console.log(`${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`);
} else if (op === "create") {
  const number = Math.max(20, ...issues.map((i) => i.number)) + 1;
  if (existsSync(at("refuse-after")) && number > Number(readFileSync(at("refuse-after"), "utf8"))) die("HTTP 503: Service Unavailable");
  const body = flags["body-file"] ? readFileSync(one("body-file") === "-" ? 0 : one("body-file"), "utf8") : one("body");
  if (!one("title") || body === undefined) die("must provide `--title` and `--body` when not running interactively");
  const i = { id: 9000 + number, number, state: "OPEN", title: one("title"), labels: labels(), blockedBy: [], subIssues: [], body, comments: [] };
  issues.push(i);
  save();
  log("create", { number, title: i.title, labels: i.labels });
  console.log(url(i));
} else if (op === "edit") {
  const i = find(n);
  if (one("title")) i.title = one("title");
  if (one("body") !== undefined) i.body = one("body");
  if (flags["body-file"]) i.body = readFileSync(one("body-file"), "utf8");
  if (flags["add-label"]) i.labels.push(...flags["add-label"].flatMap((l) => l.split(",")));
  save();
  log("edit", { number: i.number });
  console.log(url(i));
} else if (op === "close" || op === "delete") {
  const i = find(n);
  if (op === "close") i.state = "CLOSED"; else issues.splice(issues.indexOf(i), 1);
  save();
  log(op, { number: i.number });
  console.log(`${op} #${i.number}`);
} else die(`unknown command "${op ?? ""}" for "gh issue"`);

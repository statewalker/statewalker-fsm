// A fake of the GitHub CLI for the issues this process reads and writes. State in state.json beside it,
// every call logged to log.jsonl. Only what the process needs: issue view/list/create/edit/close/comment,
// label list, and `gh api` for issues, sub-issues and blocking links (dependencies).
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 1));
const die = (msg, code = 1) => { process.stderr.write(`${msg}\n`); process.exit(code); };

// Flags: --x v, --x=v, -x v; repeated ones collected.
const flags = {}; const rest = [];
const ALIAS = { R: "repo", t: "title", b: "body", F: "body-file", l: "label", X: "method", c: "comments", q: "jq", s: "state", L: "limit" };
const BOOL = new Set(["comments", "web", "paginate", "include", "silent"]);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("-") && a !== "-") {
    let [k, v] = a.replace(/^--?/, "").split(/=(.*)/s);
    if (!(argv[0] === "api" && (k === "F" || k === "f"))) k = ALIAS[k] ?? k; // gh api: -F/-f are fields
    if (v === undefined && !BOOL.has(k)) v = argv[++i];
    (flags[k] ??= []).push(v ?? true);
  } else rest.push(a);
}
const one = (k) => flags[k]?.[flags[k].length - 1];
const repoOf = (name) => state.repos[name] ?? die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
const url = (repo, n) => `https://github.com/${repo}/issues/${n}`;
const numberOf = (ref) => Number(String(ref ?? "").replace(/^#/, "").replace(/.*\/issues\//, "").replace(/\/$/, ""));
const shape = (i) => ({ id: i.id, number: i.number, title: i.title, body: i.body, state: i.state, labels: i.labels.map((name) => ({ name })), url: undefined });
function jq(value, expr) {
  if (!expr) return JSON.stringify(value);
  const m = /^\.(\[\])?\.?([A-Za-z_]*)$/.exec(expr.trim());
  if (!m) return JSON.stringify(value);
  const pick = (v) => (m[2] ? v?.[m[2]] : v);
  const out = m[1] ? (value ?? []).map(pick) : [pick(value)];
  return out.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join("\n");
}
const fields = (obj, list) => (list ? Object.fromEntries(String(list).split(",").map((f) => [f, obj[f]])) : obj);
const out = (text) => process.stdout.write(`${text}\n`);

const [group, cmd, arg] = rest;
if (group === "auth" && cmd === "status") { out("github.com\n  ✓ Logged in to github.com account fake (keyring)"); process.exit(0); }
if (group === "issue" || group === "label") {
  const repoName = one("repo");
  if (!repoName) die("no repository given: run gh in a repository or pass -R owner/name");
  const repo = repoOf(repoName);
  log({ op: `${group}-${cmd}`, repo: repoName, args: argv });
  if (group === "label" && cmd === "list") { out(repo.labels.map((l) => `${l}\t\t`).join("\n")); process.exit(0); }
  if (cmd === "view") {
    const i = repo.issues[numberOf(arg)] ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${numberOf(arg)}. (repository.issue)`);
    if (one("json")) { const o = { ...shape(i), url: url(repoName, i.number), comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })) }; out(jq(fields(o, one("json")), one("jq"))); process.exit(0); }
    out(`title:\t${i.title}\nstate:\t${i.state}\nnumber:\t${i.number}\nlabels:\t${i.labels.join(", ")}\n--\n${i.body}\n`);
    if (one("comments")) for (const c of i.comments) out(`author:\t${c.author}\n--\n${c.body}\n--`);
    process.exit(0);
  }
  if (cmd === "list") {
    const list = Object.values(repo.issues).sort((a, b) => b.number - a.number).map((i) => ({ ...shape(i), url: url(repoName, i.number) }));
    if (one("json")) out(jq(list.map((o) => fields(o, one("json"))), one("jq")));
    else out(list.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.map((l) => l.name).join(", ")}`).join("\n"));
    process.exit(0);
  }
  if (cmd === "create") {
    const title = one("title") ?? die("must provide `--title` and `--body` when not running interactively");
    let body = one("body");
    if (one("body-file")) body = readFileSync(one("body-file") === "-" ? 0 : one("body-file"), "utf8");
    if (body === undefined) die("must provide `--title` and `--body` when not running interactively");
    if (repo.rejectTitle && title.includes(repo.rejectTitle)) die("HTTP 422: Validation Failed (https://api.github.com/repos/" + repoName + "/issues)\nIssue title was rejected by a repository rule");
    const labels = (flags.label ?? []).flatMap((l) => String(l).split(",")).map((l) => l.trim()).filter(Boolean);
    for (const l of labels) if (!repo.labels.includes(l)) die(`could not add label: '${l}' not found`);
    const n = repo.next++;
    repo.issues[n] = { number: n, id: 1000000 + n, title, body, state: "OPEN", labels, comments: [] };
    save(); log({ op: "create", repo: repoName, number: n, title, labels });
    out(url(repoName, n)); process.exit(0);
  }
  if (cmd === "edit" || cmd === "close" || cmd === "comment" || cmd === "reopen" || cmd === "delete") {
    const n = numberOf(arg); const i = repo.issues[n] ?? die(`no issue ${n}`);
    if (cmd === "edit") { if (one("body") !== undefined) i.body = one("body"); if (one("body-file")) i.body = readFileSync(one("body-file"), "utf8"); if (one("title")) i.title = one("title");
      for (const l of flags["add-label"] ?? []) if (!i.labels.includes(l)) i.labels.push(l); }
    if (cmd === "close") i.state = "CLOSED";
    if (cmd === "comment") i.comments.push({ author: "fake", body: one("body") ?? "" });
    save(); log({ op: cmd, repo: repoName, number: n });
    out(url(repoName, n)); process.exit(0);
  }
  die(`unknown command "${cmd}" for "gh issue"`);
}
if (group === "api") {
  const endpoint = String(cmd ?? "").replace(/^\//, "");
  const params = {};
  for (const kv of [...(flags.f ?? []), ...(flags.field ?? []), ...(flags["raw-field"] ?? [])]) { const [k, v] = String(kv).split(/=(.*)/s); params[k] = v; }
  for (const kv of flags.F ?? []) { const [k, v] = String(kv).split(/=(.*)/s); params[k] = /^\d+$/.test(v) ? Number(v) : v; }
  const method = String(one("method") ?? (Object.keys(params).length ? "POST" : "GET")).toUpperCase();
  log({ op: "api", method, endpoint, params });
  const m = /^repos\/([^/]+\/[^/]+)\/issues(?:\/(\d+))?(?:\/(sub_issues|dependencies\/blocked_by|comments))?$/.exec(endpoint);
  if (!m) die(`gh: Not Found (HTTP 404)`);
  const [, repoName, num, sub] = m; const repo = repoOf(repoName);
  const issue = num ? repo.issues[num] ?? die("gh: Not Found (HTTP 404)") : undefined;
  const byId = (id) => Object.values(repo.issues).find((i) => i.id === Number(id) || i.number === Number(id));
  if (!num) { out(jq(Object.values(repo.issues).map(shape), one("jq"))); process.exit(0); }
  if (!sub) {
    if (method === "PATCH") { if (params.body !== undefined) issue.body = params.body; if (params.title) issue.title = params.title; if (params.state) issue.state = params.state.toUpperCase();
      save(); log({ op: params.state === "closed" ? "close" : "edit", repo: repoName, number: issue.number }); }
    out(jq(shape(issue), one("jq"))); process.exit(0);
  }
  if (sub === "comments") { out(jq(issue.comments.map((c) => ({ user: { login: c.author }, body: c.body })), one("jq"))); process.exit(0); }
  if (sub === "sub_issues") {
    const list = repo.links.sub[num] ??= [];
    if (method === "POST") { const child = byId(params.sub_issue_id) ?? die("HTTP 422: Validation Failed: sub_issue_id does not name an issue of this repository");
      if (child.id !== Number(params.sub_issue_id)) die("HTTP 422: Validation Failed: sub_issue_id must be the issue's id, not its number");
      if (!list.includes(child.number)) list.push(child.number); save(); log({ op: "sub_issue", repo: repoName, parent: Number(num), child: child.number }); out(jq(shape(issue), one("jq"))); process.exit(0); }
    out(jq(list.map((n) => shape(repo.issues[n])), one("jq"))); process.exit(0);
  }
  if (sub === "dependencies/blocked_by") {
    if (!repo.native) die("gh: Not Found (HTTP 404)");
    const list = repo.links.blocked[num] ??= [];
    if (method === "POST") { const b = byId(params.issue_id) ?? die("HTTP 422: Validation Failed: issue_id does not name an issue of this repository");
      if (b.id !== Number(params.issue_id)) die("HTTP 422: Validation Failed: issue_id must be the blocking issue's id, not its number");
      if (!list.includes(b.number)) list.push(b.number); save(); log({ op: "blocked_by", repo: repoName, issue: Number(num), blocker: b.number }); out(jq(shape(issue), one("jq"))); process.exit(0); }
    out(jq(list.map((n) => shape(repo.issues[n])), one("jq"))); process.exit(0);
  }
}
die(`unknown command "${group ?? ""}" for "gh"`);

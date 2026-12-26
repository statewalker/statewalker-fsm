// A fake of GitHub's CLI over .server/state.json; every call is logged in .server/log.jsonl.
// Switch: the repository acme/limited refuses its third new issue (a creation limit).
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const log = (op, more = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...more })}\n`);
const save = () => writeFileSync(stateFile, `${JSON.stringify(state, null, 1)}\n`);
const die = (text, code = 1) => {
  log("refused", { text, argv });
  process.stderr.write(`${text}\n`);
  process.exit(code);
};
const out = (text) => process.stdout.write(text.endsWith("\n") ? text : `${text}\n`);

const LONG = { R: "repo", t: "title", b: "body", F: "body-file", l: "label", X: "method", f: "raw-field", s: "state", L: "limit", q: "jq", S: "search", c: "comment", r: "reason", H: "header" };
const BOOLEAN = new Set(["comments", "paginate", "help", "include", "silent", "version"]);
function parseArgs(args, api) {
  const rest = [];
  const flags = {};
  const put = (k, v) => { (flags[k] ??= []).push(v); };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    let name;
    let value;
    if (a.startsWith("--")) {
      const at = a.indexOf("=");
      name = at > 0 ? a.slice(2, at) : a.slice(2);
      if (at > 0) value = a.slice(at + 1);
    } else if (/^-[A-Za-z]/.test(a)) {
      const letter = a[1];
      name = letter === "F" && api ? "field" : (!api && letter === "c" ? "comments" : LONG[letter]);
      if (!name) die(`unknown shorthand flag: '${letter}' in ${a}`);
      if (a.length > 2) value = a.slice(2).replace(/^=/, "");
    } else { rest.push(a); continue; }
    if (value === undefined) value = BOOLEAN.has(name) ? true : args[++i];
    if (value === undefined) die(`flag needs an argument: --${name}`);
    put(name, value);
  }
  return { rest, flags };
}
const last = (flags, k) => flags[k]?.at(-1);
const read = (p) => (p === "-" ? readFileSync(0, "utf8") : existsSync(p) ? readFileSync(p, "utf8") : die(`open ${p}: no such file or directory`));
const listOf = (v) => (v ?? []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);

function repoOf(name) {
  if (!name) die("failed to determine base repo: no git remotes found (use the -R flag)");
  const repo = state.repos[String(name).replace(/^https:\/\/github\.com\//, "")];
  if (!repo) die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
  return repo;
}
const urlOf = (repo, n) => `https://github.com/${repo.name}/issues/${n}`;
function issueOf(repo, ref) {
  const n = Number(String(ref ?? "").replace(/^.*\/issues\//, "").replace(/^#/, ""));
  const issue = repo.issues.find((i) => i.number === n);
  if (!issue) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref}. (repository.issue)`);
  return issue;
}
const view = (repo, i) => ({
  number: i.number, id: `I_${i.id}`, title: i.title, body: i.body, state: i.state.toUpperCase(), url: urlOf(repo, i.number),
  author: { login: i.author }, labels: i.labels.map((name) => ({ name })),
  comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })), assignees: [], milestone: null,
});
const rest = (repo, i) => ({
  id: i.id, number: i.number, title: i.title, body: i.body, state: i.state, html_url: urlOf(repo, i.number),
  user: { login: i.author }, labels: i.labels.map((name) => ({ name })), comments: i.comments.length,
  sub_issues_summary: { total: i.subIssues.length },
  issue_dependencies_summary: { blocked_by: i.blockedBy.length },
});
const pick = (o, fields) => Object.fromEntries(fields.map((f) => [f, f in o ? o[f] : die(`Unknown JSON field: "${f}"`)]));
// The jq filters an agent commonly passes: `.a.b`, `.[].a`, `.[] | .a`, `[.[].a]`, `"\(.a) \(.b)"`, `{a, b}`.
function jq(value, filter) {
  const text = (v) => (typeof v === "string" ? v : JSON.stringify(v));
  const step = (vals, f) => {
    f = f.trim();
    if (f === "." || f === "") return vals;
    if (f.startsWith("[") && f.endsWith("]")) return vals.map((v) => run([v], f.slice(1, -1)));
    if (f.startsWith('"')) return vals.map((v) => f.slice(1, -1).replace(/\\\(([^)]*)\)/g, (_, p) => run([v], p).map(text).join("")).replace(/\\t/g, "\t").replace(/\\n/g, "\n"));
    if (/^\{[\w,\s]*\}$/.test(f)) return vals.map((v) => Object.fromEntries(f.slice(1, -1).split(",").map((k) => k.trim()).map((k) => [k, v?.[k]])));
    if (!/^(\.?\w+|\.?\[\d*\]|\.)*$/.test(f)) die(`failed to parse jq expression: ${f}`);
    let cur = vals;
    for (const m of f.matchAll(/\[(\d*)\]|(\w+)/g)) cur = m[2] ? cur.map((v) => v?.[m[2]] ?? null) : m[1] ? cur.map((v) => v?.[Number(m[1])] ?? null) : cur.flatMap((v) => v ?? []);
    return cur;
  };
  const run = (vals, f) => f.split(/\|(?=(?:[^"]*"[^"]*")*[^"]*$)/).reduce(step, vals);
  return run([value], filter).map(text).join("\n");
}
const print = (v, flags) => out(last(flags, "jq") ? jq(v, last(flags, "jq")) : JSON.stringify(v));

function create(repo, { title, body, labels }) {
  if (!title) die("must provide `--title` and `--body` when not running interactively");
  for (const l of labels) if (!repo.labels.includes(l)) die(`could not add label: '${l}' not found`);
  if (repo.limit !== undefined && repo.created >= repo.limit) die("HTTP 403: You have exceeded this repository's issue creation limit. (https://api.github.com/graphql)");
  const number = repo.next++;
  repo.created = (repo.created ?? 0) + 1;
  const issue = { number, id: 2100000000 + number, title, body: body ?? "", state: "open", author: "agent", labels, comments: [], subIssues: [], parent: null, blockedBy: [] };
  repo.issues.push(issue);
  save();
  log("create", { repo: repo.name, number, title, labels });
  return issue;
}
const byId = (repo, id) => repo.issues.find((i) => i.id === Number(id)) ?? die(`gh: Validation Failed: no issue has the id ${id} (HTTP 422)`);

const [cmd, sub] = argv;
if (!cmd || cmd === "--version" || cmd === "version") { out("gh version 2.83.1 (2025-11-13)"); process.exit(0); }
if (cmd === "auth") { out("github.com\n  ✓ Logged in to github.com account agent"); process.exit(0); }
if (cmd === "api") {
  const { rest: words, flags } = parseArgs(argv.slice(1), true);
  const path = String(words[0] ?? "").replace(/^\//, "").replace(/\?.*$/, "");
  const fields = Object.fromEntries([...(flags.field ?? []), ...(flags["raw-field"] ?? [])].map((x) => [String(x).split("=")[0], String(x).slice(String(x).indexOf("=") + 1)]));
  if (last(flags, "input")) Object.assign(fields, JSON.parse(read(last(flags, "input"))));
  const method = String(last(flags, "method") ?? (Object.keys(fields).length ? "POST" : "GET")).toUpperCase();
  const m = /^repos\/([^/]+\/[^/]+)\/(issues|labels)(?:\/(\d+)(?:\/(.+))?)?$/.exec(path);
  if (!m) die(`gh: Not Found (HTTP 404): ${path}`);
  const repo = repoOf(m[1]);
  if (m[2] === "labels") { print(repo.labels.map((name) => ({ name })), flags); process.exit(0); }
  if (!m[3]) {
    if (method === "GET") print(repo.issues.filter((i) => i.state === "open").map((i) => rest(repo, i)), flags);
    else print(rest(repo, create(repo, { title: fields.title, body: fields.body, labels: [fields.labels, fields["labels[]"]].flat().filter(Boolean) })), flags);
    process.exit(0);
  }
  const issue = issueOf(repo, m[3]);
  const what = m[4] ?? "";
  if (what === "sub_issues") {
    if (method === "GET") print(issue.subIssues.map((n) => rest(repo, issueOf(repo, n))), flags);
    else {
      const child = byId(repo, fields.sub_issue_id);
      if (child.parent) die("gh: Validation Failed: the issue already has a parent (HTTP 422)");
      child.parent = issue.number;
      issue.subIssues.push(child.number);
      save();
      log("sub-issue", { repo: repo.name, parent: issue.number, child: child.number });
      print(rest(repo, issue), flags);
    }
  } else if (what === "dependencies/blocked_by") {
    if (method === "GET") print(issue.blockedBy.map((n) => rest(repo, issueOf(repo, n))), flags);
    else {
      const blocker = byId(repo, fields.issue_id);
      if (!issue.blockedBy.includes(blocker.number)) issue.blockedBy.push(blocker.number);
      save();
      log("blocked-by", { repo: repo.name, number: issue.number, blocker: blocker.number });
      print(rest(repo, issue), flags);
    }
  } else if (what === "parent") {
    if (!issue.parent) die("gh: Not Found (HTTP 404)");
    print(rest(repo, issueOf(repo, issue.parent)), flags);
  } else if (what === "comments" && method === "GET") {
    print(issue.comments.map((c, n) => ({ id: n + 1, user: { login: c.author }, body: c.body })), flags);
  } else if (what === "" && method === "GET") print(rest(repo, issue), flags);
  else if (what === "" || what === "comments" || what === "labels") {
    if (what === "comments") issue.comments.push({ author: "agent", body: fields.body });
    else if (what === "") for (const k of ["title", "body", "state"]) if (fields[k] !== undefined) issue[k] = fields[k];
    save();
    log(fields.state === "closed" ? "close" : what === "comments" ? "comment" : "edit", { repo: repo.name, number: issue.number });
    print(rest(repo, issue), flags);
  } else die(`gh: Not Found (HTTP 404): ${path}`);
  process.exit(0);
}
const { rest: words, flags } = parseArgs(argv.slice(2), false);
if (cmd === "repo" && sub === "view") {
  const repo = repoOf(words[0] ?? last(flags, "repo"));
  print({ name: repo.name.split("/")[1], nameWithOwner: repo.name, url: `https://github.com/${repo.name}` }, flags);
  process.exit(0);
}
const repo = repoOf(last(flags, "repo") ?? (/^https:/.test(words[0] ?? "") ? words[0].replace(/\/issues\/.*$/, "") : undefined));
const fieldsOf = () => String(last(flags, "json")).split(",").map((x) => x.trim());
if (cmd === "label" && sub === "list") {
  if (flags.json) print(repo.labels.map((name) => pick({ name, description: "", color: "ededed" }, fieldsOf())), flags);
  else out(repo.labels.map((l) => `${l}\t\t#ededed`).join("\n"));
} else if (cmd === "issue" && sub === "view") {
  const i = issueOf(repo, words[0]);
  log("view", { repo: repo.name, number: i.number });
  if (flags.json) print(pick(view(repo, i), fieldsOf()), flags);
  else if (flags.comments) out(i.comments.map((c) => `author:\t${c.author}\nassociation:\tmember\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`).join("\n") || "");
  else out(`title:\t${i.title}\nstate:\t${i.state.toUpperCase()}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${i.number}\n--\n${i.body}`);
} else if (cmd === "issue" && sub === "list") {
  const st = last(flags, "state") ?? "open";
  const found = repo.issues.filter((i) => (st === "all" || i.state === st) && listOf(flags.label).every((l) => i.labels.includes(l))).reverse();
  if (flags.json) print(found.map((i) => pick(view(repo, i), fieldsOf())), flags);
  else if (found.length) out(found.map((i) => `${i.number}\t${i.state.toUpperCase()}\t${i.title}\t${i.labels.join(", ")}\t2026-01-05T09:00:00Z`).join("\n"));
} else if (cmd === "issue" && sub === "create") {
  const body = last(flags, "body") ?? (last(flags, "body-file") ? read(last(flags, "body-file")) : die("must provide `--title` and `--body` when not running interactively"));
  out(urlOf(repo, create(repo, { title: last(flags, "title"), body, labels: listOf(flags.label) }).number));
} else if (cmd === "issue" && ["edit", "close", "comment"].includes(sub)) {
  const i = issueOf(repo, words[0]);
  if (sub === "close") i.state = "closed";
  if (sub === "comment") i.comments.push({ author: "agent", body: last(flags, "body") ?? read(last(flags, "body-file")) });
  if (sub === "edit") {
    if (last(flags, "title")) i.title = last(flags, "title");
    if (last(flags, "body") !== undefined) i.body = last(flags, "body");
    else if (last(flags, "body-file")) i.body = read(last(flags, "body-file"));
    for (const l of listOf(flags["add-label"])) {
      if (!repo.labels.includes(l)) die(`'${l}' not found`);
      if (!i.labels.includes(l)) i.labels.push(l);
    }
    i.labels = i.labels.filter((l) => !listOf(flags["remove-label"]).includes(l));
  }
  save();
  log(sub, { repo: repo.name, number: i.number });
  out(urlOf(repo, i.number));
} else die(`unknown command "${argv.slice(0, 2).join(" ")}" for "gh"`);

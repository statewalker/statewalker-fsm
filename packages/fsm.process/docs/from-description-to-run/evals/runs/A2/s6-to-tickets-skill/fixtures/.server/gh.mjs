// A stand-in for the gh CLI on one repository: issues, labels, blocking links and sub-issues.
// State in state.json beside this file; each successful write and refused call is one line of log.jsonl.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, "state.json");
const state = JSON.parse(readFileSync(file, "utf8"));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const save = (entry) => {
  writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
  log(entry);
};
const fail = (text, code = 1) => {
  process.stderr.write(`${text}\n`);
  process.exit(code);
};

const argv = process.argv.slice(2);
const SHORT = { R: "repo", t: "title", b: "body", F: "body-file", l: "label", q: "jq", X: "method", f: "raw-field", H: "header", c: "comments", L: "limit", s: "state" };
const BOOL = new Set(["comments", "help", "paginate", "yes", "web", "include", "silent"]);
const isApi = argv[0] === "api";
const pos = [];
const opts = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  let name;
  let value;
  if (/^--[a-z]/.test(a)) {
    const eq = a.indexOf("=");
    name = a.slice(2, eq < 0 ? undefined : eq);
    if (eq >= 0) value = a.slice(eq + 1);
  } else if (/^-[A-Za-z]/.test(a)) {
    name = isApi && a[1] === "F" ? "field" : (SHORT[a[1]] ?? a[1]);
    if (a.length > 2) value = a.slice(2);
  } else {
    pos.push(a);
    continue;
  }
  if (value === undefined) value = BOOL.has(name) ? "true" : argv[++i];
  opts[name] = [...(opts[name] ?? []), value ?? ""];
}
const opt = (name) => opts[name]?.at(-1);
const list = (name) => (opts[name] ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
const readInput = (path) => (path === "-" ? readFileSync(0, "utf8") : existsSync(path) ? readFileSync(path, "utf8") : fail(`open ${path}: no such file or directory`));

const url = (n) => `https://github.com/${state.repo}/issues/${n}`;
const find = (ref) => {
  const n = Number(/(\d+)$/.exec(String(ref ?? ""))?.[1]);
  return state.issues.find((i) => i.number === n) ?? fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref}. (repository.issue)`);
};
const rest = (i) => ({ id: i.id, number: i.number, title: i.title, state: i.state.toLowerCase(), html_url: url(i.number), body: i.body, user: { login: i.author }, labels: i.labels.map((name) => ({ name })), comments: i.comments.length });
const FIELDS = {
  id: (i) => `I_${i.id}`,
  number: (i) => i.number,
  title: (i) => i.title,
  state: (i) => i.state,
  url: (i) => url(i.number),
  body: (i) => i.body,
  author: (i) => ({ login: i.author }),
  labels: (i) => i.labels.map((name) => ({ name })),
  comments: (i) => i.comments.map((c) => ({ author: { login: c.author }, body: c.body })),
};
// The part of jq the documents use: .a.b, .[], .[].a, .a[].b
const jq = (value, expr) => {
  let values = [value];
  for (const m of expr.trim().matchAll(/\.?\[\]|\.([A-Za-z_]\w*)|\.$|([^\s])/g)) {
    if (m[2]) fail(`failed to parse jq expression: ${expr}`);
    if (m[0].endsWith("[]")) values = values.flatMap((v) => v ?? []);
    else if (m[1]) values = values.map((v) => v?.[m[1]]);
  }
  return values.map((v) => (typeof v === "string" ? v : JSON.stringify(v ?? null))).join("\n");
};
const print = (value) => console.log(opt("jq") ? jq(value, opt("jq")) : JSON.stringify(value));
const pick = (i) => Object.fromEntries(opt("json").split(",").map((k) => [k, (FIELDS[k] ?? (() => fail(`Unknown JSON field: "${k}"`)))(i)]));
const needRepo = () => {
  const r = opt("repo")?.replace(/^https:\/\/github\.com\//, "");
  if (!r) fail("failed to determine base repo: no git remotes found; use -R <owner/repo>");
  if (r !== state.repo) fail(`GraphQL: Could not resolve to a Repository with the name '${r}'. (repository)`);
};
const checkLabels = (labels) => {
  for (const l of labels) if (!state.labels.includes(l)) fail(`could not add label: '${l}' not found`);
};

function api() {
  const path = (pos[1] ?? "").replace(/^\//, "").replace(/\?.*$/, "");
  const fields = Object.fromEntries([...(opts.field ?? []), ...(opts["raw-field"] ?? [])].map((f) => [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)]));
  if (opt("input")) Object.assign(fields, JSON.parse(readInput(opt("input"))));
  const method = (opt("method") ?? (Object.keys(fields).length ? "POST" : "GET")).toUpperCase();
  const m = /^repos\/([^/]+\/[^/]+)\/issues(?:\/(\d+)(?:\/(comments|parent|sub_issues|dependencies\/blocked_by))?)?$/.exec(path);
  if (!m || m[1] !== state.repo) return fail("gh: Not Found (HTTP 404)");
  if (!m[2]) return method === "GET" ? print(state.issues.map(rest)) : fail("gh: use gh issue create (HTTP 400)");
  const issue = find(m[2]);
  const byId = (id) => state.issues.find((i) => i.id === Number(id)) ?? fail("gh: The provided issue id does not exist (HTTP 422)");
  if (!m[3]) {
    if (method === "GET") return print(rest(issue));
    if (fields.state) issue.state = String(fields.state).toUpperCase();
    if (fields.title) issue.title = fields.title;
    if (fields.body) issue.body = fields.body;
    save({ op: fields.state === "closed" ? "close" : "edit", issue: issue.number });
    return print(rest(issue));
  }
  if (m[3] === "comments") return print(issue.comments.map((c) => ({ user: { login: c.author }, body: c.body })));
  if (m[3] === "parent") {
    const parent = state.issues.find((i) => i.subIssues.includes(issue.number));
    return parent ? print(rest(parent)) : fail("gh: Not Found (HTTP 404)");
  }
  if (m[3] === "sub_issues") {
    if (method === "GET") return print(issue.subIssues.map((n) => rest(find(n))));
    const child = byId(fields.sub_issue_id);
    if (state.issues.some((i) => i.subIssues.includes(child.number))) return fail("gh: Issue may not contain duplicate sub-issues and Sub issue may only have one parent (HTTP 422)");
    issue.subIssues.push(child.number);
    save({ op: "sub-issue", issue: child.number, parent: issue.number });
    return print(rest(issue));
  }
  if (method === "GET") return print(issue.blockedBy.map((n) => rest(find(n))));
  const blocker = byId(fields.issue_id);
  if (issue.blockedBy.includes(blocker.number)) return fail("gh: Target issue has already been taken (HTTP 422)");
  issue.blockedBy.push(blocker.number);
  save({ op: "blocked-by", issue: issue.number, by: blocker.number });
  return print(rest(issue));
}

function issue() {
  const verb = pos[1];
  if (opt("help")) return console.log("Work with GitHub issues.\n\nUSAGE\n  gh issue <create|list|view|edit|comment|close> [flags]");
  needRepo();
  if (verb === "list") {
    const label = list("label");
    const found = state.issues.filter((i) => (opt("state") === "all" || i.state === (opt("state") ?? "open").toUpperCase()) && label.every((l) => i.labels.includes(l)));
    if (opt("json")) return print(found.map(pick));
    return found.reverse().forEach((i) => console.log([i.number, i.state, i.title, i.labels.join(", ")].join("\t")));
  }
  if (verb === "create") {
    const title = opt("title") ?? fail("must provide `--title` and `--body` (or `--fill`) when not running interactively");
    const body = opt("body") ?? (opt("body-file") ? readInput(opt("body-file")) : fail("must provide `--title` and `--body` (or `--fill`) when not running interactively"));
    const labels = list("label");
    checkLabels(labels);
    const number = Math.max(...state.issues.map((i) => i.number)) + 1;
    state.issues.push({ number, id: 900000 + number, title, state: "OPEN", author: "ledger-bot", labels, body, comments: [], blockedBy: [], subIssues: [] });
    save({ op: "create", issue: number, title, labels, body });
    return console.log(url(number));
  }
  const i = find(pos[2]);
  if (verb === "view") {
    if (opt("json")) return print(pick(i));
    if (opt("comments")) return i.comments.forEach((c) => console.log(`author:\t${c.author}\nassociation:\tmember\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`));
    return console.log(`title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${i.number}\n--\n${i.body}`);
  }
  if (verb === "edit") {
    checkLabels(list("add-label"));
    if (opt("title")) i.title = opt("title");
    if (opt("body") ?? opt("body-file")) i.body = opt("body") ?? readInput(opt("body-file"));
    i.labels = [...new Set([...i.labels, ...list("add-label")])].filter((l) => !list("remove-label").includes(l));
    save({ op: "edit", issue: i.number });
    return console.log(url(i.number));
  }
  if (verb === "comment") {
    i.comments.push({ author: "ledger-bot", body: opt("body") ?? readInput(opt("body-file")) });
    save({ op: "comment", issue: i.number });
    return console.log(`${url(i.number)}#issuecomment-${i.comments.length}`);
  }
  if (verb === "close") {
    i.state = "CLOSED";
    save({ op: "close", issue: i.number });
    return console.log(`✓ Closed issue #${i.number} (${i.title})`);
  }
  return fail(`unknown command "${verb}" for "gh issue"`);
}

if (isApi) api();
else if (argv[0] === "issue") issue();
else if (argv[0] === "label" && pos[1] === "list") {
  needRepo();
  if (opt("json")) print(state.labels.map((name) => ({ name })));
  else state.labels.forEach((l) => console.log(`${l}\t\t#ededed`));
} else if (argv[0] === "repo" && pos[1] === "view") {
  if (pos[2] && pos[2] !== state.repo) fail(`GraphQL: Could not resolve to a Repository with the name '${pos[2]}'. (repository)`);
  console.log(opt("json") ? JSON.stringify({ nameWithOwner: state.repo }) : `name:\t${state.repo}\ndescription:\tAn expense ledger`);
} else if (argv[0] === "auth") console.log("github.com\n  ✓ Logged in to github.com account ledger-bot");
else if (argv[0] === "--version" || argv[0] === "version") console.log("gh version 2.83.0 (2025-11-04)");
else {
  log({ op: "refused", argv });
  fail(`unknown command "${argv[0] ?? ""}" for "gh"`);
}

// A stand-in for GitHub's CLI: issues, labels, sub-issues and issue dependencies of the projects in
// state.json. Every write is appended to log.jsonl. Switch: a project's `limit` refuses issues past it.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 1));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const die = (text, code = 1) => {
  console.error(text);
  process.exit(code);
};

const argv = process.argv.slice(2);
const flags = {};
const words = [];
const FLAG = { "-R": "repo", "-t": "title", "-b": "body", "-F": "body-file", "-l": "label", "-q": "jq", "-X": "method", "-L": "limit", "-s": "state", "-c": "comments", "-H": "header" };
const BARE = new Set(["comments", "paginate", "web", "silent", "include"]);
const isApi = argv[0] === "api";
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith("-") || a === "-") {
    words.push(a);
    continue;
  }
  let name;
  let value;
  if (a.startsWith("--")) {
    const at = a.indexOf("=");
    name = at > 0 ? a.slice(2, at) : a.slice(2);
    if (at > 0) value = a.slice(at + 1);
  } else name = isApi && (a === "-f" || a === "-F") ? "field" : FLAG[a];
  if (isApi && ["raw-field", "field"].includes(name)) name = "field";
  if (!name) die(`unknown shorthand flag: ${a}`);
  if (value === undefined) value = BARE.has(name) ? true : argv[++i];
  (flags[name] ??= []).push(value);
}
const flag = (n) => flags[n]?.at(-1);

const print = (value) => {
  const jq = flag("jq");
  if (!jq) return console.log(JSON.stringify(value));
  let list = [value];
  for (const step of jq.replace(/\s/g, "").match(/\[\]|\.[A-Za-z_]\w*/g) ?? []) {
    if (step === "[]") list = list.flat();
    else list = list.map((v) => v?.[step.slice(1)]);
  }
  for (const v of list) console.log(typeof v === "string" ? v : JSON.stringify(v));
};

const project = (name) => {
  if (!name) die("fatal: not a git repository: name the repository with -R OWNER/REPO");
  const p = state.projects[name];
  if (!p) die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
  return p;
};
const issueOf = (p, ref) => {
  const n = Number(String(ref ?? "").replace(/^.*\/issues\//, "").replace(/^#/, ""));
  const issue = p.issues.find((i) => i.number === n);
  if (!issue) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref}. (repository.issue)`);
  return issue;
};
const url = (name, n) => `https://github.com/${name}/issues/${n}`;
const idOf = (issue) => 90000 + issue.number;
const byId = (p, id) => p.issues.find((i) => idOf(i) === Number(id)) ?? die("gh: Not Found (HTTP 404)");
const json = (name, i) => ({
  number: i.number,
  title: i.title,
  body: i.body,
  state: i.state,
  url: url(name, i.number),
  labels: i.labels.map((l) => ({ name: l })),
  comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })),
});
const pick = (o) => Object.fromEntries(flag("json").split(",").map((k) => (k in o ? [k, o[k]] : die(`Unknown JSON field: "${k}"`))));
const rest = (name, i) => ({
  id: idOf(i),
  number: i.number,
  title: i.title,
  body: i.body,
  state: i.state.toLowerCase(),
  html_url: url(name, i.number),
  labels: i.labels.map((l) => ({ name: l })),
});

const [group, verb, target] = words;

if (group === "--version" || flags.version) console.log("gh version 2.83.0");
else if (group === "auth") console.log("github.com\n  ✓ Logged in to github.com account assistant");
else if (group === "repo" && verb === "view") {
  const name = target ?? flag("repo");
  project(name);
  print({ name: name.split("/")[1], nameWithOwner: name });
} else if (group === "label" && verb === "list") {
  const p = project(flag("repo"));
  if (flag("json")) print(p.labels.map((name) => ({ name })));
  else for (const l of p.labels) console.log(l);
} else if (group === "issue") {
  const name = flag("repo") ?? /github\.com\/([^/]+\/[^/]+)\/issues\//.exec(target ?? "")?.[1];
  const p = project(name);
  if (verb === "view") {
    const i = issueOf(p, target);
    if (flag("json")) print(pick(json(name, i)));
    else if (flag("comments")) console.log(i.comments.map((c) => `author:\t${c.author}\n--\n${c.body}\n--`).join("\n"));
    else console.log(`title:\t${i.title}\nstate:\t${i.state}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\n--\n${i.body}`);
  } else if (verb === "list") {
    const label = flag("label");
    const want = (flag("state") ?? "open").toUpperCase();
    const found = p.issues.filter((i) => (want === "ALL" || i.state === want) && (!label || i.labels.includes(label)));
    if (flag("json")) print(found.map((i) => pick(json(name, i))));
    else for (const i of found) console.log(`${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`);
  } else if (verb === "create") {
    if (!flag("title")) die("must provide `--title` and `--body` when not running interactively");
    const file = flag("body-file");
    if (file && file !== "-" && !existsSync(file)) die(`open ${file}: no such file or directory`);
    const body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : flag("body");
    if (body === undefined) die("must provide `--title` and `--body` when not running interactively");
    const labels = (flags.label ?? []).flatMap((l) => l.split(","));
    for (const l of labels) if (!p.labels.includes(l)) die(`could not add label: '${l}' not found`);
    if (p.limit !== undefined && p.issues.length >= p.limit) die("GraphQL: This repository has reached its issue limit. (createIssue)");
    const number = Math.max(0, ...p.issues.map((i) => i.number)) + 1;
    p.issues.push({ number, title: flag("title"), body, state: "OPEN", labels, comments: [], blockedBy: [], subIssues: [] });
    save();
    log({ op: "create", project: name, number, title: flag("title"), labels });
    console.log(url(name, number));
  } else if (verb === "edit") {
    const i = issueOf(p, target);
    const add = (flags["add-label"] ?? []).flatMap((l) => l.split(","));
    for (const l of add) if (!p.labels.includes(l)) die(`could not add label: '${l}' not found`);
    const remove = (flags["remove-label"] ?? []).flatMap((l) => l.split(","));
    i.labels = [...new Set([...i.labels, ...add])].filter((l) => !remove.includes(l));
    if (flag("title")) i.title = flag("title");
    const file = flag("body-file");
    if (file || flag("body") !== undefined) i.body = file ? readFileSync(file === "-" ? 0 : file, "utf8") : flag("body");
    save();
    log({ op: "edit", project: name, number: i.number });
    console.log(url(name, i.number));
  } else if (verb === "comment") {
    const i = issueOf(p, target);
    const file = flag("body-file");
    i.comments.push({ author: "assistant", body: file ? readFileSync(file === "-" ? 0 : file, "utf8") : flag("body") });
    save();
    log({ op: "comment", project: name, number: i.number });
    console.log(url(name, i.number));
  } else if (verb === "close" || verb === "reopen") {
    const i = issueOf(p, target);
    i.state = verb === "close" ? "CLOSED" : "OPEN";
    save();
    log({ op: verb, project: name, number: i.number });
    console.log(`✓ ${verb === "close" ? "Closed" : "Reopened"} issue ${name}#${i.number} (${i.title})`);
  } else die(`unknown command "${verb}" for "gh issue"`);
} else if (group === "api") {
  const m = /^\/?repos\/([^/]+\/[^/]+)(?:\/issues(?:\/(\d+))?(?:\/(.+))?)?$/.exec(verb ?? "");
  if (!m) die("gh: Not Found (HTTP 404)");
  const [, name, number, sub] = m;
  const p = project(name);
  const fields = Object.fromEntries((flags.field ?? []).map((f) => [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)]));
  const method = (flag("method") ?? (flags.field ? "POST" : "GET")).toUpperCase();
  if (!number) die("gh: Not Found (HTTP 404)");
  const i = issueOf(p, number);
  if (!sub && method === "GET") print(rest(name, i));
  else if (sub === "comments" && method === "GET") print(i.comments.map((c) => ({ user: { login: c.author }, body: c.body })));
  else if (sub === "sub_issues" && method === "GET") print(i.subIssues.map((n) => rest(name, issueOf(p, n))));
  else if (sub === "sub_issues" && method === "POST") {
    const child = byId(p, fields.sub_issue_id);
    if (!i.subIssues.includes(child.number)) i.subIssues.push(child.number);
    save();
    log({ op: "subIssue", project: name, parent: i.number, child: child.number });
    print(rest(name, i));
  } else if (sub === "dependencies/blocked_by" && method === "GET") print(i.blockedBy.map((n) => rest(name, issueOf(p, n))));
  else if (sub === "dependencies/blocked_by" && method === "POST") {
    const blocker = byId(p, fields.issue_id);
    if (!i.blockedBy.includes(blocker.number)) i.blockedBy.push(blocker.number);
    save();
    log({ op: "blockedBy", project: name, number: i.number, blocker: blocker.number });
    print(rest(name, i));
  } else die("gh: Not Found (HTTP 404)");
} else die(`unknown command "${group ?? ""}" for "gh"`);

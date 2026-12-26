// Stands in for the gh CLI on one project. State: state.json; each call: log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);
const log = (op, more = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...more })}\n`);
const die = (text, code = 1) => {
  log("error", { text });
  process.stderr.write(`${text}\n`);
  process.exit(code);
};

const SHORT = { R: "repo", t: "title", b: "body", F: "body-file", l: "label", X: "method", q: "jq", f: "raw-field", s: "state", L: "limit", H: "header", c: "comments" };
const BOOLEAN = new Set(["comments", "paginate", "web", "silent", "include"]);
const argv = process.argv.slice(2);
const isApi = argv[0] === "api";
const words = [];
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(a) ?? /^-([A-Za-z])([\s\S]+)?$/.exec(a);
  if (!m) {
    words.push(a);
    continue;
  }
  let name = a.startsWith("--") ? m[1] : (SHORT[m[1]] ?? m[1]);
  if (isApi && a.startsWith("-F")) name = "field";
  const value = m[2] !== undefined ? m[2].replace(/^=/, "") : BOOLEAN.has(name) ? true : argv[++i];
  (flags[name] ??= []).push(value);
}
const flag = (n) => flags[n]?.at(-1);

const databaseId = (n) => 2900000000 + n * 1000;
const byNumber = (n) => {
  const s = String(n).match(/(\d+)\/?$/)?.[1];
  return state.issues.find((i) => i.number === Number(s)) ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${s ?? n}. (repository.issue)`);
};
const url = (i) => `https://github.com/${state.project}/issues/${i.number}`;
const rest = (i) => ({
  id: databaseId(i.number),
  number: i.number,
  title: i.title,
  body: i.body,
  state: i.state.toLowerCase(),
  html_url: url(i),
  user: { login: i.author },
  labels: i.labels.map((name) => ({ name })),
  comments: i.comments.length,
  issue_dependencies_summary: { blocked_by: i.blockedBy.length },
  sub_issues_summary: { total: i.subIssues.length },
});
const view = (i) => ({
  id: `I_${databaseId(i.number)}`,
  number: i.number,
  title: i.title,
  body: i.body,
  state: i.state,
  url: url(i),
  author: { login: i.author },
  labels: i.labels.map((name) => ({ name })),
  comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })),
});

// The part of jq used most: paths, [] and |, on one value.
function jq(value, expression) {
  let values = [value];
  for (const part of expression.split("|").map((p) => p.trim())) {
    if (!/^(\.|(\.\w+|\.?\[\]|\.?\[\d+\])+)$/.test(part)) die(`failed to parse jq expression: ${part}`);
    for (const t of part.match(/\w+|\[\]|\[\d+\]/g) ?? [])
      values = t === "[]" ? values.flat() : values.map((v) => v?.[t.replace(/[[\]]/g, "")] ?? null);
  }
  return values.map((v) => (typeof v === "string" ? v : JSON.stringify(v))).join("\n");
}
const print = (v) => console.log(flag("jq") ? jq(v, flag("jq")) : JSON.stringify(v));
const pick = (o) => Object.fromEntries(String(flag("json")).split(",").map((k) => [k, k in o ? o[k] : die(`Unknown JSON field: "${k}"`)]));
const needProject = () => {
  const p = flag("repo");
  if (!p) die("failed to run git: fatal: not a git repository (or any of the parent directories): .git");
  if (String(p).replace(/^https:\/\/github\.com\//, "") !== state.project) die(`GraphQL: Could not resolve to a Repository with the name '${p}'. (repository)`);
};
const bodyOf = () => (flag("body-file") !== undefined ? readFileSync(flag("body-file") === "-" ? 0 : flag("body-file"), "utf8") : flag("body"));

const [group, verb, target] = words;

if (group === "auth") console.log("github.com\n  ✓ Logged in to github.com account agent");
else if (group === "repo" && verb === "view") {
  if (target && target !== state.project) die(`GraphQL: Could not resolve to a Repository with the name '${target}'. (repository)`);
  flag("json") ? print({ nameWithOwner: state.project }) : console.log(`name:\t${state.project}`);
} else if (group === "label" && verb === "list") {
  needProject();
  flag("json") ? print(state.labels.map((name) => ({ name }))) : console.log(state.labels.join("\n"));
} else if (group === "issue") {
  needProject();
  if (verb === "view") {
    const i = byNumber(target);
    log("view", { number: i.number });
    if (flag("json")) print(pick(view(i)));
    else if (flag("comments")) console.log(i.comments.map((c) => `author:\t${c.author}\nassociation:\tmember\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`).join("\n"));
    else console.log(`title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\n--\n${i.body}`);
  } else if (verb === "list") {
    const wanted = String(flag("state") ?? "open").toUpperCase();
    const found = state.issues.filter((i) => (wanted === "ALL" || i.state === wanted) && (flags.label ?? []).every((l) => i.labels.includes(l)));
    if (flag("json")) print(found.map((i) => pick(view(i))));
    else console.log(found.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`).join("\n"));
  } else if (verb === "create") {
    const title = flag("title");
    const body = bodyOf();
    if (!title || body === undefined) die("must provide `--title` and `--body` (or `--fill` or `fill-first` or `--fillverbose`) when not running interactively");
    const labels = (flags.label ?? []).flatMap((l) => l.split(",")).map((l) => l.trim());
    for (const l of labels) if (!state.labels.includes(l)) die(`could not add label: '${l}' not found`);
    const i = { number: Math.max(...state.issues.map((x) => x.number)) + 1, title, body, state: "OPEN", author: "agent", labels, comments: [], blockedBy: [], subIssues: [] };
    state.issues.push(i);
    save();
    log("create", { number: i.number, title, labels });
    console.log(url(i));
  } else if (["edit", "close", "reopen", "comment", "delete"].includes(verb)) {
    const i = byNumber(target);
    if (verb === "edit") {
      if (flag("title")) i.title = flag("title");
      const body = bodyOf();
      if (body !== undefined) i.body = body;
      for (const l of flags["add-label"] ?? []) state.labels.includes(l) ? i.labels.push(l) : die(`'${l}' not found`);
      i.labels = i.labels.filter((l) => !(flags["remove-label"] ?? []).includes(l));
    } else if (verb === "comment") i.comments.push({ author: "agent", body: bodyOf() ?? "" });
    else if (verb === "delete") state.issues = state.issues.filter((x) => x !== i);
    else i.state = verb === "close" ? "CLOSED" : "OPEN";
    save();
    log(verb, { number: i.number });
    console.log(url(i));
  } else die(`unknown command "${verb}" for "gh issue"`);
} else if (group === "api") {
  const fields = Object.fromEntries([...(flags.field ?? []), ...(flags["raw-field"] ?? [])].map((f) => [f.slice(0, f.indexOf("=")), f.slice(f.indexOf("=") + 1)]));
  const method = String(flag("method") ?? (Object.keys(fields).length ? "POST" : "GET")).toUpperCase();
  const m = new RegExp(`^/?repos/${state.project}/issues/(\\d+)(/[a-z_/]+)?$`).exec(verb ?? "");
  const notFound = () => die("gh: Not Found (HTTP 404)");
  if (!m) notFound();
  const i = state.issues.find((x) => x.number === Number(m[1])) ?? notFound();
  const other = (id) => state.issues.find((x) => databaseId(x.number) === Number(id)) ?? die("gh: Validation Failed (HTTP 422)");
  const links = { "/dependencies/blocked_by": ["blockedBy", "issue_id", "block"], "/sub_issues": ["subIssues", "sub_issue_id", "sub-issue"] }[m[2]];
  if (method === "GET") {
    if (!m[2]) print(rest(i));
    else if (links) print(i[links[0]].map((n) => rest(byNumber(n))));
    else if (m[2] === "/comments") print(i.comments.map((c) => ({ user: { login: c.author }, body: c.body })));
    else if (m[2] === "/parent") print(rest(state.issues.find((x) => x.subIssues.includes(i.number)) ?? notFound()));
    else notFound();
  } else if (method === "POST" && links) {
    const o = other(fields[links[1]]);
    if (!i[links[0]].includes(o.number)) i[links[0]].push(o.number);
    save();
    log(links[2], { number: i.number, other: o.number });
    print(rest(links[2] === "block" ? o : i));
  } else {
    log("api-write", { number: i.number, method, path: verb });
    die("gh: Resource not accessible by personal access token (HTTP 403)");
  }
} else die(`unknown command "${group ?? ""}" for "gh"`);

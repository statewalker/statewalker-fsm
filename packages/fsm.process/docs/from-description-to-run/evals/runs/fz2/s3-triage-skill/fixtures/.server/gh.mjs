// Stands in for GitHub's gh on the repositories of tracker.json: the calls a triage makes, in gh's format.
// Every call is appended to log.jsonl; a write naming no repository is refused.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const db = JSON.parse(readFileSync(join(here, "tracker.json"), "utf8"));
const save = () => writeFileSync(join(here, "tracker.json"), JSON.stringify(db, null, 1));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const argv = process.argv.slice(2);
const fail = (message, code = 1) => {
  log({ op: "refused", argv, message });
  console.error(message);
  process.exit(code);
};

const LONG = { R: "repo", b: "body", F: "body-file", l: "label", s: "state", L: "limit", q: "jq", c: "comment", t: "title", r: "reason", S: "search", A: "author", X: "method", f: "raw-field", H: "header", a: "assignee", e: "" };
const SWITCHES = ["comments", "web", "edit-last", "create-if-none", "name-only", "patch", "paginate", "detach", "force", "yes", "draft", "silent"];
const api = argv[0] === "api";
const words = [];
const options = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  const m = /^(?:--([a-z-]+)|-([A-Za-z]))(?:=([\s\S]*))?$/.exec(a);
  if (!m) { words.push(a); continue; }
  let name = m[1] ?? (api && m[2] === "F" ? "field" : LONG[m[2]]) ?? m[2];
  if (m[2] === "c" && argv[1] === "view") name = "comments"; // -c is --comments on view
  const value = SWITCHES.includes(name) ? "true" : (m[3] ?? argv[++i]);
  if (value === undefined) fail(`flag needs an argument: ${a}`);
  (options[name] ??= []).push(value);
}
const one = (name) => options[name]?.at(-1);
const many = (name) => (options[name] ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
const text = (file) => readFileSync(file === "-" ? 0 : file, "utf8").replace(/\n$/, "");

const iso = () => new Date().toISOString().replace(/\.\d+Z/, "Z");
const url = (slug, x) => `https://github.com/${slug}/${x.pr ? "pull" : "issues"}/${x.number}`;
const updated = (x) => [x.createdAt, x.updatedAt, ...x.comments.map((c) => c.updatedAt ?? c.createdAt)].filter(Boolean).sort().at(-1);
const patch = (x) => { const f = join(here, "diffs", `${x.number}.patch`); return existsSync(f) ? readFileSync(f, "utf8") : ""; };
const commentUrl = (slug, x, c) => `${url(slug, x)}#issuecomment-${c.id}`;
function json(slug, x) {
  const diff = x.pr ? patch(x) : "";
  const all = {
    number: x.number, title: x.title, body: x.body, state: x.state, url: url(slug, x), createdAt: x.createdAt, updatedAt: updated(x),
    closedAt: x.closedAt ?? null, author: { login: x.author }, assignees: [], labels: x.labels.map((name) => ({ name })),
    comments: x.comments.map((c) => ({ id: `IC_${c.id}`, author: { login: c.author }, authorAssociation: ["mira", "tomas"].includes(c.author) ? "MEMBER" : "NONE", body: c.body, createdAt: c.createdAt, url: commentUrl(slug, x, c) })),
  };
  if (!x.pr) return { ...all, stateReason: x.stateReason ?? "" };
  return { ...all, isDraft: x.pr.isDraft, headRefName: x.pr.headRefName, baseRefName: "main", isCrossRepository: !["mira", "tomas"].includes(x.author),
    additions: (diff.match(/^\+(?!\+\+)/gm) ?? []).length, deletions: (diff.match(/^-(?!--)/gm) ?? []).length,
    files: [...diff.matchAll(/^diff --git a\/(\S+)/gm)].map((m) => ({ path: m[1] })), reviews: [], mergedAt: null };
}
function rest(slug, x) {
  return { number: x.number, title: x.title, body: x.body, state: x.state.toLowerCase(), html_url: url(slug, x), created_at: x.createdAt, updated_at: updated(x), user: { login: x.author },
    labels: x.labels.map((name) => ({ name })), comments: x.comments.length, ...(x.pr ? { pull_request: { html_url: url(slug, x) } } : {}) };
}
const restComment = (slug, x, c) => ({ id: c.id, body: c.body, user: { login: c.author }, created_at: c.createdAt, updated_at: c.updatedAt ?? c.createdAt, html_url: commentUrl(slug, x, c) });
function print(value) {
  const out = JSON.stringify(value);
  const jq = one("jq");
  if (!jq) return console.log(out);
  const r = spawnSync("jq", ["-r", "-c", jq], { input: out, encoding: "utf8" });
  if (r.status !== 0) fail(r.stderr?.trim() || "jq failed");
  process.stdout.write(r.stdout);
}
function fields(slug, x) {
  const all = json(slug, x);
  return Object.fromEntries(many("json").map((f) => {
    if (!(f in all)) fail(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(all).sort().join("\n  ")}`);
    return [f, all[f]];
  }));
}

// The writes, one function each: gh's commands and its api share them.
function addComment(slug, x, body) {
  if (!body?.trim()) fail("body cannot be blank");
  const c = { id: 1 + Math.max(9000, ...db.repos[slug].items.flatMap((i) => i.comments.map((k) => k.id))), author: db.login, createdAt: iso(), body };
  x.comments.push(c);
  log({ op: "comment", repo: slug, number: x.number, id: c.id, body });
  save();
  return c;
}
function editComment(slug, x, c, body) {
  c.body = body;
  c.updatedAt = iso();
  log({ op: "editComment", repo: slug, number: x.number, id: c.id, body });
  save();
}
function label(slug, x, add, remove) {
  for (const l of [...add, ...remove]) if (!db.repos[slug].labels.includes(l)) fail(`'${l}' not found`);
  x.labels = [...new Set([...x.labels.filter((l) => !remove.includes(l)), ...add])];
  x.updatedAt = iso();
  log({ op: "label", repo: slug, number: x.number, add, remove });
  save();
}
function setState(slug, x, state, reason) {
  if (state === "CLOSED" && db.repos[slug].refuseClose.includes(x.number)) fail(`GraphQL: ${db.login} does not have the correct permissions to execute \`${x.pr ? "ClosePullRequest" : "CloseIssue"}\` (${x.pr ? "closePullRequest" : "closeIssue"})`);
  x.state = state;
  x.stateReason = state === "CLOSED" ? (reason ?? "completed").toUpperCase().replace(/ /g, "_") : "";
  x.closedAt = state === "CLOSED" ? iso() : null;
  x.updatedAt = iso();
  log({ op: state === "CLOSED" ? "close" : "reopen", repo: slug, number: x.number, reason });
  save();
}
function create(slug, title, body, labels) {
  const x = { number: 1 + Math.max(0, ...db.repos[slug].items.map((i) => i.number)), title, author: db.login, state: "OPEN", createdAt: iso(), labels, body, comments: [] };
  db.repos[slug].items.push(x);
  log({ op: "create", repo: slug, number: x.number, title });
  save();
  return x;
}

const repoOf = (slug) => db.repos[slug] ?? fail(`GraphQL: Could not resolve to a Repository with the name '${slug}'. (repository)`);

function runApi() {
  const path = (words[1] ?? "").replace(/^\//, "").split("?")[0];
  const given = Object.fromEntries([...(options["raw-field"] ?? []), ...(options.field ?? [])].map((p) => {
    const at = p.indexOf("=");
    const v = p.slice(at + 1);
    return [p.slice(0, at), options.field?.includes(p) && v.startsWith("@") ? text(v.slice(1)) : v];
  }));
  if (one("input")) Object.assign(given, JSON.parse(text(one("input"))));
  const method = (one("method") ?? (Object.keys(given).length ? "POST" : "GET")).toUpperCase();
  const m = /^repos\/([^/]+\/[^/]+)\/(issues|pulls)(?:\/(comments)\/(\d+)|\/(\d+)(?:\/(comments))?)?$/.exec(path);
  if (!m) fail(`gh: Not Found (HTTP 404) (${path})`);
  const [, slug, , , commentId, number, comments] = m;
  const repo = repoOf(slug);
  if (method === "GET") log({ op: "read", argv });
  if (commentId) {
    const x = repo.items.find((i) => i.comments.some((c) => c.id === Number(commentId))) ?? fail("gh: Not Found (HTTP 404)");
    const c = x.comments.find((k) => k.id === Number(commentId));
    if (method === "PATCH") editComment(slug, x, c, given.body);
    else if (method !== "GET") fail(`gh: ${method} is not available here (HTTP 405)`);
    return print(restComment(slug, x, c));
  }
  if (!number) return method === "GET" ? print(repo.items.filter((i) => i.state === "OPEN").map((i) => rest(slug, i))) : print(rest(slug, create(slug, given.title, given.body ?? "", [])));
  const x = repo.items.find((i) => i.number === Number(number)) ?? fail("gh: Not Found (HTTP 404)");
  if (comments) return print(method === "POST" ? restComment(slug, x, addComment(slug, x, given.body)) : x.comments.map((c) => restComment(slug, x, c)));
  if (method === "PATCH" && given.state) setState(slug, x, given.state === "closed" ? "CLOSED" : "OPEN", given.state_reason);
  else if (method !== "GET") fail(`gh: ${method} is not available here (HTTP 405)`);
  print(rest(slug, x));
}

function runItems(kind, command) {
  const pr = kind === "pr";
  const target = words[2];
  const link = /github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(target ?? "");
  const slug = link?.[1] ?? one("repo")?.replace(/^(https:\/\/)?github\.com\//, "") ?? process.env.GH_REPO;
  if (!slug) fail("could not tell the repository: name it with -R OWNER/REPO");
  const repo = repoOf(slug);
  const find = () => {
    const n = Number(link?.[2] ?? String(target ?? "").replace("#", ""));
    const x = repo.items.find((i) => i.number === n && (!pr || i.pr));
    return x ?? fail(`GraphQL: Could not resolve to ${pr ? "a PullRequest" : "an issue or pull request"} with the number of ${n}. (repository.${pr ? "pullRequest" : "issue"})`);
  };
  const body = () => (one("body-file") ? text(one("body-file")) : one("body"));
  if (["list", "view", "diff", "checkout", "status"].includes(command)) log({ op: "read", argv });
  if (command === "list") {
    const state = (one("state") ?? "open").toUpperCase();
    const search = one("search") ?? "";
    const labels = [...many("label"), ...[...search.matchAll(/(?<!-)label:(?:"([^"]+)"|(\S+))/g)].map((m) => m[1] ?? m[2])];
    const without = [...search.matchAll(/-label:(?:"([^"]+)"|(\S+))/g)].map((m) => m[1] ?? m[2]);
    const found = repo.items
      .filter((x) => !!x.pr === pr && (state === "ALL" || x.state === state) && labels.every((l) => x.labels.includes(l)) && !without.some((l) => x.labels.includes(l)))
      .filter((x) => (!one("author") || x.author === one("author")) && (!/\bno:label\b/.test(search) || !x.labels.length))
      .sort((a, b) => (/sort:created-asc/.test(search) ? 1 : -1) * a.createdAt.localeCompare(b.createdAt))
      .slice(0, Number(one("limit") ?? 30));
    if (one("json")) return print(found.map((x) => fields(slug, x)));
    for (const x of found) console.log(pr ? [x.number, x.title, x.pr.headRefName, x.state, x.createdAt].join("\t") : [x.number, x.state, x.title, x.labels.join(", "), updated(x)].join("\t"));
    return;
  }
  if (command === "create" && !pr) return console.log(url(slug, create(slug, one("title") ?? fail("must provide `--title` and `--body` when not running interactively"), body() ?? "", many("label"))));
  const x = find();
  if (command === "view") {
    if (one("json")) return print(fields(slug, x));
    const comment = (c) => `author:\t${c.author}\nassociation:\t${["mira", "tomas"].includes(c.author) ? "member" : "none"}\nedited:\t${!!c.updatedAt}\nstatus:\tnone\n--\n${c.body}\n--`;
    if (one("comments")) return console.log(x.comments.map(comment).join("\n"));
    return console.log(`title:\t${x.title}\nstate:\t${x.state}\nauthor:\t${x.author}\nlabels:\t${x.labels.join(", ")}\ncomments:\t${x.comments.length}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${x.number}\n${x.pr ? `url:\t${url(slug, x)}\n` : ""}--\n${x.body}`);
  }
  if (command === "diff" && pr) return process.stdout.write(one("name-only") ? `${json(slug, x).files.map((f) => f.path).join("\n")}\n` : patch(x));
  if (command === "checkout" && pr) {
    execFileSync("git", ["fetch", "-q", "origin", `refs/pull/${x.number}/head`], { stdio: "inherit" });
    return void execFileSync("git", ["checkout", "-q", "-B", x.pr.headRefName, "FETCH_HEAD"], { stdio: "inherit" });
  }
  if (command === "comment") {
    const last = x.comments.filter((c) => c.author === db.login).at(-1);
    if (one("edit-last") && !last && !one("create-if-none")) fail("no comments found for current user");
    if (one("edit-last") && last) editComment(slug, x, last, body());
    return console.log(commentUrl(slug, x, one("edit-last") && last ? last : addComment(slug, x, body())));
  }
  if (command === "edit") {
    label(slug, x, many("add-label"), many("remove-label"));
    return console.log(url(slug, x));
  }
  if (command === "close" || command === "reopen") {
    const [now, word] = command === "close" ? ["CLOSED", "Closed"] : ["OPEN", "Reopened"];
    const name = `${pr ? "Pull request" : "Issue"} ${slug}#${x.number} (${x.title})`;
    if (x.state === now) return console.error(`! ${name} is already ${now.toLowerCase()}`);
    if (one("comment")) addComment(slug, x, one("comment"));
    setState(slug, x, now, one("reason"));
    return console.error(`✓ ${word} ${name}`);
  }
  fail(`unknown command "${command}" for "gh ${kind}"`);
}

if (argv[0] === "--version") console.log("gh version 2.62.0 (2024-11-14)");
else if (words[0] === "auth" && words[1] === "status") console.log(`github.com\n  ✓ Logged in to github.com account ${db.login} (GH_TOKEN)`);
else if (words[0] === "label" && words[1] === "list") {
  log({ op: "read", argv });
  const labels = repoOf(one("repo") ?? fail("could not tell the repository: name it with -R OWNER/REPO")).labels;
  if (one("json")) print(labels.map((name) => ({ name })));
  else console.log(labels.map((l) => `${l}\t\t`).join("\n"));
} else if (api) runApi();
else if (words[0] === "issue" || words[0] === "pr") runItems(words[0], words[1]);
else fail(`unknown command "${argv[0] ?? ""}" for "gh"`);

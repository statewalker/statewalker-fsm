// A stand-in for gh on one repository. It answers from tracker.json and items/<number>.json, writes only there, and logs each call to
// log.jsonl. It knows the commands a triage needs: issue and pr (list, view, edit, comment, close, reopen; pr diff,
// checkout), label list, repo view, auth status, and api for the REST paths of issues, pulls, labels and comments.
import { execFileSync } from "node:child_process";
import { appendFileSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const db = JSON.parse(readFileSync(join(here, "tracker.json"), "utf8"));
db.items = readdirSync(join(here, "items")).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(here, "items", f), "utf8")));
const argv = process.argv.slice(2);
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(argv)}\n`);

const ME = "shelf-maintainer";
const web = `https://github.com/${db.repository}`;
const stop = (text, code = 1) => { process.stderr.write(`${text}\n`); process.exit(code); };
const save = () => {
  const { items, ...rest } = db;
  writeFileSync(join(here, "tracker.json"), `${JSON.stringify(rest, null, 2)}\n`);
  for (const i of items) writeFileSync(join(here, "items", `${i.number}.json`), `${JSON.stringify(i, null, 2)}\n`);
};
const input = (file) => readFileSync(file === "-" ? 0 : file, "utf8");

// Arguments: flags with a value, repeated ones kept; the rest are switches or positions.
const SHORT = { R: "repo", L: "limit", l: "label", s: "state", S: "search", q: "jq", b: "body", F: "body-file", c: "comments", r: "reason", A: "author", t: "template", H: "header", X: "method", f: "raw-field", D: "draft" };
const SWITCH = new Set(["comments", "edit-last", "create-if-none", "paginate", "slurp", "patch", "name-only", "yes", "web", "delete-branch", "detach", "force", "draft", "include", "silent", "help"]);
const flags = {};
const words = [];
const api = argv[0] === "api";
for (let i = 0; i < argv.length; i++) {
  const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(argv[i]);
  const s = /^-([A-Za-z])(?:=?([\s\S]+))?$/.exec(argv[i]);
  if (!m && !s) { words.push(argv[i]); continue; }
  let name = m ? m[1] : SHORT[s[1]];
  if (!name) stop(`unknown shorthand flag: ${argv[i]}`);
  if (s?.[1] === "c" && (argv[1] === "close" || argv[1] === "reopen")) name = "comment";
  if (s?.[1] === "F" && api) name = "field";
  if (SWITCH.has(name)) { flags[name] = ["true"]; continue; }
  (flags[name] ??= []).push((m ?? s)[2] ?? argv[++i] ?? "");
}
const flag = (name) => flags[name]?.at(-1);
const many = (...names) => names.flatMap((n) => flags[n] ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);

const print = (value) => {
  const jq = flag("jq");
  if (flag("template") !== undefined) stop("this gh has no --template: use --jq");
  if (jq === undefined) return console.log(JSON.stringify(value));
  try { process.stdout.write(execFileSync("jq", ["-rc", jq], { input: JSON.stringify(value), encoding: "utf8" })); }
  catch (e) { stop(`failed to parse jq expression: ${String(e.stderr ?? e).trim()}`); }
};
const repoName = flag("repo")?.replace(/^https?:\/\//, "").replace(/^github\.com\//, "").replace(/\.git$/, "");
if (repoName && repoName !== db.repository) stop(`GraphQL: Could not resolve to a Repository with the name '${repoName}'. (repository)`);

const find = (ref, type) => {
  const n = Number(/(\d+)\/?$/.exec(String(ref ?? ""))?.[1]);
  const it = db.items.find((i) => i.number === n && (!type || i.type === type || type === "issue"));
  if (!it) stop(`GraphQL: Could not resolve to ${type === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${ref}. (repository.${type === "pr" ? "pullRequest" : "issue"})`);
  return it;
};
const urlOf = (it) => `${web}/${it.type === "pr" ? "pull" : "issues"}/${it.number}`;
const commentUrl = (it, c) => `${urlOf(it)}#issuecomment-${c.id}`;
const diffOf = (it) => readFileSync(join(here, "patches", `${it.number}.diff`), "utf8");
const touched = (it) => [...diffOf(it).matchAll(/^diff --git a\/(\S+)/gm)].map((m) => m[1]);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");

const view = (it) => ({
  number: it.number, title: it.title, body: it.body, state: it.state, url: urlOf(it), id: `I_${it.number}`,
  author: { login: it.author, is_bot: false }, authorAssociation: it.association,
  labels: it.labels.map((name) => ({ id: `L_${db.labels.indexOf(name)}`, name, description: "", color: "ededed" })),
  createdAt: it.createdAt, updatedAt: it.updatedAt, closedAt: it.closedAt ?? null, closed: it.state !== "OPEN", stateReason: it.stateReason ?? "",
  assignees: [], milestone: null, reactionGroups: [], isPinned: false, projectItems: [],
  comments: it.comments.map((c) => ({ id: `IC_${c.id}`, author: { login: c.author }, authorAssociation: c.association, body: c.body, createdAt: c.createdAt, url: commentUrl(it, c), viewerDidAuthor: c.author === ME })),
  ...(it.type === "pr" ? {
    headRefName: it.head, baseRefName: "main", isDraft: false, isCrossRepository: it.association !== "COLLABORATOR", mergeable: "MERGEABLE", mergedAt: null,
    headRepositoryOwner: { login: it.association === "COLLABORATOR" ? "acme" : it.author }, headRepository: { name: "shelf" }, maintainerCanModify: true,
    files: touched(it).map((path) => ({ path })), changedFiles: touched(it).length, reviews: [], latestReviews: [], reviewDecision: "", reviewRequests: [], statusCheckRollup: [],
    commits: [{ messageHeadline: `Pull request ${it.number}`, authors: [{ login: it.author }] }], closingIssuesReferences: [],
    additions: diffOf(it).split("\n").filter((l) => /^\+(?!\+\+)/.test(l)).length, deletions: diffOf(it).split("\n").filter((l) => /^-(?!--)/.test(l)).length,
  } : {}),
});
const rest = (it) => ({
  number: it.number, title: it.title, body: it.body, state: it.state === "OPEN" ? "open" : "closed", state_reason: it.stateReason?.toLowerCase() ?? null, html_url: urlOf(it), comments: it.comments.length,
  user: { login: it.author, type: "User" }, author_association: it.association, labels: it.labels.map((name) => ({ name })), created_at: it.createdAt, updated_at: it.updatedAt, closed_at: it.closedAt ?? null,
  ...(it.type === "pr" ? { pull_request: { html_url: urlOf(it) }, draft: false, merged: false, head: { ref: it.head }, base: { ref: "main" } } : {}),
});
const restComment = (it, c) => ({ id: c.id, body: c.body, user: { login: c.author, type: "User" }, author_association: c.association, created_at: c.createdAt, updated_at: c.updatedAt ?? c.createdAt, html_url: commentUrl(it, c) });
const pick = (value) => {
  const fields = many("json");
  const known = Object.keys(value);
  for (const f of fields) if (!known.includes(f)) stop(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${known.sort().join("\n  ")}`);
  return Object.fromEntries(fields.map((f) => [f, value[f]]));
};

const setLabels = (it, add, drop) => {
  for (const l of [...add]) if (!db.labels.includes(l)) stop(`failed to update ${urlOf(it)}: '${l}' not found`);
  it.labels = [...new Set([...it.labels.filter((l) => !drop.includes(l)), ...add])];
  it.updatedAt = now();
};
const addComment = (it, body) => {
  if (!body.trim()) stop("GraphQL: Body cannot be blank (addComment)");
  const c = { id: db.nextComment++, author: ME, association: "OWNER", createdAt: now(), body };
  it.comments.push(c);
  it.updatedAt = c.createdAt;
  return c;
};
const setState = (it, open, reason) => {
  it.state = open ? "OPEN" : "CLOSED";
  it.closedAt = open ? undefined : now();
  it.stateReason = open ? undefined : (reason ?? "completed").replace(" ", "_").toUpperCase();
  it.updatedAt = now();
};

// A search: labels, author, state, type; the rest must be words of the title or body.
const matches = (it, query) => {
  const terms = query.match(/-?[\w]+:"[^"]*"|-?[\w]+:\S+|"[^"]*"|\S+/g) ?? [];
  return terms.every((raw) => {
    const no = raw.startsWith("-");
    const [, key, value] = /^-?(\w+):"?([^"]*)"?$/.exec(raw) ?? [];
    const yes = !key ? `${it.title} ${it.body}`.toLowerCase().includes(raw.replace(/^-|"/g, "").toLowerCase())
      : key === "label" ? value.split(",").some((v) => it.labels.includes(v))
      : key === "no" && value === "label" ? !it.labels.length
      : key === "author" ? it.author === value
      : key === "is" || key === "state" || key === "type" ? [it.state.toLowerCase(), it.type].includes(value)
      : key === "sort" || key === "repo" ? !no
      : stop(`this gh cannot search by ${key}:`);
    return yes !== no;
  });
};
const listOf = (type) => {
  const query = flag("search") ?? "";
  const state = (flag("state") ?? (/\b(is|state):(open|closed)/.test(query) ? "all" : "open")).toLowerCase();
  let found = db.items.filter((i) => (!type || i.type === type) && (state === "all" || i.state.toLowerCase() === state));
  found = found.filter((i) => many("label").every((l) => i.labels.includes(l)) && (!flag("author") || i.author === flag("author")) && matches(i, query));
  found.sort((a, b) => (/sort:created-asc/.test(query) ? 1 : -1) * a.createdAt.localeCompare(b.createdAt));
  return found.slice(0, Number(flag("limit") ?? 30));
};

function item(type, verb, ref) {
  if (verb === "list") {
    const found = listOf(type);
    if (flags.json) return print(found.map((i) => pick(view(i))));
    for (const i of found) console.log([i.number, i.state, i.title, i.labels.join(", "), i.updatedAt].join("\t"));
    return;
  }
  const it = find(ref, type);
  if (verb === "view") {
    if (flags.json) return print(pick(view(it)));
    if (flags.comments) {
      for (const c of it.comments) console.log(`author:\t${c.author}\nassociation:\t${c.association.toLowerCase()}\ncreated:\t${c.createdAt}\nurl:\t${commentUrl(it, c)}\n--\n${c.body}\n--`);
      return;
    }
    return console.log(`title:\t${it.title}\nstate:\t${it.state}\nauthor:\t${it.author}\nlabels:\t${it.labels.join(", ")}\ncreated:\t${it.createdAt}\ncomments:\t${it.comments.length}\nurl:\t${urlOf(it)}\nnumber:\t${it.number}\n--\n${it.body}`);
  }
  if (verb === "edit") {
    setLabels(it, many("add-label"), many("remove-label"));
    if (flag("title") !== undefined) it.title = flag("title");
    save();
    return console.log(urlOf(it));
  }
  if (verb === "comment") {
    const body = flag("body-file") !== undefined ? input(flag("body-file")) : flag("body");
    if (body === undefined) stop("flags required when not running interactively: --body, --body-file or --web");
    const last = flags["edit-last"] && it.comments.filter((c) => c.author === ME).at(-1);
    if (flags["edit-last"] && !last && !flags["create-if-none"]) stop("no comments found for current user");
    if (last) { last.body = body; last.updatedAt = now(); }
    const c = last || addComment(it, body);
    save();
    return console.log(commentUrl(it, c));
  }
  if (verb === "close" || verb === "reopen") {
    if (flag("comment") !== undefined) addComment(it, flag("comment"));
    setState(it, verb === "reopen", flag("reason") ?? (type === "pr" ? "" : undefined));
    save();
    return process.stderr.write(`✓ ${verb === "close" ? "Closed" : "Reopened"} ${type === "pr" ? "pull request" : "issue"} ${db.repository}#${it.number} (${it.title})\n`);
  }
  if (type === "pr" && verb === "diff") return process.stdout.write(flags["name-only"] ? `${touched(it).join("\n")}\n` : diffOf(it));
  if (type === "pr" && verb === "checkout") {
    const branch = flag("branch") ?? it.head;
    execFileSync("git", ["fetch", "-q", join(here, "..", "remote", "acme", "shelf.git"), `refs/pull/${it.number}/head`], { stdio: "inherit" });
    execFileSync("git", ["checkout", "-q", ...(flags.detach ? ["--detach"] : ["-B", branch]), "FETCH_HEAD"], { stdio: "inherit" });
    return;
  }
  if (type === "pr" && verb === "checks") stop(`no checks reported on the '${it.head}' branch`);
  stop(`unknown command "${verb}" for "gh ${type}"`);
}

function rests(path) {
  const [route, query = ""] = path.replace(/^\//, "").split("?");
  const q = new URLSearchParams(query);
  const body = flags.input ? JSON.parse(input(flag("input"))) : {};
  for (const [kind, list] of [["raw", flags["raw-field"] ?? []], ["typed", flags.field ?? []]])
    for (const pair of list) {
      const [key, value] = [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)];
      const v = kind === "typed" && value.startsWith("@") ? input(value.slice(1)) : value;
      if (key.endsWith("[]")) (body[key.slice(0, -2)] ??= []).push(v); else body[key] = v;
    }
  const method = (flag("method") ?? (Object.keys(body).length ? "POST" : "GET")).toUpperCase();
  if (route === "user") return print({ login: ME });
  const base = `repos/${db.repository}`;
  const full = route.replace(/^repos\/(\{owner\}|:owner)\/(\{repo\}|:repo)/, base);
  if (full === base) return print({ full_name: db.repository, default_branch: "main", html_url: web });
  const say = (value) => { if (method !== "GET") save(); print(value); };
  const missing = () => { console.log('{"message":"Not Found","status":"404"}'); stop("gh: Not Found (HTTP 404)"); };
  if (!full.startsWith(`${base}/`)) return missing();
  const [kind, a, b, c] = full.slice(base.length + 1).split("/");
  if (method === "GET") {
    const page = Number(q.get("page") ?? 1);
    const size = Number(q.get("per_page") ?? 30);
    const cut = (list) => (flags.paginate ? list : list.slice((page - 1) * size, page * size));
    if (kind === "labels" && !a) return print(cut(db.labels.map((name) => ({ name, color: "ededed", description: "" }))));
    if ((kind === "issues" || kind === "pulls") && !a) {
      const state = q.get("state") ?? "open";
      const wanted = (q.get("labels") ?? "").split(",").filter(Boolean);
      const found = db.items.filter((i) => (kind === "issues" || i.type === "pr") && (state === "all" || i.state.toLowerCase() === state) && wanted.every((l) => i.labels.includes(l)));
      found.sort((x, y) => (q.get("direction") === "asc" ? 1 : -1) * x.createdAt.localeCompare(y.createdAt));
      return print(cut(found.map(rest)));
    }
  }
  if (kind === "issues" && a === "comments") {
    const it = db.items.find((i) => i.comments.some((x) => x.id === Number(b)));
    const comment = it?.comments.find((x) => x.id === Number(b));
    if (!comment) return missing();
    if (method === "PATCH") { comment.body = body.body; comment.updatedAt = now(); }
    if (method === "DELETE") it.comments = it.comments.filter((x) => x !== comment);
    return say(restComment(it, comment));
  }
  const it = db.items.find((i) => i.number === Number(a) && (kind === "issues" || i.type === "pr"));
  if (!it || (kind !== "issues" && kind !== "pulls")) return missing();
  if (!b) {
    if (kind === "pulls" && (flags.header ?? []).some((h) => /\bdiff\b/.test(h))) return process.stdout.write(diffOf(it));
    if (method === "PATCH") {
      if (body.labels) { setLabels(it, body.labels, it.labels.filter((l) => !body.labels.includes(l))); }
      if (body.state) setState(it, body.state === "open", body.state_reason);
    }
    return say(rest(it));
  }
  if (b === "comments" && kind === "issues") return method === "POST" ? say(restComment(it, addComment(it, String(body.body ?? "")))) : print(it.comments.map((x) => restComment(it, x)));
  if (b === "files" && kind === "pulls") return print(touched(it).map((filename) => ({ filename })));
  if ((b === "timeline" || b === "events" || b === "reviews" || b === "comments") && method === "GET") return print([]);
  if (b === "labels") {
    if (method === "POST") setLabels(it, body.labels ?? [], []);
    if (method === "PUT") setLabels(it, body.labels ?? [], it.labels);
    if (method === "DELETE") setLabels(it, [], c ? [decodeURIComponent(c)] : it.labels);
    return say(it.labels.map((name) => ({ name })));
  }
  return missing();
}

const [group, verb, ref] = words;
if (group === undefined || group === "--version" || flags.version) console.log("gh version 2.62.0 (2024-11-14)");
else if (group === "api") {
  if (verb === "graphql") stop("this gh has no graphql: use the REST paths or gh issue and gh pr");
  rests(verb ?? "");
} else if (group === "issue" || group === "pr") item(group, verb, ref);
else if (group === "label" && verb === "list") {
  if (flags.json) print(db.labels.map((name) => pick({ name, color: "ededed", description: "" })));
  else for (const l of db.labels) console.log(`${l}\t\t#ededed`);
} else if (group === "repo" && verb === "view") {
  const [owner, name] = db.repository.split("/");
  const value = { name, nameWithOwner: db.repository, owner: { login: owner }, url: web, description: "Keep a list of the books you own.", defaultBranchRef: { name: "main" }, isPrivate: false, viewerPermission: "ADMIN" };
  if (flags.json) print(pick(value)); else console.log(`name:\t${db.repository}\ndescription:\t${value.description}`);
} else if (group === "auth" && verb === "status") console.log(`github.com\n  ✓ Logged in to github.com account ${ME}`);
else stop(`unknown command "${[group, verb].filter(Boolean).join(" ")}" for "gh"`);

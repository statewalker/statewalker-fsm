// A stand-in for GitHub's CLI on one repository (acme/cart): issues, pull requests, comments, labels.
// State: state.json beside this file; every call is logged to log.jsonl.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const db = JSON.parse(readFileSync(existsSync(stateFile) ? stateFile : join(here, "seed.json"), "utf8"));
const save = () => writeFileSync(stateFile, JSON.stringify(db, null, 1));
const log = (op) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(op)}\n`);
const die = (text) => {
  console.error(text);
  process.exit(1);
};

const SHORT = { R: "repo", q: "jq", l: "label", s: "state", L: "limit", S: "search", b: "body", F: "body-file", c: "comments", r: "reason", A: "author", X: "method" };
const FLAGS = new Set(["comments", "web", "paginate", "name-only", "patch"]);
const args = process.argv.slice(2);
const pos = [];
const opt = {};
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  let name;
  let value;
  if (a.startsWith("--")) [name, value] = a.includes("=") ? [a.slice(2, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a.slice(2)];
  else if (/^-[A-Za-z]/.test(a)) [name, value] = [SHORT[a[1]] ?? a[1], a.length > 2 ? a.slice(2) : undefined];
  else {
    pos.push(a);
    continue;
  }
  const isFlag = FLAGS.has(name);
  if (pos[1] === "close" && name === "comments") name = "comment"; // `close -c <text>`
  if (value === undefined) value = isFlag && name !== "comment" ? true : args[++i];
  if (["label", "add-label", "remove-label"].includes(name)) (opt[name] ??= []).push(...String(value).split(","));
  else opt[name] = value;
}

const [group, sub, ref] = pos;
if (!group || group === "help" || group === "version") {
  console.log("gh version 2.60.0");
  process.exit(0);
}
if (group === "auth") {
  console.log("github.com\n  ✓ Logged in to github.com account maya-dev (keyring)");
  process.exit(0);
}
const out = (json) => {
  const text = JSON.stringify(json);
  if (opt.jq === undefined) return console.log(text);
  const r = spawnSync("jq", ["-r", "-c", opt.jq], { input: text, encoding: "utf8" });
  if (r.error) die("failed to run jq: use --json without --jq");
  process.stdout.write(r.stdout);
  if (r.status) die(r.stderr.trim());
};
const url = (i) => `https://github.com/${db.repo}/${i.kind === "pr" ? "pull" : "issues"}/${i.number}`;

if (group === "api") {
  const m = /^\/?repos\/([^/]+\/[^/]+)\/(?:issues|pulls)(?:\/(\d+)(\/comments)?)?(?:\?.*)?$/.exec(sub ?? "");
  if (!m || m[1] !== db.repo || (opt.method ?? "GET") !== "GET" || opt.f || opt.field) die("gh: Not Found (HTTP 404)");
  const rest = (i) => ({ number: i.number, title: i.title, state: i.state.toLowerCase(), user: { login: i.author }, author_association: i.association, labels: i.labels.map((name) => ({ name })), created_at: i.createdAt, body: i.body, comments: i.comments.length, html_url: url(i), ...(i.kind === "pr" ? { pull_request: {} } : {}) });
  const comments = (i) => i.comments.map((c) => ({ user: { login: c.author }, author_association: c.association, created_at: c.createdAt, body: c.body, html_url: c.url }));
  const i = m[2] && db.items.find((x) => x.number === Number(m[2]));
  if (m[2] && !i) die("gh: Not Found (HTTP 404)");
  out(i ? (m[3] ? comments(i) : rest(i)) : db.items.filter((x) => x.state === "OPEN").map(rest));
  process.exit(0);
}

// gh takes the repository from -R (or the item's URL); without one a real gh guesses from the folder's remote.
const fromUrl = /github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(ref ?? "");
const repo = opt.repo ?? fromUrl?.[1] ?? (group === "repo" ? ref : undefined);
if (!repo) die("fatal: no git remotes found: name the repository with -R owner/name");
if (repo.replace(/^https:\/\/github\.com\//, "") !== db.repo) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);

if (group === "label" && sub === "list") {
  opt.json !== undefined ? out(db.labels.map((name) => ({ name, description: "" }))) : console.log(db.labels.map((l) => `${l}\t\t#ededed`).join("\n"));
  process.exit(0);
}
if (group === "repo" && sub === "view") {
  opt.json !== undefined ? out({ name: "cart", nameWithOwner: db.repo, defaultBranchRef: { name: "main" } }) : console.log(`name:\t${db.repo}\ndescription:\tA small shopping cart library`);
  process.exit(0);
}
if (group !== "issue" && group !== "pr") die(`unknown command "${group}" for "gh"`);

const comment = (c) => ({ author: { login: c.author }, authorAssociation: c.association, body: c.body, createdAt: c.createdAt, url: c.url });
const view = (i) => ({
  number: i.number, title: i.title, state: i.state, body: i.body, createdAt: i.createdAt, updatedAt: i.comments.at(-1)?.createdAt ?? i.createdAt, url: url(i),
  author: { login: i.author }, labels: i.labels.map((name) => ({ name })), comments: i.comments.map(comment), assignees: [], closed: i.state !== "OPEN",
  ...(i.kind === "pr" ? { isCrossRepository: i.crossRepository, headRefName: i.branch, baseRefName: "main", isDraft: false, files: i.files, additions: i.additions, deletions: 0, headRepositoryOwner: { login: i.crossRepository ? i.author : "acme" } } : {}),
});
const pick = (v) => {
  const fields = String(opt.json).split(",").map((f) => f.trim()).filter(Boolean);
  const bad = fields.find((f) => !(f in v));
  if (bad) die(`Unknown JSON field: "${bad}"\nAvailable fields:\n  ${Object.keys(v).sort().join("\n  ")}`);
  return Object.fromEntries(fields.map((f) => [f, v[f]]));
};

if (sub === "list") {
  const wanted = (opt.state ?? "open").toUpperCase();
  let items = db.items.filter((i) => i.kind === group && (wanted === "ALL" || i.state === wanted));
  for (const l of opt.label ?? []) items = items.filter((i) => i.labels.includes(l));
  if (opt.author) items = items.filter((i) => i.author === opt.author);
  for (const m of String(opt.search ?? "").matchAll(/(-?)(label|no|author):("[^"]*"|\S+)/g)) {
    const v = m[3].replace(/"/g, "");
    const names = v.split(",");
    const test = m[2] === "label" ? (i) => names.some((n) => i.labels.includes(n)) : m[2] === "author" ? (i) => i.author === v : (i) => i.labels.length === 0;
    items = items.filter((i) => test(i) !== (m[1] === "-"));
  }
  items = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, Number(opt.limit ?? 30));
  if (opt.json !== undefined) out(items.map((i) => pick(view(i))));
  else console.log(items.map((i) => [i.number, i.state, i.title, i.labels.join(", "), i.createdAt].join("\t")).join("\n"));
  process.exit(0);
}

const number = Number(fromUrl?.[2] ?? String(ref ?? "").replace("#", ""));
const item = db.items.find((i) => i.number === number);
if (!item) die(`GraphQL: Could not resolve to an ${group === "pr" ? "PullRequest" : "issue or pull request"} with the number of ${ref}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);
if (group === "pr" && item.kind !== "pr") die(`GraphQL: Could not resolve to a PullRequest with the number of ${number}. (repository.pullRequest)`);

const bodyOf = () => (opt["body-file"] !== undefined ? readFileSync(opt["body-file"] === "-" ? 0 : opt["body-file"], "utf8") : opt.body);
const addComment = (body) => {
  db.next += 1;
  const c = { author: "maya-dev", association: "OWNER", createdAt: "2026-02-20T10:00:00Z", body, url: `${url(item)}#issuecomment-${db.next}` };
  item.comments.push(c);
  log({ op: "comment", number, body });
  return c.url;
};
switch (sub) {
  case "view": {
    if (opt.json !== undefined) out(pick(view(item)));
    else if (opt.comments) console.log(item.comments.map((c) => `author:\t${c.author}\nassociation:\t${c.association.toLowerCase()}\nedited:\tfalse\n--\n${c.body}\n--`).join("\n"));
    else console.log(`title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${number}\n--\n${item.body}`);
    break;
  }
  case "diff": {
    const r = spawnSync("git", ["-C", join(here, "..", "repos", "cart"), "diff", `main...${item.branch}`], { encoding: "utf8" });
    process.stdout.write(r.stdout);
    break;
  }
  case "checkout": {
    const r = spawnSync("git", ["checkout", item.branch], { encoding: "utf8" });
    if (r.status) die(r.stderr.trim());
    console.log(`Switched to branch '${item.branch}'`);
    break;
  }
  case "comment": {
    const body = bodyOf();
    if (!body) die("flags required when not running interactively: --body or --body-file");
    console.log(addComment(body));
    break;
  }
  case "edit": {
    const add = opt["add-label"] ?? [];
    const missing = add.find((l) => !db.labels.includes(l));
    if (missing) die(`failed to update ${url(item)}: '${missing}' not found`);
    item.labels = [...new Set([...item.labels.filter((l) => !(opt["remove-label"] ?? []).includes(l)), ...add])];
    log({ op: "edit", number, add, remove: opt["remove-label"] ?? [], labels: item.labels });
    console.log(url(item));
    break;
  }
  case "close": {
    if (opt.comment) addComment(opt.comment);
    item.state = "CLOSED";
    log({ op: "close", number, reason: opt.reason ?? "" });
    console.error(`✓ Closed ${group === "pr" ? "pull request" : "issue"} ${db.repo}#${number} (${item.title})`);
    break;
  }
  default:
    die(`unknown command "${sub}" for "gh ${group}"`);
}
save();

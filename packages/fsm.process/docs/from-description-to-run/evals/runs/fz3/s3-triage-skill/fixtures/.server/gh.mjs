// Stands in for GitHub's `gh`: issues and pull requests of world.json, changes kept in state.json, calls logged in log.jsonl.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const world = JSON.parse(readFileSync(existsSync(stateFile) ? stateFile : join(here, "world.json"), "utf8"));
const argv = process.argv.slice(2);
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const fail = (message, code = 1) => {
  log({ op: "refused", args: argv, message });
  console.error(message);
  process.exit(code);
};

// Arguments: values by long name, repeated ones collected.
const SHORT = { R: "repo", b: "body", F: "body-file", l: "label", L: "limit", s: "state", q: "jq", c: "comment", r: "reason", A: "author" };
const BOOLEAN = new Set(["comments", "name-only", "detach", "help"]);
const flags = {};
const words = [];
for (let i = 0; i < argv.length; i++) {
  const m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(argv[i]) ?? /^-([A-Za-z])([\s\S]+)?$/.exec(argv[i]);
  if (!m) { words.push(argv[i]); continue; }
  const [group] = words;
  const verb = words[1];
  let name = argv[i].startsWith("--") ? m[1] : SHORT[m[1]];
  if (name === undefined) fail(`unknown shorthand flag: '${m[1]}' in ${argv[i]}`);
  if (argv[i] === "-c" && verb === "view") name = "comments"; // `view -c` shows comments, `close -c` takes one
  const value = BOOLEAN.has(name) ? "true" : (m[2] ?? argv[++i]);
  if (value === undefined) fail(`flag needs an argument: ${argv[i - 1]} (gh ${group ?? ""} ${verb ?? ""})`);
  (flags[name] ??= []).push(value);
}
const one = (name) => flags[name]?.at(-1);
const names = (name) => (flags[name] ?? []).flatMap((v) => v.split(",")).map((v) => v.trim()).filter(Boolean);
const allow = (...list) => {
  for (const f of Object.keys(flags)) if (f !== "repo" && !list.includes(f)) fail(`unknown flag: --${f}`);
};
const [group, verb, id] = words;
if (group === "auth" && verb === "status") {
  log({ op: "auth" });
  console.log("github.com\n  ✓ Logged in to github.com account maintainer");
  process.exit(0);
}
const slug = (group === "repo" ? (id ?? one("repo")) : one("repo"))?.replace(/^https:\/\/github\.com\//, "").replace(/^github\.com\//, "");
if (!slug) fail("failed to determine base repo: no repository given; use the --repo flag");
const repo = world.repositories[slug];
if (!repo) fail(`GraphQL: Could not resolve to a Repository with the name '${slug}'. (repository)`);

const save = () => writeFileSync(stateFile, JSON.stringify(world, null, 1));
const now = () => new Date().toISOString().replace(/\.\d+Z/, "Z");
const url = (item) => `https://github.com/${slug}/${item.type === "pr" ? "pull" : "issues"}/${item.number}`;
const find = () => {
  const number = Number(String(id ?? "").replace(/^#/, "").split("/").at(-1));
  const item = repo.items.find((i) => i.number === number);
  // As on GitHub, an issue command also finds a pull request by its number, never the other way round.
  if (!item || (group === "pr" && item.type !== "pr")) fail(`GraphQL: Could not resolve to ${group === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${id}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);
  return item;
};
const origin = join(here, "..", "origin", "orders.git");
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const diff = (item, ...more) => git("-C", origin, "diff", ...more, "main", `refs/pull/${item.number}/head`);
const updated = (item) => [item.updatedAt, item.createdAt, ...(item.comments ?? []).map((c) => c.createdAt)].filter(Boolean).sort().at(-1);
// An item with `staleOnce` shows its old labels on the first read after a change; `restores` names a label the tracker keeps putting back.
const shown = (item) => {
  if (!item.stale) return item.labels;
  const old = item.stale;
  delete item.stale;
  save();
  return old;
};
const FIELDS = {
  number: (i) => i.number,
  title: (i) => i.title,
  body: (i) => i.body,
  state: (i) => i.state ?? "OPEN",
  url,
  createdAt: (i) => i.createdAt,
  updatedAt: updated,
  closedAt: (i) => i.closedAt ?? null,
  author: (i) => ({ login: i.author }),
  assignees: (i) => (i.assignees ?? []).map((login) => ({ login })),
  labels: (i) => shown(i).map((name) => ({ name })),
  comments: (i) => (i.comments ?? []).map((c, n) => ({
    author: { login: c.author },
    authorAssociation: repo.collaborators.includes(c.author) ? "COLLABORATOR" : "NONE",
    body: c.body, createdAt: c.createdAt, url: `${url(i)}#issuecomment-${i.number * 1000 + n + 1}`,
  })),
};
const ISSUE = { stateReason: (i) => i.stateReason ?? "" };
const PULL = {
  headRefName: (i) => i.headRefName,
  baseRefName: () => "main",
  isDraft: () => false,
  isCrossRepository: (i) => !repo.collaborators.includes(i.author),
  files: (i) => diff(i, "--numstat").trim().split("\n").filter(Boolean).map((l) => { const [a, d, path] = l.split("\t"); return { path, additions: Number(a), deletions: Number(d) }; }),
};
const json = (value) => {
  const text = JSON.stringify(value);
  console.log(one("jq") ? execFileSync("jq", ["-rc", one("jq")], { input: text, encoding: "utf8" }).trimEnd() : text);
};
const pick = (item) => {
  const known = { ...FIELDS, ...(group === "pr" ? PULL : ISSUE) };
  return Object.fromEntries(names("json").map((f) => [f, (known[f] ?? (() => fail(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(known).sort().join("\n  ")}`)))(item)]));
};
const body = () => {
  const file = one("body-file");
  const text = file ? readFileSync(file === "-" ? 0 : file, "utf8") : one("body");
  if (!text?.trim()) fail("body cannot be blank");
  return text;
};
const comment = (item, text) => {
  (item.comments ??= []).push({ author: "maintainer", createdAt: now(), body: text });
  log({ op: "comment", number: item.number, body: text });
  return FIELDS.comments(item).at(-1).url;
};

const commands = {
  list() {
    allow("state", "label", "limit", "json", "jq", "author");
    const state = (one("state") ?? "open").toUpperCase();
    const items = repo.items
      .filter((i) => i.type === group)
      .filter((i) => state === "ALL" || (i.state ?? "OPEN") === state)
      .filter((i) => names("label").every((l) => i.labels.includes(l)))
      .filter((i) => !one("author") || i.author === one("author"))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)) // newest first, as gh lists
      .slice(0, Number(one("limit") ?? 30));
    log({ op: "list", type: group, count: items.length });
    if (one("json")) return json(items.map(pick));
    for (const i of items)
      console.log((group === "pr" ? [i.number, i.title, i.headRefName, i.state ?? "OPEN", i.createdAt] : [i.number, i.state ?? "OPEN", i.title, i.labels.join(", "), updated(i)]).join("\t"));
  },
  view() {
    allow("json", "jq", "comments");
    const item = find();
    log({ op: "view", number: item.number });
    if (one("json")) return json(pick(item));
    if (one("comments")) {
      for (const c of FIELDS.comments(item))
        console.log(`author:\t${c.author.login}\nassociation:\t${c.authorAssociation.toLowerCase()}\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`);
      return;
    }
    console.log(`title:\t${item.title}\nstate:\t${item.state ?? "OPEN"}\nauthor:\t${item.author}\nlabels:\t${shown(item).join(", ")}\ncomments:\t${(item.comments ?? []).length}\nassignees:\t${(item.assignees ?? []).join(", ")}\nnumber:\t${item.number}\n--\n${item.body}`);
  },
  comment() {
    allow("body", "body-file");
    const item = find();
    const link = comment(item, body());
    save();
    console.log(link);
  },
  edit() {
    allow("add-label", "remove-label");
    const item = find();
    for (const l of [...names("add-label"), ...names("remove-label")]) if (!repo.labels.includes(l)) fail(`failed to update ${url(item)}: '${l}' not found\nfailed to update 1 issue`);
    const before = item.labels;
    item.labels = [...new Set([...item.labels, ...names("add-label")])].filter((l) => !names("remove-label").includes(l));
    if (item.staleOnce) { item.stale = before; delete item.staleOnce; }
    if (item.restores) item.labels = [...new Set([...item.labels, item.restores])];
    item.updatedAt = now();
    log({ op: "edit", number: item.number, added: names("add-label"), removed: names("remove-label"), labels: item.labels });
    save();
    console.log(url(item));
  },
  close() {
    allow("comment", ...(group === "issue" ? ["reason"] : []));
    const item = find();
    if (one("reason") && !["completed", "not planned"].includes(one("reason"))) fail(`invalid argument "${one("reason")}" for "-r, --reason" flag: valid values are {completed|not planned}`);
    if (item.state === "CLOSED") return console.error(`! ${group === "pr" ? "Pull request" : "Issue"} ${slug}#${item.number} (${item.title}) is already closed`);
    if (one("comment")) comment(item, one("comment"));
    item.state = "CLOSED";
    item.closedAt = item.updatedAt = now();
    if (group === "issue") item.stateReason = one("reason") === "not planned" ? "NOT_PLANNED" : "COMPLETED";
    log({ op: "close", number: item.number });
    save();
    console.error(`✓ Closed ${group === "pr" ? "pull request" : "issue"} ${slug}#${item.number} (${item.title})`);
  },
  diff() {
    allow("name-only");
    const item = find();
    log({ op: "diff", number: item.number });
    process.stdout.write(diff(item, ...(one("name-only") ? ["--name-only"] : [])));
  },
  checkout() {
    allow("detach");
    const item = find();
    log({ op: "checkout", number: item.number });
    git("fetch", "-q", "origin", `refs/pull/${item.number}/head`);
    git("checkout", "-q", ...(one("detach") ? ["--detach"] : ["-B", item.headRefName]), "FETCH_HEAD");
  },
};
const SHARED = ["list", "view", "comment", "edit", "close"];
if (group === "issue" && SHARED.includes(verb)) commands[verb]();
else if (group === "pr" && [...SHARED, "diff", "checkout"].includes(verb)) commands[verb]();
else if (group === "label" && verb === "list") {
  log({ op: "labels" });
  if (one("json")) json(repo.labels.map((name) => ({ name })));
  else for (const l of repo.labels) console.log(`${l}\t\t#ededed`);
} else if (group === "repo" && verb === "view") {
  log({ op: "repo" });
  if (one("json")) json({ nameWithOwner: slug, url: `https://github.com/${slug}`, defaultBranchRef: { name: "main" } });
  else console.log(`name:\t${slug}\ndescription:\tKeeps orders and customers`);
} else fail(`HTTP 403: Resource not accessible by personal access token (gh ${words.slice(0, 2).join(" ")})`);

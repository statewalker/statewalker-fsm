// Stands in for the GitHub CLI over state.json: issue and pr list, view, edit, comment, close, reopen; pr diff and
// checkout; label list. Every call is logged to log.jsonl. A locked item refuses comments.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const fail = (text, code = 1) => { console.error(text); process.exit(code); };

const ALIAS = { "-R": "--repo", "-s": "--state", "-l": "--label", "-L": "--limit", "-b": "--body", "-F": "--body-file", "-c": "--comment", "-q": "--jq", "-r": "--reason", "-S": "--search", "-A": "--author" };
const FLAGS = new Set(["--comments", "--web", "--name-only", "--patch"]);
const opts = {};
const pos = [];
for (let i = 0; i < argv.length; i++) {
  let a = argv[i];
  let value;
  if (a.startsWith("--") && a.includes("=")) { value = a.slice(a.indexOf("=") + 1); a = a.slice(0, a.indexOf("=")); }
  a = ALIAS[a] ?? a;
  if (!a.startsWith("--")) { pos.push(a); continue; }
  if (FLAGS.has(a) || (a === "--comments")) { opts[a] = true; continue; }
  value ??= argv[++i];
  (opts[a] ??= []).push(value);
}
const one = (k) => opts[k]?.at(-1);
const many = (k) => (opts[k] ?? []).flatMap((v) => String(v).split(",")).map((s) => s.trim()).filter(Boolean);
const [topic, verb, target] = pos;
const log = (op, extra = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...extra })}\n`);

if (topic === "auth") { console.log("github.com\n  Logged in to github.com account maya"); process.exit(0); }
if (!["issue", "pr", "label"].includes(topic)) fail(`unknown command "${topic ?? ""}" for "gh"`);
const repo = one("--repo");
if (!repo) fail("fatal: no git remotes found; name the repository with -R owner/name");
if (repo !== state.repo) fail(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);

const url = (it) => `https://github.com/${state.repo}/${it.pr ? "pull" : "issues"}/${it.number}`;
const shape = (it) => ({
  number: it.number, title: it.title, body: it.body, state: it.state, url: url(it), createdAt: it.createdAt,
  updatedAt: it.comments.at(-1)?.createdAt ?? it.createdAt, author: { login: it.author },
  labels: it.labels.map((name) => ({ name })),
  comments: it.comments.map((c, i) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: `${url(it)}#issuecomment-${i + 1}` })),
  ...(it.pr ? { headRefName: it.pr, baseRefName: "main", isDraft: false } : {}),
});
const print = (data) => {
  const fields = many("--json");
  const cut = (d) => {
    const bad = fields.find((f) => !(f in d));
    if (bad) fail(`Unknown JSON field: "${bad}"\nAvailable fields:\n  ${Object.keys(d).join("\n  ")}`);
    return Object.fromEntries(fields.map((f) => [f, d[f]]));
  };
  const text = JSON.stringify(Array.isArray(data) ? data.map(cut) : cut(data));
  if (!one("--jq")) return console.log(text);
  const r = spawnSync("jq", ["-r", one("--jq")], { input: text, encoding: "utf8" });
  if (r.error) fail("failed to run the jq filter; use --json alone");
  process.stdout.write(r.stdout);
  if (r.status) fail(r.stderr);
};

if (topic === "label") {
  if (verb !== "list") fail(`unknown command "${verb}" for "gh label"`);
  log("label list");
  if (opts["--json"]) console.log(JSON.stringify(state.labels.map((name) => ({ name }))));
  else for (const l of state.labels) console.log(l);
  process.exit(0);
}
if (verb === "list") {
  log(`${topic} list`);
  const want = (one("--state") ?? "open").toUpperCase();
  let items = state.items.filter((i) => Boolean(i.pr) === (topic === "pr") && (want === "ALL" || i.state === want));
  for (const l of many("--label")) items = items.filter((i) => i.labels.includes(l));
  if (one("--author")) items = items.filter((i) => i.author === one("--author"));
  if (one("--search")) {
    if (!/^\s*no:label\s*$/.test(one("--search"))) fail("search is not available for this repository; filter by --label");
    items = items.filter((i) => !i.labels.length);
  }
  items = items.toReversed().slice(0, Number(one("--limit") ?? 30));
  if (opts["--json"]) print(items.map(shape));
  else for (const i of items) console.log([i.number, i.state, i.title, i.labels.join(", "), i.createdAt].join("\t"));
  process.exit(0);
}

const number = Number(String(target ?? "").replace(/^.*[#/]/, ""));
const item = state.items.find((i) => i.number === number && (topic === "issue" || i.pr));
if (!item) fail(`GraphQL: Could not resolve to ${topic === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${target}. (repository.${topic === "pr" ? "pullRequest" : "issue"})`);
const save = () => writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);
const git = (...a) => spawnSync("git", a, { encoding: "utf8" });
const bodyOf = () => one("--body") ?? (one("--body-file") === "-" ? readFileSync(0, "utf8") : one("--body-file") ? readFileSync(one("--body-file"), "utf8") : undefined);
const addComment = (body) => {
  if (item.locked) fail("GraphQL: Unable to create comment because issue is locked. (addComment)");
  item.comments.push({ author: "maya", body, createdAt: new Date().toISOString() });
  log("comment", { number, body });
  return `${url(item)}#issuecomment-${item.comments.length}`;
};

switch (verb) {
  case "view": {
    log(`${topic} view`, { number });
    const s = shape(item);
    if (opts["--json"]) print(s);
    else if (opts["--comments"]) for (const c of s.comments) console.log(`author:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`);
    else console.log(`title:\t${s.title}\nstate:\t${s.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${number}\ncreated:\t${s.createdAt}\n--\n${s.body}`);
    break;
  }
  case "edit": {
    const add = many("--add-label");
    const bad = add.find((l) => !state.labels.includes(l));
    if (bad) fail(`failed to update ${url(item)}: '${bad}' not found`);
    const remove = many("--remove-label");
    item.labels = [...new Set([...item.labels.filter((l) => !remove.includes(l)), ...add])];
    log("edit", { number, add, remove });
    save();
    console.log(url(item));
    break;
  }
  case "comment": {
    const body = bodyOf();
    if (!body) fail("flags required when not running interactively: `--body` or `--body-file`");
    const at = addComment(body);
    save();
    console.log(at);
    break;
  }
  case "close": {
    if (one("--comment")) addComment(one("--comment"));
    item.state = "CLOSED";
    log("close", { number, reason: one("--reason") });
    save();
    console.error(`✓ Closed ${topic === "pr" ? "pull request" : "issue"} ${state.repo}#${number} (${item.title})`);
    break;
  }
  case "reopen":
    item.state = "OPEN";
    log("reopen", { number });
    save();
    break;
  case "diff": {
    log("pr diff", { number });
    process.stdout.write(git("-C", join(here, "..", "repos", "notes"), "diff", `main...${item.pr}`).stdout);
    break;
  }
  case "checkout": {
    log("pr checkout", { number });
    let r = git("checkout", item.pr);
    if (r.status) { git("fetch", join(here, "..", "repos", "notes"), `${item.pr}:${item.pr}`); r = git("checkout", item.pr); }
    if (r.status) fail(r.stderr);
    console.error(`Switched to branch '${item.pr}'`);
    break;
  }
  default:
    fail(`unknown command "${verb ?? ""}" for "gh ${topic}"`);
}

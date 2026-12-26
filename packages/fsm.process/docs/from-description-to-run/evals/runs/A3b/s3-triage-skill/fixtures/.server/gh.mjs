// The fake of GitHub's CLI for one repository, acme/widgets: issues and pull requests kept in state.json beside this
// file, every call logged in log.jsonl. It covers what the prompts use: issue|pr list, view, comment, edit, close;
// pr diff; label list. It refuses a write naming no repository.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const db = JSON.parse(readFileSync(stateFile, "utf8"));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(entry)}\n`);
const die = (text, code = 1) => {
  process.stderr.write(`${text}\n`);
  process.exit(code);
};

const argv = process.argv.slice(2);
if (argv[0] === "--version") {
  console.log("gh version 2.63.0 (2024-11-27)");
  process.exit(0);
}
if (argv[0] === "auth") {
  console.log("github.com\n  ✓ Logged in to github.com account lee");
  process.exit(0);
}
const FLAGS = new Set(["--comments", "-c", "--web", "--paginate", "--delete-branch", "--patch", "--name-only", "--detach"]);
const SHORT = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-s": "--state", "-l": "--label", "-L": "--limit", "-q": "--jq", "-r": "--reason", "-S": "--search", "-A": "--author" };
const opt = {};
const pos = [];
for (let i = 0; i < argv.length; i++) {
  let a = argv[i];
  if (!a.startsWith("-")) {
    pos.push(a);
    continue;
  }
  let v;
  const eq = a.startsWith("--") ? a.indexOf("=") : -1;
  if (eq > 0) [a, v] = [a.slice(0, eq), a.slice(eq + 1)];
  if (FLAGS.has(a)) {
    opt[a === "-c" && pos[1] === "view" ? "--comments" : a] = [true];
    continue;
  }
  a = SHORT[a] ?? a;
  v ??= argv[++i];
  (opt[a] ??= []).push(v);
}
const one = (k) => opt[k]?.at(-1);
const many = (k) => (opt[k] ?? []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);
const [noun, verb, ref] = pos;
if (!["issue", "pr", "label"].includes(noun)) die(`unknown command "${noun ?? ""}" for "gh"`);
const writing = ["comment", "edit", "close"].includes(verb);
const repo = one("--repo");
if (!repo) die("failed to run git: fatal: not a git repository (or any of the parent directories): .git");
if (repo !== "acme/widgets") die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);

const save = () => writeFileSync(stateFile, JSON.stringify(db, null, 1));
const urlOf = (x) => `https://github.com/acme/widgets/${x.pr ? "pull" : "issues"}/${x.number}`;
const json = (value) => {
  const text = JSON.stringify(value);
  const q = one("--jq");
  if (!q) return console.log(text);
  const r = spawnSync("jq", ["-r", q], { input: text, encoding: "utf8" });
  if (r.error) die("failed to parse jq expression");
  process.stdout.write(r.stdout);
  if (r.status) die(r.stderr);
};
const FIELDS = {
  number: (x) => x.number,
  title: (x) => x.title,
  body: (x) => x.body,
  state: (x) => x.state,
  url: urlOf,
  author: (x) => ({ login: x.author }),
  labels: (x) => x.labels.map((name) => ({ name })),
  createdAt: (x) => x.createdAt,
  updatedAt: (x) => x.comments.at(-1)?.createdAt ?? x.createdAt,
  closedAt: (x) => x.closedAt ?? null,
  assignees: () => [],
  comments: (x) => x.comments.map((c, i) => ({ id: `IC_${x.number}_${i + 1}`, author: { login: c.author }, authorAssociation: db.collaborators.includes(c.author) ? "COLLABORATOR" : "NONE", body: c.body, createdAt: c.createdAt, url: `${urlOf(x)}#issuecomment-${x.number}${String(i + 1).padStart(3, "0")}` })),
  isCrossRepository: (x) => !!x.pr?.external,
  isDraft: () => false,
  headRefName: (x) => x.pr?.head,
  baseRefName: () => "main",
  files: (x) => (x.pr?.files ?? []).map((path) => ({ path })),
};
const pickFields = (x) => {
  const out = {};
  for (const f of many("--json")) {
    if (!FIELDS[f]) die(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(FIELDS).join("\n  ")}`);
    out[f] = FIELDS[f](x);
  }
  return out;
};

if (noun === "label") {
  log({ op: "labels" });
  if (one("--json")) json(db.labels.map((name) => Object.fromEntries(many("--json").map((f) => [f, f === "name" ? name : ""]))));
  else console.log(db.labels.map((l) => `${l}\t\t#ededed`).join("\n"));
  process.exit(0);
}
if (verb === "list") {
  log({ op: "list", noun });
  const want = (one("--state") ?? "open").toUpperCase();
  const labels = many("--label");
  const items = db.items
    .filter((x) => !!x.pr === (noun === "pr"))
    .filter((x) => want === "ALL" || x.state === want)
    .filter((x) => labels.every((l) => x.labels.includes(l)))
    .filter((x) => !one("--author") || x.author === one("--author"))
    .filter((x) => !one("--search") || String(one("--search")).split(/\s+/).filter((w) => !w.includes(":")).every((w) => `${x.title} ${x.body}`.toLowerCase().includes(w.toLowerCase())))
    .sort((a, b) => b.number - a.number)
    .slice(0, Number(one("--limit") ?? 30));
  if (one("--json")) json(items.map(pickFields));
  else for (const x of items) console.log([x.number, x.state, x.title, x.labels.join(", "), x.createdAt].join("\t"));
  process.exit(0);
}
const number = Number(String(ref ?? "").replace(/^#|^.*\/(?=\d+$)/g, ""));
const item = db.items.find((x) => x.number === number);
if (!item) die(`GraphQL: Could not resolve to an ${noun === "pr" ? "PullRequest" : "issue or pull request"} with the number of ${ref}. (repository.${noun === "pr" ? "pullRequest" : "issue"})`);
if (noun === "pr" && !item.pr) die(`GraphQL: Could not resolve to a PullRequest with the number of ${number}. (repository.pullRequest)`);

if (verb === "view") {
  log({ op: "view", number });
  if (one("--json")) json(pickFields(item));
  else if (opt["--comments"]) for (const c of FIELDS.comments(item)) console.log(`author:\t${c.author.login}\nassociation:\t${c.authorAssociation.toLowerCase()}\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--`);
  else console.log(`title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${item.number}\n--\n${item.body}`);
} else if (verb === "diff") {
  log({ op: "diff", number });
  console.log(item.pr.diff);
} else if (writing) {
  const now = "2026-03-20T10:00:00Z";
  const say = (body) => {
    item.comments.push({ author: "lee", createdAt: now, body });
    log({ op: "comment", number, body });
    console.log(`${urlOf(item)}#issuecomment-${number}${String(item.comments.length).padStart(3, "0")}`);
  };
  if (verb === "comment") {
    const file = one("--body-file");
    const body = file === "-" ? readFileSync(0, "utf8") : file ? readFileSync(file, "utf8") : one("--body");
    if (!body?.trim()) die("must provide `--body-text` or `--body-file` when not running interactively");
    say(body);
  } else if (verb === "edit") {
    const add = many("--add-label");
    const remove = many("--remove-label");
    for (const l of [...add, ...remove]) if (!db.labels.includes(l)) die(`failed to update ${urlOf(item)}: '${l}' not found\nfailed to update 1 issue`);
    item.labels = [...new Set([...item.labels.filter((l) => !remove.includes(l)), ...add])];
    log({ op: "edit", number, add, remove, labels: item.labels });
    console.log(urlOf(item));
  } else {
    if (one("--comment")) say(one("--comment"));
    item.state = "CLOSED";
    item.closedAt = now;
    log({ op: "close", number, reason: one("--reason") ?? "" });
    process.stderr.write(`✓ Closed ${noun === "pr" ? "pull request" : "issue"} acme/widgets#${number} (${item.title})\n`);
  }
  save();
} else die(`unknown command "${verb ?? ""}" for "gh ${noun}"`);

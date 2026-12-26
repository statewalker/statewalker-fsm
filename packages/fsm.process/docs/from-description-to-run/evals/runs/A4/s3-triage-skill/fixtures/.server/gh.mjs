// The stand-in for the issue tracker's CLI (gh): issues and pull requests of one repository, kept in state.json
// beside it. Every call is logged in log.jsonl. It refuses a command naming no repository (-R).
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const db = JSON.parse(readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const log = (op, more = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...more, argv })}\n`);
const die = (text) => {
  log("refused", { text });
  console.error(text);
  process.exit(1);
};

const SHORT = { R: "repo", b: "body", F: "body-file", l: "label", L: "limit", s: "state", q: "jq", r: "reason", c: "comment", A: "author", S: "search" };
const FLAGS = new Set(["comments", "help", "name-only", "patch"]);
const opts = {};
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(argv[i]) ?? /^-([A-Za-z])([\s\S]+)?$/.exec(argv[i]);
  if (!m) { pos.push(argv[i]); continue; }
  const name = argv[i].startsWith("--") ? m[1] : (SHORT[m[1]] ?? m[1]);
  const value = m[2] ?? (FLAGS.has(name) ? "true" : argv[++i]);
  (opts[name] ??= []).push(value);
}
const opt = (n) => opts[n]?.at(-1);
const many = (n) => (opts[n] ?? []).flatMap((v) => String(v).split(",")).map((s) => s.trim()).filter(Boolean);
const save = () => writeFileSync(stateFile, `${JSON.stringify(db, null, 2)}\n`);

const [group, verb, ref] = pos;
if (group === "auth" && verb === "status") { log("auth"); console.log("github.com\n  ✓ Logged in to github.com account maintainer-mo"); process.exit(0); }
if (!group || opts.help) { log("help"); console.log("usage: gh <issue|pr|label> <command> -R <owner/name>"); process.exit(0); }
if (!opt("repo")) die("failed to determine base repo: none of the git remotes configured for this repository point to a known GitHub host. Use -R owner/name");
if (opt("repo") !== db.repo) die(`GraphQL: Could not resolve to a Repository with the name '${opt("repo")}'. (repository)`);
if (opts.jq) die("this version of gh was built without --jq: use --json and read the output");

const url = (it) => `https://github.com/${db.repo}/${it.kind === "pr" ? "pull" : "issues"}/${it.number}`;
const views = {
  number: (it) => it.number, title: (it) => it.title, body: (it) => it.body, state: (it) => it.state,
  labels: (it) => it.labels.map((name) => ({ name })), createdAt: (it) => it.createdAt, updatedAt: (it) => it.comments.at(-1)?.createdAt ?? it.createdAt,
  author: (it) => ({ login: it.author }), authorAssociation: (it) => it.association, url,
  comments: (it) => it.comments.map((c, i) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: `${url(it)}#issuecomment-${it.number}${i + 1}` })),
  isDraft: () => false, assignees: () => [], closedAt: (it) => it.closedAt ?? null, stateReason: (it) => it.reason ?? "",
  headRefName: (it) => `pr-${it.number}`, baseRefName: () => "main", files: (it) => (it.number === 43 ? [{ path: "src/formats/table.js", additions: 3, deletions: 1 }] : []),
};
const shown = (it) => {
  const fields = many("json");
  const bad = fields.find((f) => !views[f]);
  if (bad) die(`Unknown JSON field: "${bad}"\nAvailable fields:\n  ${Object.keys(views).join("\n  ")}`);
  return Object.fromEntries(fields.map((f) => [f, views[f](it)]));
};
const text = (it) =>
  `title:\t${it.title}\nstate:\t${it.state}\nauthor:\t${it.author}\nassociation:\t${it.association}\ncreated:\t${it.createdAt}\nlabels:\t${it.labels.join(", ")}\ncomments:\t${it.comments.length}\nnumber:\t${it.number}\n--\n${it.body}${opts.comments ? it.comments.map((c) => `\n--\nauthor:\t${c.author}\ncreated:\t${c.createdAt}\n--\n${c.body}`).join("") : ""}`;

if (group === "label" && verb === "list") { log("labels"); console.log(opts.json ? JSON.stringify(db.labels.map((name) => ({ name }))) : db.labels.join("\n")); process.exit(0); }
if (group !== "issue" && group !== "pr") die(`unknown command "${group}" for "gh"`);

if (verb === "list") {
  log("list", { group });
  const state = (opt("state") ?? "open").toUpperCase();
  const labels = many("label");
  const list = db.items.filter((it) => it.kind === group && (state === "ALL" || it.state === state) && labels.every((l) => it.labels.includes(l)) && (!opt("author") || it.author === opt("author")));
  list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  console.log(opts.json ? JSON.stringify(list.map(shown)) : list.map((it) => [it.number, it.state, it.title, it.labels.join(", "), it.createdAt].join("\t")).join("\n"));
  process.exit(0);
}

const n = Number(String(ref ?? "").replace(/^.*\//, "").replace(/^#/, ""));
const it = db.items.find((x) => x.number === n && (group === "issue" || x.kind === "pr"));
if (!it) die(`GraphQL: Could not resolve to ${group === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${ref}. (repository.${group === "pr" ? "pullRequest" : "issue"})`);

const comment = (body) => {
  if (it.locked) die(`GraphQL: Unable to create comment because issue is locked. (addComment)`);
  if (!body?.trim()) die("body cannot be blank");
  it.comments.push({ author: "maintainer-mo", createdAt: new Date().toISOString(), body });
  log("comment", { number: n, body });
  console.log(`${url(it)}#issuecomment-${n}${it.comments.length}`);
};
switch (verb) {
  case "view":
    log("view", { number: n });
    console.log(opts.json ? JSON.stringify(shown(it)) : text(it));
    break;
  case "diff":
    log("diff", { number: n });
    process.stdout.write(n === 43 ? readFileSync(join(here, "43.diff"), "utf8") : "");
    break;
  case "checkout":
    log("checkout", { number: n });
    execFileSync("git", ["checkout", "-q", "-b", `pr-${n}`], { stdio: "inherit" });
    if (n === 43) execFileSync("git", ["apply", join(here, "43.diff")], { stdio: "inherit" });
    console.log(`Switched to a new branch 'pr-${n}'`);
    break;
  case "comment":
    comment(opt("body") ?? (opt("body-file") ? readFileSync(opt("body-file") === "-" ? 0 : opt("body-file"), "utf8") : undefined));
    save();
    break;
  case "edit": {
    const add = many("add-label");
    const drop = many("remove-label");
    const bad = [...add, ...drop].find((l) => !db.labels.includes(l));
    if (bad) die(`failed to update ${url(it)}: '${bad}' not found`);
    it.labels = [...new Set([...it.labels.filter((l) => !drop.includes(l)), ...add])];
    save();
    log("labels", { number: n, add, drop, now: it.labels });
    console.log(url(it));
    break;
  }
  case "close":
    if (opt("comment")) comment(opt("comment"));
    it.state = "CLOSED";
    it.closedAt = new Date().toISOString();
    it.reason = (opt("reason") ?? "completed").toUpperCase().replace(" ", "_");
    save();
    log("close", { number: n });
    console.error(`✓ Closed ${group === "pr" ? "pull request" : "issue"} ${db.repo}#${n} (${it.title})`);
    break;
  default:
    die(`unknown command "${verb}" for "gh ${group}"`);
}

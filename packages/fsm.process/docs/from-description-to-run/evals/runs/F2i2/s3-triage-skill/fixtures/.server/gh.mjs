// The issue tracker behind bin/gh: issues and pull requests of one repository, kept in state.json, each call in log.jsonl.
import { spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const here = new URL(".", import.meta.url).pathname;
const db = JSON.parse(readFileSync(`${here}state.json`, "utf8"));
const save = () => writeFileSync(`${here}state.json`, JSON.stringify(db, null, 1));
const argv = process.argv.slice(2);
const fail = (m, code = 1) => { process.stderr.write(`${m}\n`); process.exit(code); };

const SHORT = { R: "repo", b: "body", F: "body-file", L: "limit", s: "state", l: "label", S: "search", q: "jq", c: "comment", r: "reason", A: "author" };
const FLAGS = new Set(["comments", "web", "yes"]);
const pos = [];
const opt = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (!a.startsWith("-") || a === "-") { pos.push(a); continue; }
  let [k, v] = a.replace(/^--?/, "").split(/=(.*)/s);
  if (!a.startsWith("--")) k = SHORT[k] ?? k;
  if ((pos[1] === "view" && k === "comment") || FLAGS.has(k)) { opt[k === "comment" ? "comments" : k] = true; continue; }
  if (v === undefined) v = argv[++i];
  (opt[k] ??= []).push(v);
}
const one = (k) => opt[k]?.at?.(-1);
const [group, verb, ref] = pos;
const log = (op, more = {}) => appendFileSync(`${here}log.jsonl`, `${JSON.stringify({ op, ...more })}\n`);
log("call", { argv });

if (argv.includes("--help") || !group) { console.log("gh <issue|pr> <list|view|comment|edit|close|diff> [flags], gh label list. Flags: -R/--repo, --json, --jq, --body, --body-file, --add-label, --remove-label, --state, --label, --limit"); process.exit(0); }
if (group === "auth") { console.log("github.com\n  Logged in to github.com account maintainer"); process.exit(0); }
if (!one("repo")) fail("failed to determine base repo: no git remotes found. Use -R owner/name");
if (one("repo") !== db.repo) fail(`GraphQL: Could not resolve to a Repository with the name '${one("repo")}'. (repository)`);

const url = (i) => `https://github.com/${db.repo}/${i.type === "pr" ? "pull" : "issues"}/${i.number}`;
const asJson = (i) => ({
  number: i.number, title: i.title, body: i.body, state: i.state, url: url(i), createdAt: i.createdAt, updatedAt: i.updatedAt,
  author: { login: i.author }, labels: i.labels.map((name) => ({ name })),
  comments: i.comments, assignees: [], milestone: null, closedAt: i.closedAt ?? null, authorAssociation: "NONE",
});
const show = (v) => {
  const fields = opt.json.join(",").split(",");
  const pick = (o) => Object.fromEntries(fields.map((f) => (f in o ? [f, o[f]] : fail(`Unknown JSON field: "${f}"`))));
  const text = JSON.stringify(Array.isArray(v) ? v.map(pick) : pick(v));
  if (!one("jq")) return console.log(text);
  const r = spawnSync("jq", ["-r", one("jq")], { input: text, encoding: "utf8" });
  if (r.error) fail("jq: cannot evaluate the expression; read the plain --json output");
  process.stdout.write(r.stdout); process.stderr.write(r.stderr); process.exit(r.status);
};

if (group === "label" && verb === "list") { console.log(db.labels.join("\n")); process.exit(0); }
if (group !== "issue" && group !== "pr") fail(`unknown command "${group}" for "gh"`);

if (verb === "list") {
  const state = (one("state") ?? "open").toUpperCase();
  let rows = db.items.filter((i) => i.type === group && (state === "ALL" || i.state === state));
  for (const l of (opt.label ?? []).flatMap((x) => x.split(","))) rows = rows.filter((i) => i.labels.includes(l));
  for (const m of (one("search") ?? "").matchAll(/(-?)label:(?:"([^"]+)"|(\S+))/g)) rows = rows.filter((i) => i.labels.includes(m[2] ?? m[3]) !== (m[1] === "-"));
  if (/no:label/.test(one("search") ?? "")) rows = rows.filter((i) => !i.labels.length);
  if (opt.json) show(rows.map(asJson));
  else for (const i of rows) console.log([i.number, i.state, i.title, i.labels.join(", "), i.updatedAt].join("\t"));
  process.exit(0);
}

const number = Number(String(ref ?? "").replace(/^.*\//, "").replace(/^#/, ""));
const item = db.items.find((i) => i.number === number && (group === "issue" || i.type === "pr"));
if (!item) fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref}. (repository.issue)`);
const now = new Date().toISOString().replace(/\.\d+Z/, "Z");
const text = () => (one("body-file") ? readFileSync(one("body-file") === "-" ? 0 : one("body-file"), "utf8") : one("body"));
const post = (body) => {
  const id = `${url(item)}#issuecomment-${9000 + db.items.reduce((n, i) => n + i.comments.length, 0) + 1}`;
  item.comments.push({ id, author: { login: "maintainer" }, body, createdAt: now, url: id });
  log("comment", { number, body });
  return id;
};

if (verb === "view") {
  if (opt.json) show(asJson(item));
  else if (opt.comments) console.log(item.comments.map((c) => `author:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`).join("\n"));
  else console.log(`title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\ncreated:\t${item.createdAt}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${item.number}\nurl:\t${url(item)}\n--\n${item.body}`);
} else if (verb === "diff") console.log(item.diff ?? "");
else if (verb === "comment") {
  const body = text();
  if (!body) fail("flags required when not running interactively: --body or --body-file");
  const id = post(body); save(); console.log(id);
} else if (verb === "edit") {
  const add = (opt["add-label"] ?? []).flatMap((x) => x.split(","));
  const remove = (opt["remove-label"] ?? []).flatMap((x) => x.split(","));
  for (const l of [...add, ...remove]) if (!db.labels.includes(l)) fail(`failed to update ${url(item)}: '${l}' not found`);
  item.labels = [...new Set([...item.labels.filter((l) => !remove.includes(l)), ...add])];
  item.updatedAt = now;
  log("edit", { number, add, remove }); save(); console.log(url(item));
} else if (verb === "close") {
  if (one("comment")) post(one("comment"));
  item.state = "CLOSED"; item.closedAt = now;
  log("close", { number }); save(); console.log(`✓ Closed ${item.type === "pr" ? "pull request" : "issue"} ${db.repo}#${number} (${item.title})`);
} else fail(`unknown command "${verb}" for "gh ${group}"`);

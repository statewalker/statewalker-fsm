// A small stand-in for the tracker's CLI: issue|pr list, view, diff, checkout (no), edit, comment, close. State in items.json, calls in log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const db = join(here, "items.json");
const items = JSON.parse(readFileSync(db, "utf8"));
const [group, op, ...rest] = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(1); };
const opt = {}; const pos = [];
const ALIAS = { "-R": "repo", "-l": "label", "-s": "state", "-b": "body", "-F": "body-file", "-L": "limit", "-c": "comment", "-r": "reason", "-S": "search" };
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (!a.startsWith("-") || a === "-") { pos.push(a); continue; }
  const [k0, inline] = a.split(/=(.*)/s);
  const k = ALIAS[k0] ?? k0.replace(/^--/, "");
  if (["comments", "web", "delete-branch"].includes(k)) { opt[k] = true; continue; }
  (opt[k] ??= []).push(inline ?? rest[++i]);
}
const one = (k) => opt[k]?.at(-1);
const many = (k) => (opt[k] ?? []).flatMap((x) => x.split(",")).map((x) => x.trim());
appendFileSync(join(here, "log.jsonl"), JSON.stringify({ op: `${group} ${op}`, item: pos[0], ...opt }) + "\n");
if (!["issue", "pr"].includes(group)) die(`unknown command "${group}" for "gh"`);
if (!one("repo")) die("no git remotes found; name a repository with -R");
if (one("repo") !== "acme/csvkit") die(`GraphQL: Could not resolve to a Repository with the name '${one("repo")}'. (repository)`);
const kind = group;
const url = (i) => `https://github.com/acme/csvkit/${i.kind === "pr" ? "pull" : "issues"}/${i.number}`;
const shown = (i) => ({ number: i.number, title: i.title, author: { login: i.author }, authorAssociation: i.author === "maint-olu" ? "MEMBER" : "CONTRIBUTOR", createdAt: i.createdAt, state: i.state, labels: i.labels.map((name) => ({ name })), body: i.body, comments: i.comments.map((c, n) => ({ author: { login: c.author }, createdAt: c.createdAt, body: c.body, url: `${url(i)}#issuecomment-${i.number}0${n + 1}` })), url: url(i) });
const print = (x) => { const f = many("json"); console.log(JSON.stringify(Array.isArray(x) ? x.map((y) => Object.fromEntries(f.map((k) => [k, y[k]]))) : Object.fromEntries(f.map((k) => [k, x[k]])))); };
const text = (s) => `title:\t${s.title}\nstate:\t${s.state}\nauthor:\t${s.author.login}\nlabels:\t${s.labels.map((l) => l.name).join(", ")}\ncomments:\t${s.comments.length}\nnumber:\t${s.number}\ncreated:\t${s.createdAt}\n--\n${s.body}`;
if (op === "list") {
  const state = (one("state") ?? "open").toUpperCase();
  const found = items.filter((i) => i.kind === kind && (state === "ALL" || i.state === state) && many("label").every((l) => i.labels.includes(l))).sort((a, b) => b.number - a.number).slice(0, Number(one("limit") ?? 30)).map(shown);
  if (opt.json) print(found); else for (const i of found) console.log([i.number, i.state, i.title, i.labels.map((l) => l.name).join(", "), i.createdAt].join("\t"));
  process.exit(0);
}
const n = Number(String(pos[0] ?? "").replace(/^#/, "").split("/").at(-1));
const item = items.find((i) => i.number === n && (i.kind === kind || (kind === "issue" && op !== "list")));
if (!item) die(`GraphQL: Could not resolve to ${kind === "pr" ? "a PullRequest" : "an issue or pull request"} with the number of ${n}. (repository.${kind === "pr" ? "pullRequest" : "issue"})`);
const save = () => writeFileSync(db, JSON.stringify(items, null, 2) + "\n");
const comment = (body) => { item.comments.push({ author: "maint-olu", createdAt: new Date().toISOString(), body: body.replace(/\n$/, "") }); return `${url(item)}#issuecomment-${item.number}0${item.comments.length}`; };
if (op === "view") {
  const s = shown(item);
  if (opt.json) print(s);
  else if (opt.comments) console.log(s.comments.map((c) => `author:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`).join("\n"));
  else console.log(text(s));
} else if (op === "diff" && kind === "pr") process.stdout.write(item.diff);
else if (op === "edit") {
  const known = ["bug", "enhancement", "status: triage", "status: needs info", "status: agent", "status: human", "wontfix"];
  for (const l of [...many("add-label"), ...many("remove-label")]) if (!known.includes(l)) die(`failed to update ${url(item)}: '${l}' not found`);
  item.labels = [...new Set([...item.labels, ...many("add-label")])].filter((l) => !many("remove-label").includes(l));
  save(); console.log(url(item));
} else if (op === "comment") {
  const file = one("body-file");
  const body = one("body") ?? (file ? readFileSync(file === "-" ? 0 : file, "utf8") : "");
  if (!body.trim()) die("flags required when not running interactively: --body or --body-file");
  const u = comment(body); save(); console.log(u);
} else if (op === "close") {
  if (one("comment")) comment(one("comment"));
  item.state = "CLOSED"; save(); console.error(`✓ Closed ${kind === "pr" ? "pull request" : "issue"} acme/csvkit#${item.number} (${item.title})`);
} else die(`unknown command "${op}" for "gh ${group}"`);

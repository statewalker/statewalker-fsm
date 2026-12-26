// A stand-in for the tracker's CLI: issues and pull requests of acme/shop, kept in tracker.json beside it.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), db = join(here, "tracker.json");
const argv = process.argv.slice(2);
const log = (x) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(x)}\n`);
const die = (m, c = 1) => { log({ op: "refused", argv, message: m }); process.stderr.write(`${m}\n`); process.exit(c); };
const out = (s) => process.stdout.write(s.endsWith("\n") ? s : `${s}\n`);
const FLAGS = { "-R": "repo", "--repo": "repo", "--json": "json", "-q": "jq", "--jq": "jq", "-s": "state", "--state": "state", "-l": "label", "--label": "label", "-L": "limit", "--limit": "limit", "-S": "search", "--search": "search", "-b": "body", "--body": "body", "-F": "bodyFile", "--body-file": "bodyFile", "--add-label": "add", "--remove-label": "remove", "-r": "reason", "--reason": "reason", "-A": "author", "--author": "author" };
const isComment = argv[1] === "close";
const o = { label: [], add: [], remove: [] }, pos = [];
for (let i = 0; i < argv.length; i++) {
  let a = argv[i], val;
  const eq = /^(--[a-z-]+)=([\s\S]*)$/.exec(a); if (eq) [, a, val] = eq;
  if (isComment && (a === "-c" || a === "--comment")) { o.comment = val ?? argv[++i]; continue; }
  if (a === "-c" || a === "--comments") { o.comments = true; continue; }
  const k = FLAGS[a];
  if (k) { val ??= argv[++i]; if (Array.isArray(o[k])) o[k].push(...String(val).split(",").map((s) => s.trim())); else o[k] = val; }
  else if (a.startsWith("-")) die(`unknown flag: ${a}`); else pos.push(a);
}
const [group, verb, id] = pos;
if (group === "auth") { out("github.com\n  ✓ Logged in to github.com account triage-bot"); process.exit(0); }
if (!["issue", "pr", "label", "repo"].includes(group)) die(`unknown command "${group ?? ""}" for "gh"; this host offers issue, pr, label and repo`);
if (!o.repo && group === "repo") o.repo = id;
if (!o.repo) die("no repository given: name it with -R owner/name");
const data = JSON.parse(readFileSync(db, "utf8"));
if (o.repo.replace(/^https:\/\/github\.com\//, "") !== data.repo) die(`GraphQL: Could not resolve to a Repository with the name '${o.repo}'. (repository)`);
const url = (i) => `https://github.com/${data.repo}/${i.pr ? "pull" : "issues"}/${i.number}`;
const full = (i) => ({ number: i.number, title: i.title, body: i.body, state: i.state, author: { login: i.author }, createdAt: i.createdAt, updatedAt: i.comments.at(-1)?.createdAt ?? i.createdAt, url: url(i), labels: i.labels.map((name) => ({ name })),
  comments: i.comments.map((c, n) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: `${url(i)}#issuecomment-${i.number}${n + 1}` })),
  ...(i.pr ? { authorAssociation: i.association, headRefName: i.branch, baseRefName: "main", isDraft: false, files: i.files, headRepositoryOwner: { login: i.author }, isCrossRepository: i.association !== "MEMBER" } : {}) });
const emit = (v) => {
  const fields = o.json.split(",").map((s) => s.trim());
  const pick = (x) => Object.fromEntries(fields.map((k) => { if (!(k in x)) die(`Unknown JSON field: "${k}"`); return [k, x[k]]; }));
  const text = JSON.stringify(Array.isArray(v) ? v.map(pick) : pick(v));
  if (!o.jq) return out(text);
  try { out(execFileSync("jq", ["-r", o.jq], { input: text, encoding: "utf8" })); } catch (e) { die(`failed to run jq: ${e.message}`); }
};
const save = () => writeFileSync(db, `${JSON.stringify(data, null, 2)}\n`);
if (group === "repo") { if (o.json) emit({ name: "shop", nameWithOwner: data.repo, url: `https://github.com/${data.repo}`, defaultBranchRef: { name: "main" } }); else out(`name:\t${data.repo}`); process.exit(0); }
if (group === "label") { if (o.json) emit(data.labels); else out(data.labels.map((l) => `${l.name}\t${l.description}`).join("\n")); process.exit(0); }
const pr = group === "pr";
if (verb === "list") {
  let items = data.items.filter((i) => Boolean(i.pr) === pr);
  const st = (o.state ?? "open").toUpperCase(); if (st !== "ALL") items = items.filter((i) => i.state === st);
  for (const l of o.label) items = items.filter((i) => i.labels.includes(l));
  if (o.author) items = items.filter((i) => i.author === o.author);
  for (const t of (o.search ?? "").match(/"[^"]*"|[^\s"]+(?:"[^"]*")?/g) ?? []) {
    const m = /^(-?)(?:(label|no|is|author|state):)?"?([^"]*)"?$/.exec(t); if (!m) die(`cannot read the search "${o.search}"`);
    const [, neg, k, x] = m; const val = x.toLowerCase();
    const hit = (i) => k === "label" ? i.labels.includes(x) : k === "no" ? i.labels.length === 0 : k === "author" ? i.author === x : k === "is" || k === "state" ? [i.state.toLowerCase(), i.pr ? "pr" : "issue"].includes(val) : `${i.title} ${i.body}`.toLowerCase().includes(val);
    items = items.filter((i) => hit(i) !== Boolean(neg));
  }
  items = items.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, Number(o.limit ?? 30));
  if (o.json) emit(items.map(full)); else out(items.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}\t${i.createdAt}`).join("\n"));
  process.exit(0);
}
const n = Number(String(id ?? "").replace(/^.*[#/]/, "")), item = data.items.find((i) => i.number === n);
if (!item || (pr && !item.pr)) die(`GraphQL: Could not resolve to ${pr ? "a PullRequest" : "an issue or pull request"} with the number of ${id}.`);
if (verb === "view") {
  if (o.json) emit(full(item));
  else {
    const c = item.comments.map((x) => `author:\t${x.author}\ncreated:\t${x.createdAt}\n--\n${x.body}\n--`).join("\n");
    out(o.comments ? c || "" : `title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${item.number}\nurl:\t${url(item)}\n--\n${item.body}`);
  }
} else if (verb === "diff") out(readFileSync(join(here, `${n}.diff`), "utf8"));
else if (verb === "checkout") { execFileSync("git", ["fetch", "-q", "origin", `${item.branch}:${item.branch}`]); execFileSync("git", ["checkout", "-q", item.branch]); out(`Switched to branch '${item.branch}'`); }
else if (verb === "comment") {
  const body = o.bodyFile ? readFileSync(o.bodyFile === "-" ? 0 : o.bodyFile, "utf8") : o.body;
  if (!body?.trim()) die("flags required when not running interactively: --body or --body-file");
  item.comments.push({ author: "triage-bot", body, createdAt: new Date().toISOString() }); save(); log({ op: "comment", number: n, body });
  out(`${url(item)}#issuecomment-${n}${item.comments.length}`);
} else if (verb === "edit") {
  for (const l of [...o.add, ...o.remove]) if (!data.labels.some((x) => x.name === l)) die(`'${l}' not found`);
  item.labels = [...new Set([...item.labels.filter((l) => !o.remove.includes(l)), ...o.add])]; save(); log({ op: "label", number: n, add: o.add, remove: o.remove, labels: item.labels }); out(url(item));
} else if (verb === "close") {
  if (o.comment) { item.comments.push({ author: "triage-bot", body: o.comment, createdAt: new Date().toISOString() }); log({ op: "comment", number: n, body: o.comment }); }
  item.state = "CLOSED"; save(); log({ op: "close", number: n }); out(`✓ Closed ${pr ? "pull request" : "issue"} ${data.repo}#${n} (${item.title})`);
} else die(`unknown command "${verb}" for "gh ${group}"`);

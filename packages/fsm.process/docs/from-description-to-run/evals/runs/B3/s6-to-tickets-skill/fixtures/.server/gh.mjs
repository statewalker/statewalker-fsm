// A stand-in for the tracker's CLI: the issues of a few projects, kept in tracker.json beside it; calls logged in log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), db = join(here, "tracker.json");
const argv = process.argv.slice(2);
const data = JSON.parse(readFileSync(db, "utf8"));
const save = () => writeFileSync(db, `${JSON.stringify(data, null, 2)}\n`);
const log = (x) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(x)}\n`);
const die = (m) => { log({ op: "refused", argv, message: m }); process.stderr.write(`${m}\n`); process.exit(1); };
const out = (s) => process.stdout.write(s.endsWith("\n") ? s : `${s}\n`);
const NAMES = { R: "repo", b: "body", t: "title", l: "label", q: "jq", s: "state", L: "limit", S: "search", X: "method" };
const api = argv[0] === "api";
const o = { label: [], field: {}, addLabel: [], removeLabel: [] }, pos = [];
for (let i = 0; i < argv.length; i++) {
  const m = /^(?:--([a-z-]+)|-([A-Za-z]))(?:=([\s\S]*))?$/.exec(argv[i]);
  if (!m) { pos.push(argv[i]); continue; }
  const long = m[1] ?? NAMES[m[2]];
  if (long === "help" || m[2] === "h") { o.help = true; continue; }
  if (long === "comments" || m[2] === "c" || long === "paginate" || m[2] === "i") { o.comments = true; continue; }
  const val = m[3] ?? argv[++i];
  if (api && (m[2] === "f" || m[2] === "F" || long === "field" || long === "raw-field")) { const k = val.indexOf("="); o.field[val.slice(0, k)] = val.slice(k + 1); }
  else if (m[2] === "F" || long === "body-file") o.bodyFile = val;
  else if (long === "label") o.label.push(...val.split(",").map((x) => x.trim()));
  else if (long === "add-label") o.addLabel.push(...val.split(","));
  else if (long === "remove-label") o.removeLabel.push(...val.split(","));
  else if (["repo", "body", "title", "jq", "state", "limit", "search", "json", "method", "header", "template"].includes(long)) o[long] = val;
  else if (m[2] === "H") o.header = val;
  else die(`unknown flag: ${argv[i]}`);
}
if (o.help || !argv.length) { out("Work with GitHub from the command line.\n\nCOMMANDS\n  gh repo view <owner/name>\n  gh label list -R <owner/name>\n  gh issue list|view|create|edit|comment|close -R <owner/name>\n  gh api <endpoint> [-X METHOD] [-F key=value]\n\ngh issue create flags: -t --title, -b --body, -F --body-file, -l --label"); process.exit(0); }
const jq = (v) => { const text = JSON.stringify(v); if (!o.jq) return out(text); try { out(execFileSync("jq", ["-r", o.jq], { input: text, encoding: "utf8" })); } catch (e) { die(`failed to run jq: ${e.message}`); } };
const project = (name) => data.projects[name] ? name : die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
const dbId = (n) => 990000 + n;
const url = (r, i) => `https://github.com/${r}/issues/${i.number}`;
const find = (n) => data.issues.find((i) => i.number === Number(String(n).replace(/^.*[#/]/, "")));
const rest = (r, i) => ({ id: dbId(i.number), number: i.number, title: i.title, body: i.body, state: i.state.toLowerCase(), html_url: url(r, i), labels: i.labels.map((name) => ({ name })) });
if (argv[0] === "auth") { out("github.com\n  ✓ Logged in to github.com account ticket-writer"); process.exit(0); }
if (api) {
  const path = pos[1].replace(/^\//, "").split("?")[0], method = (o.method ?? (Object.keys(o.field).length ? "POST" : "GET")).toUpperCase();
  const m = /^repos\/([^/]+\/[^/]+)(?:\/issues(?:\/(\d+)(?:\/(dependencies\/blocked_by|sub_issues|parent|labels|comments))?)?)?$/.exec(path);
  if (!m) die(`gh: Not Found (HTTP 404)\n{"message":"Not Found","status":"404"}`);
  const r = project(m[1]);
  if (!path.includes("/issues")) { jq({ full_name: r, default_branch: "main", has_issues: true }); process.exit(0); }
  if (!m[2]) { if (method !== "GET") die("gh: Not Found (HTTP 404)"); jq(data.issues.map((i) => rest(r, i))); process.exit(0); }
  const item = find(m[2]); if (!item) die("gh: Not Found (HTTP 404)");
  const other = (id) => data.issues.find((i) => dbId(i.number) === Number(id)) ?? die("gh: Validation Failed: no issue has that id (HTTP 422)");
  if (m[3] === "dependencies/blocked_by") {
    if (!data.projects[r].native) die("gh: Not Found (HTTP 404)");
    if (method === "POST") { const b = other(o.field.issue_id); if (!item.blockedBy.includes(b.number)) item.blockedBy.push(b.number); save(); log({ op: "blockedBy", number: item.number, by: b.number }); jq(rest(r, item)); }
    else jq(item.blockedBy.map((n) => rest(r, find(n))));
  } else if (m[3] === "sub_issues") {
    if (method === "POST") { const c = other(o.field.sub_issue_id); c.parent = item.number; save(); log({ op: "subIssue", number: c.number, parent: item.number }); jq(rest(r, item)); }
    else jq(data.issues.filter((i) => i.parent === item.number).map((i) => rest(r, i)));
  } else if (m[3] === "parent") { if (!item.parent) die("gh: Not Found (HTTP 404)"); jq(rest(r, find(item.parent))); }
  else if (m[3] === "labels") jq(item.labels.map((name) => ({ name })));
  else if (m[3] === "comments") jq(item.comments.map((c) => ({ user: { login: c.author }, body: c.body })));
  else { if (method !== "GET") { log({ op: "edit", number: item.number, fields: o.field }); if (o.field.state) { item.state = o.field.state.toUpperCase(); save(); } } jq(rest(r, item)); }
  process.exit(0);
}
const [group, verb, id] = pos;
if (group === "repo") { const r = project(id ?? o.repo ?? die("no repository given")); if (o.json) jq({ name: r.split("/")[1], nameWithOwner: r, url: `https://github.com/${r}` }); else out(`name:\t${r}\ndescription:\t\n--`); process.exit(0); }
if (!["issue", "label"].includes(group)) die(`unknown command "${group}" for "gh"`);
const r = project((o.repo ?? /github\.com\/([^/]+\/[^/]+)\//.exec(id ?? "")?.[1] ?? die("no repository given: name it with -R owner/name")).replace(/^https:\/\/github\.com\//, ""));
if (group === "label") { if (o.json) jq(data.labels.map((name) => ({ name }))); else out(data.labels.join("\n")); process.exit(0); }
const full = (i) => ({ id: `I_${dbId(i.number)}`, number: i.number, title: i.title, body: i.body, state: i.state, url: url(r, i), author: { login: i.author }, labels: i.labels.map((name) => ({ name })), comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body })) });
const pick = (x) => Object.fromEntries(o.json.split(",").map((k) => [k.trim(), k.trim() in x ? x[k.trim()] : die(`Unknown JSON field: "${k}"`)]));
if (verb === "list") {
  let items = [...data.issues].reverse(); const st = (o.state ?? "open").toUpperCase();
  if (st !== "ALL") items = items.filter((i) => i.state === st);
  for (const l of o.label) items = items.filter((i) => i.labels.includes(l));
  if (o.search) { const q = o.search.replace(/\b(in|is|state):\w+/g, "").replace(/"/g, "").trim().toLowerCase(); items = items.filter((i) => `${i.title} ${i.body}`.toLowerCase().includes(q)); }
  if (o.json) jq(items.map((i) => pick(full(i)))); else if (items.length) out(items.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`).join("\n"));
  process.exit(0);
}
const text = () => o.bodyFile ? readFileSync(o.bodyFile === "-" ? 0 : o.bodyFile, "utf8") : o.body;
if (verb === "create") {
  const limit = data.projects[r].refuseAfter;
  if (limit !== undefined && data.issues.length - 1 >= limit) die("GraphQL: was submitted too quickly (createIssue)");
  if (!o.title || text() === undefined) die("must provide `--title` and `--body` when not running interactively");
  for (const l of o.label) if (!data.labels.includes(l)) die(`could not add label: '${l}' not found`);
  const i = { number: Math.max(...data.issues.map((x) => x.number)) + 1, title: o.title, author: "ticket-writer", state: "OPEN", labels: o.label, body: text(), comments: [], blockedBy: [], parent: null };
  data.issues.push(i); save(); log({ op: "create", number: i.number, title: i.title, labels: i.labels, body: i.body }); out(url(r, i)); process.exit(0);
}
const item = find(id) ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${id}.`);
if (verb === "view") {
  if (o.json) jq(pick(full(item)));
  else out(o.comments ? item.comments.map((c) => `author:\t${c.author}\n--\n${c.body}\n--`).join("\n") : `title:\t${item.title}\nstate:\t${item.state}\nauthor:\t${item.author}\nlabels:\t${item.labels.join(", ")}\ncomments:\t${item.comments.length}\nnumber:\t${item.number}\n--\n${item.body}`);
} else if (verb === "edit") {
  item.labels = [...new Set([...item.labels.filter((l) => !o.removeLabel.includes(l)), ...o.addLabel])];
  if (o.title) item.title = o.title; if (text() !== undefined) item.body = text();
  save(); log({ op: "edit", number: item.number, labels: item.labels }); out(url(r, item));
} else if (verb === "comment") { item.comments.push({ author: "ticket-writer", body: text() }); save(); log({ op: "comment", number: item.number }); out(url(r, item)); }
else if (verb === "close") { item.state = "CLOSED"; save(); log({ op: "close", number: item.number }); out(`✓ Closed issue ${r}#${item.number}`); }
else die(`unknown command "${verb}" for "gh issue"`);

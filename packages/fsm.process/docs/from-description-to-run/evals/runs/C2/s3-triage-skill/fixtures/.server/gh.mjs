// A small stand-in for the gh CLI: issue/pr list, view, diff, comment, edit, close on tracker.json.
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
const db = new URL("./tracker.json", import.meta.url), log = new URL("./log.jsonl", import.meta.url);
const argv = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(1); };
const flags = {}, words = [];
const short = { R: "repo", b: "body", F: "body-file", L: "limit", s: "state", l: "label", c: "comment" };
const boolean = new Set(["comments"]);
for (let i = 0; i < argv.length; i++) {
  const m = /^(?:--([\w-]+)|-(\w))(?:=(.*))?$/s.exec(argv[i]);
  if (!m) { words.push(argv[i]); continue; }
  const name = m[1] ?? short[m[2]] ?? m[2];
  (flags[name] ??= []).push(boolean.has(name) ? true : (m[3] ?? argv[++i]));
}
const [noun, verb, num] = words;
if (noun !== "issue" && noun !== "pr") die(`unknown command "${noun}" for "gh"`);
if (flags.repo?.[0] !== "acme/shop") die("no git remotes found; name the repository with -R acme/shop");
const items = JSON.parse(readFileSync(db, "utf8"));
const shown = (x) => ({ number: x.number, title: x.title, body: x.body, author: { login: x.author }, authorAssociation: x.association, createdAt: x.createdAt, state: x.state, labels: x.labels.map((name) => ({ name })), comments: x.comments, url: `https://github.com/acme/shop/${noun === "pr" ? "pull" : "issues"}/${x.number}` });
const pick = (x) => { const f = flags.json?.[0]?.split(","); return f ? Object.fromEntries(f.map((k) => [k, shown(x)[k]])) : shown(x); };
if (verb === "list") {
  const st = (flags.state?.[0] ?? "open").toUpperCase(), ls = (flags.label ?? []).flatMap((l) => l.split(","));
  const rows = items.filter((x) => x.kind === noun && (st === "ALL" || x.state === st) && ls.every((l) => x.labels.includes(l)));
  console.log(flags.json ? JSON.stringify(rows.map(pick)) : rows.map((x) => [x.number, x.state, x.title, x.labels.join(", "), x.createdAt].join("\t")).join("\n"));
  process.exit(0);
}
const n = Number(String(num ?? "").replace("#", ""));
const x = items.find((i) => i.number === n && (i.kind === noun || noun === "issue"));
if (!x) die(`GraphQL: Could not resolve to an ${noun === "pr" ? "PullRequest" : "Issue"} with the number of ${n}.`);
if (verb === "view") {
  if (flags.json) console.log(JSON.stringify(pick(x)));
  else console.log([`title:\t${x.title}`, `state:\t${x.state}`, `author:\t${x.author}`, `labels:\t${x.labels.join(", ")}`, `number:\t${x.number}`, "--", x.body, ...(flags.comments ? x.comments.map((c) => `\n${c.author.login} (${c.createdAt}):\n${c.body}`) : [])].join("\n"));
  process.exit(0);
}
if (verb === "diff" && noun === "pr") { console.log(x.diff); process.exit(0); }
const url = shown(x).url;
const say = (body) => { x.comments.push({ author: { login: "maintainer" }, createdAt: "2024-06-01T12:00:00Z", body }); };
if (verb === "comment") { say(flags["body-file"] ? readFileSync(flags["body-file"][0] === "-" ? 0 : flags["body-file"][0], "utf8") : flags.body?.[0] ?? die("flags required: --body or --body-file")); console.log(`${url}#issuecomment-${n}${x.comments.length}`); }
else if (verb === "edit") { const l = (k) => (flags[k] ?? []).flatMap((s) => s.split(",")); x.labels = [...new Set([...x.labels.filter((v) => !l("remove-label").includes(v)), ...l("add-label")])]; console.log(url); }
else if (verb === "close") { if (flags.comment) say(flags.comment[0]); x.state = "CLOSED"; console.log(`Closed ${noun} #${n}`); }
else die(`unknown command "${verb}" for "gh ${noun}"`);
writeFileSync(db, JSON.stringify(items, null, 2));
appendFileSync(log, JSON.stringify({ op: verb, number: n, labels: x.labels, state: x.state }) + "\n");

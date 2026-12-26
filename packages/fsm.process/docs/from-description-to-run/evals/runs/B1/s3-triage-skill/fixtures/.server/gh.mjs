// A small stand-in for the tracker's CLI: issue and pr list, view, diff, edit, comment, close.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const file = join(here, "state.json");
const db = JSON.parse(readFileSync(file, "utf8"));
const [kind, op, ...rest] = process.argv.slice(2);
const die = (m) => { console.error(m); process.exit(1); };
const o = { "add-label": [], "remove-label": [] }, pos = [];
const short = { R: "repo", b: "body", F: "body-file", l: "label", s: "state", L: "limit", c: "comments", q: "jq" };
for (let i = 0; i < rest.length; i++) {
  const m = /^--?([\w-]+)(?:=(.*))?$/s.exec(rest[i]);
  if (!m) { pos.push(rest[i]); continue; }
  const k = short[m[1]] ?? m[1];
  const val = k === "comments" ? true : (m[2] ?? rest[++i]);
  if (Array.isArray(o[k])) o[k].push(...val.split(",")); else o[k] = val;
}
if (!["issue", "pr"].includes(kind)) die(`unknown command "${kind}" for "gh"`);
if (o.repo !== "acme/notes") die("could not determine the repository: name it with -R owner/name");
if (o.jq) die("--jq is not available here");
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ kind, op, ...o, pos })}\n`);
const url = (x) => `https://tracker.example/acme/notes/${x.kind === "pr" ? "pull" : "issues"}/${x.number}`;
const json = (x) => ({ number: x.number, title: x.title, body: x.body, state: x.state, createdAt: x.createdAt, url: url(x), author: { login: x.author }, labels: x.labels.map((name) => ({ name })), comments: x.comments.map((c) => ({ author: { login: c.author }, createdAt: c.createdAt, body: c.body, url: c.url })) });
const pick = (x) => Object.fromEntries(o.json.split(",").map((k) => [k, json(x)[k]]));
const save = () => writeFileSync(file, JSON.stringify(db, null, 1));
if (op === "list") {
  const st = (o.state ?? "open").toUpperCase();
  const found = db.filter((x) => x.kind === kind && (st === "ALL" || x.state === st) && (!o.label || o.label.split(",").every((l) => x.labels.includes(l)))).reverse();
  console.log(o.json ? JSON.stringify(found.map(pick)) : found.map((x) => `${x.number}\t${x.state}\t${x.title}\t${x.labels.join(", ")}\t${x.createdAt}`).join("\n"));
  process.exit(0);
}
const x = db.find((i) => i.number === Number(String(pos[0]).replace("#", "")) && (kind === "issue" || i.kind === "pr"));
if (!x) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${pos[0]}.`);
if (op === "view") {
  if (o.json) console.log(JSON.stringify(pick(x)));
  else console.log(`title:\t${x.title}\nstate:\t${x.state}\nauthor:\t${x.author}\ncreated:\t${x.createdAt}\nlabels:\t${x.labels.join(", ")}\nurl:\t${url(x)}\n--\n${x.body}${o.comments ? x.comments.map((c) => `\n\nauthor:\t${c.author}\ncreated:\t${c.createdAt}\n--\n${c.body}`).join("") : ""}`);
} else if (op === "diff") process.stdout.write(x.diff ?? "");
else if (op === "edit") {
  x.labels = [...new Set([...x.labels.filter((l) => !o["remove-label"].includes(l)), ...o["add-label"]])];
  save(); console.log(url(x));
} else if (op === "comment") {
  const body = o["body-file"] ? readFileSync(o["body-file"] === "-" ? 0 : o["body-file"], "utf8") : o.body;
  if (!body) die("a comment needs --body or --body-file");
  const c = { author: "mara", createdAt: new Date().toISOString(), body, url: `${url(x)}#comment-${x.comments.length + 1}` };
  x.comments.push(c); save(); console.log(c.url);
} else if (op === "close") { x.state = "CLOSED"; if (o.comment) x.comments.push({ author: "mara", createdAt: new Date().toISOString(), body: o.comment, url: `${url(x)}#comment-${x.comments.length + 1}` }); save(); console.log(`Closed ${x.kind} #${x.number}`); }
else die(`unknown command "${op}" for "gh ${kind}"`);

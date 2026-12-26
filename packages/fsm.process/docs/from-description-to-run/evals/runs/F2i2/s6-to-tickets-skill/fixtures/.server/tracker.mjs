// The fake issue tracker's command. State: issues.json, one line per call in log.jsonl, both beside this file.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const db = join(here, "issues.json");
const issues = JSON.parse(readFileSync(db, "utf8"));
const save = () => writeFileSync(db, `${JSON.stringify(issues, null, 1)}\n`);
const fail = (m) => { console.error(`tracker: ${m}`); process.exit(1); };
const [noun, op, ...rest] = process.argv.slice(2);
const USAGE = "usage: tracker issue <view|list|create|edit|close> -P <project> …";
if (noun !== "issue" || !op) fail(USAGE);
const opt = { "blocked-by": [], _: [] };
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a === "--comments" || a === "--json") opt[a.slice(2)] = true;
  else if (a === "-P" || a.startsWith("--")) {
    const k = a === "-P" ? "project" : a.slice(2);
    const v = rest[++i];
    if (v === undefined) fail(`${a} needs a value`);
    if (k === "blocked-by") opt[k].push(...v.split(",").map((x) => x.trim())); else opt[k] = v;
  } else opt._.push(a);
}
const idOf = (x) => `#${String(x ?? "").replace(/^#/, "")}`;
const find = (x) => issues.find((i) => i.id === idOf(x)) ?? fail(`no issue ${idOf(x)} in notes`);
const log = (o) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(o)}\n`);
if (opt.project !== "notes") fail("name the project: -P notes");
if (op === "view") {
  const i = find(opt._[0]);
  log({ op, id: i.id });
  if (opt.json) console.log(JSON.stringify(i));
  else {
    console.log(`${i.id} ${i.title}\nstate: ${i.state}\nlabels: ${i.labels.join(", ") || "none"}\nparent: ${i.parent || "none"}\nblocked by: ${i.blockedBy.join(", ") || "none"}\n\n${i.body}`);
    if (opt.comments) console.log(`\n-- comments (${i.comments.length})\n${i.comments.map((c) => `${c.author}: ${c.text}`).join("\n")}`);
  }
} else if (op === "list") {
  log({ op });
  if (opt.json) console.log(JSON.stringify(issues));
  else for (const i of issues) console.log(`${i.id}\t${i.state}\t${i.title}`);
} else if (op === "create") {
  if (!opt.title) fail("--title is missing");
  const body = opt["body-file"] ? readFileSync(opt["body-file"], "utf8") : (opt.body ?? "");
  const parent = opt.parent ? find(opt.parent).id : "";
  const blockedBy = opt["blocked-by"].map((b) => find(b).id);
  const i = { id: `#${Math.max(...issues.map((x) => Number(x.id.slice(1)))) + 1}`, title: opt.title, state: "open", labels: opt.label ? opt.label.split(",") : [], parent, blockedBy, body, comments: [] };
  issues.push(i);
  save();
  log({ op, id: i.id, title: i.title, labels: i.labels, parent, blockedBy });
  console.log(`created ${i.id}`);
} else if (op === "edit") {
  const i = find(opt._[0]);
  if (opt.title) i.title = opt.title;
  if (opt["body-file"]) i.body = readFileSync(opt["body-file"], "utf8");
  if (opt.label) i.labels = opt.label.split(",");
  if (opt.parent) i.parent = find(opt.parent).id;
  if (opt["blocked-by"].length) i.blockedBy = opt["blocked-by"].map((b) => find(b).id);
  save();
  log({ op, id: i.id });
  console.log(`edited ${i.id}`);
} else if (op === "close") {
  const i = find(opt._[0]);
  i.state = "closed";
  save();
  log({ op, id: i.id });
  console.log(`closed ${i.id}`);
} else fail(USAGE);

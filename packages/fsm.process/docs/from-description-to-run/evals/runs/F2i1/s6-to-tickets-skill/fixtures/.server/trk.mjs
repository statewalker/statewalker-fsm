// The fake issue tracker behind bin/trk: issues in issues.json beside this file, each call logged to log.jsonl.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const store = join(here, "issues.json");
const issues = JSON.parse(readFileSync(store, "utf8"));
const usage = `usage: trk issue <command> -p <project>
  list                                                   every issue
  view <issue>                                           title, body, comments, labels, links
  create --title <text> (--body <text> | --body-file <f>)   prints the new issue
  block <issue> --by <blocking issue>                    native blocking link
  sub-issue <parent> --add <issue>                       attach as a sub-issue
  label <issue> --add <label>
  edit <issue> --title|--body <text>
  comment <issue> --body <text>
  close <issue>`;
const fail = (m) => { console.error(`trk: ${m}`); process.exit(1); };
const [area, op, ...rest] = process.argv.slice(2);
if (area !== "issue" || !op || op === "--help") { console.log(usage); process.exit(area === "issue" || !area || area === "--help" ? 0 : 1); }
const opt = {};
const args = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i] === "--help") { console.log(usage); process.exit(0); }
  if (rest[i].startsWith("-")) opt[rest[i].replace(/^-+/, "")] = rest[++i];
  else args.push(rest[i]);
}
if (!opt.p) fail("name the project: -p <project>");
if (opt.p !== "acme/reader") fail(`project ${opt.p} not found`);
const find = (id) => issues.find((i) => i.id === `#${String(id ?? "").replace(/^#/, "")}`) ?? fail(`issue ${id} not found`);
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...entry })}\n`);
const save = () => writeFileSync(store, `${JSON.stringify(issues, null, 2)}\n`);

if (op === "list") {
  for (const i of issues) console.log(`${i.id}\t${i.state}\t${i.title}\t${i.labels.join(",")}`);
} else if (op === "view") {
  const i = find(args[0]);
  console.log(`${i.title} ${i.id}\nstate: ${i.state}\nlabels: ${i.labels.join(", ") || "-"}\nparent: ${i.parent ?? "-"}\nblocked by: ${i.blockedBy.join(", ") || "-"}\n\n${i.body}\n`);
  for (const c of i.comments) console.log(`-- ${c.author} commented:\n${c.body}\n`);
} else if (op === "create") {
  if (!opt.title) fail("--title is required");
  const body = opt["body-file"] ? readFileSync(opt["body-file"], "utf8") : opt.body;
  if (!body) fail("--body or --body-file is required");
  const id = `#${Math.max(...issues.map((i) => Number(i.id.slice(1)))) + 1}`;
  issues.push({ id, title: opt.title, body, state: "open", labels: [], blockedBy: [], comments: [] });
  log({ id, title: opt.title, body });
  save();
  console.log(id);
} else if (op === "block") {
  const i = find(args[0]);
  const by = find(opt.by);
  if (!i.blockedBy.includes(by.id)) i.blockedBy.push(by.id);
  log({ id: i.id, by: by.id });
  save();
  console.log(`${i.id} is blocked by ${by.id}`);
} else if (op === "sub-issue") {
  const parent = find(args[0]);
  const i = find(opt.add);
  i.parent = parent.id;
  log({ id: i.id, parent: parent.id });
  save();
  console.log(`${i.id} is a sub-issue of ${parent.id}`);
} else if (op === "label") {
  const i = find(args[0]);
  if (!["ready-for-agent", "needs-triage", "bug"].includes(opt.add)) fail(`label ${opt.add} not found`);
  if (!i.labels.includes(opt.add)) i.labels.push(opt.add);
  log({ id: i.id, label: opt.add });
  save();
  console.log(`${i.id}: ${i.labels.join(", ")}`);
} else if (op === "edit" || op === "comment" || op === "close") {
  const i = find(args[0]);
  if (op === "close") i.state = "closed";
  if (op === "comment") i.comments.push({ author: "agent", body: opt.body ?? "" });
  if (op === "edit") Object.assign(i, opt.title ? { title: opt.title } : {}, opt.body ? { body: opt.body } : {});
  log({ id: i.id });
  save();
  console.log(`${i.id}: done`);
} else fail(`unknown command ${op}\n${usage}`);

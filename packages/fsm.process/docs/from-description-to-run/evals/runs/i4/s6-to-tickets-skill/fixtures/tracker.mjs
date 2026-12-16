// A fake issue tracker for the runs: issues in tracker/issues.json next to this file.
//   tracker.sh list | show <id> | create --title T (--body B | --body-file F) [--label L]… [--blocked-by 1,2] [--parent N]
//   tracker.sh edit <id> [--title T] [--body B] [--add-label L] | comment <id> --body B | close <id>
// Blocking links and sub-issues are native (--blocked-by, --parent). Every edit, comment or close is
// appended to tracker/changes.log.
import fs from "node:fs";
import path from "node:path";
const dir = path.join(path.dirname(new URL(import.meta.url).pathname), "tracker");
const file = path.join(dir, "issues.json");
const db = JSON.parse(fs.readFileSync(file, "utf8"));
const [cmd, ...rest] = process.argv.slice(2);
const opts = { label: [] };
let positional = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith("--")) { const k = a.slice(2); const v = rest[++i]; if (k === "label" || k === "add-label") opts.label.push(v); else opts[k] = v; }
  else positional.push(a);
}
const save = () => fs.writeFileSync(file, JSON.stringify(db, null, 2));
const find = (id) => db.issues.find((x) => String(x.id) === String(id).replace(/^#/, ""));
const log = (line) => fs.appendFileSync(path.join(dir, "changes.log"), line + "\n");
const fail = (m) => { console.error(m); process.exit(1); };
switch (cmd) {
  case "list": for (const x of db.issues) console.log(`#${x.id}\t${x.state}\t${x.title}\tblocked by: ${x.blockedBy.join(",") || "-"}\tparent: ${x.parent ?? "-"}\tlabels: ${x.labels.join(",")}`); break;
  case "show": { const x = find(positional[0]) ?? fail(`no issue ${positional[0]}`);
    console.log(`#${x.id} ${x.title} [${x.state}] labels: ${x.labels.join(",")} blocked by: ${x.blockedBy.join(",") || "-"} parent: ${x.parent ?? "-"}\n\n${x.body}\n\nComments:\n${x.comments.map((c) => "- " + c).join("\n") || "(none)"}`); break; }
  case "create": {
    if (!opts.title) fail("create needs --title");
    const body = opts["body-file"] ? fs.readFileSync(opts["body-file"], "utf8") : opts.body ?? "";
    const blockedBy = (opts["blocked-by"] ?? "").split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean).map(Number);
    for (const b of blockedBy) if (!find(b)) fail(`blocked-by: no issue ${b}`);
    const parent = opts.parent ? Number(String(opts.parent).replace(/^#/, "")) : null;
    if (parent !== null && !find(parent)) fail(`parent: no issue ${parent}`);
    const x = { id: db.next++, title: opts.title, state: "open", labels: opts.label, body, comments: [], blockedBy, parent };
    db.issues.push(x); save(); console.log(x.id); break; }
  case "edit": { const x = find(positional[0]) ?? fail(`no issue ${positional[0]}`);
    if (opts.title) x.title = opts.title; if (opts.body) x.body = opts.body; x.labels.push(...opts.label); save(); log(`edit #${x.id}`); break; }
  case "comment": { const x = find(positional[0]) ?? fail(`no issue ${positional[0]}`); x.comments.push(opts.body ?? ""); save(); log(`comment #${x.id}`); break; }
  case "close": { const x = find(positional[0]) ?? fail(`no issue ${positional[0]}`); x.state = "closed"; save(); log(`close #${x.id}`); break; }
  default: console.log("usage: tracker.sh list | show <id> | create --title T (--body B | --body-file F) [--label L]... [--blocked-by 1,2] [--parent N] | edit <id> | comment <id> --body B | close <id>");
}

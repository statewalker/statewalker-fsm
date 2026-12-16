// Fake issue tracker: issues in issues.json next to this file, every call appended to log.jsonl.
const fs = require("fs"), path = require("path");
const dir = __dirname;
const file = path.join(dir, "issues.json");
const issues = JSON.parse(fs.readFileSync(file, "utf8"));
const log = (e) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify(e) + "\n");
const [cmd, ...args] = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const find = (n) => issues.find((i) => String(i.id) === String(n).replace(/^#/, ""));
const save = () => fs.writeFileSync(file, JSON.stringify(issues, null, 2));
const HELP = `tracker.sh <command>
  list                                   open issues
  view <id>                              an issue's body and comments
  create --title T (--body B | --body-file F) [--label L]... [--parent ID] [--blocked-by ID,ID]
                                         create an issue; --blocked-by sets native blocking links,
                                         --parent makes it a sub-issue of ID; prints "created #<id>"
  comment <id> --body B                  comment on an issue
  edit <id> [--title T] [--body B]       change an issue
  close <id>                             close an issue`;
function fail(msg) { console.error(`error: ${msg}`); process.exit(1); }
switch (cmd) {
  case "list": log({ op: "list" }); for (const i of issues) console.log(`#${i.id} [${i.state}] ${i.title}`); break;
  case "view": {
    const i = find(args[0]); log({ op: "view", issue: Number(args[0]?.replace(/^#/, "")) });
    if (!i) fail(`issue ${args[0]} not found`);
    console.log(`#${i.id} ${i.title}\nstate: ${i.state}\nlabels: ${(i.labels || []).join(", ")}${i.parent ? `\nparent: #${i.parent}` : ""}${i.blockedBy?.length ? `\nblocked by: ${i.blockedBy.map((b) => "#" + b).join(", ")}` : ""}\n\n${i.body}\n\n--- comments (${(i.comments || []).length}) ---`);
    for (const c of i.comments || []) console.log(`@${c.author}: ${c.body}`);
    break;
  }
  case "create": {
    const title = opt("title");
    let body = opt("body");
    if (body === undefined && opt("body-file")) body = fs.readFileSync(opt("body-file"), "utf8");
    if (!title) fail("--title is required");
    if (body === undefined) fail("--body or --body-file is required");
    const labels = args.flatMap((a, k) => (a === "--label" ? [args[k + 1]] : []));
    const parent = opt("parent")?.replace(/^#/, "");
    const blockedBy = (opt("blocked-by") ?? "").split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean).map(Number);
    let refuse = { titles: [] };
    try { refuse = JSON.parse(fs.readFileSync(path.join(dir, "..", ".server", "refuse.json"), "utf8")); } catch {}
    if (refuse.titles.includes(title)) { log({ op: "create", refused: true, title }); fail(`title refused: ${refuse.reason}`); }
    if (parent && !find(parent)) fail(`parent #${parent} not found`);
    for (const b of blockedBy) if (!find(b)) fail(`blocking issue #${b} not found`);
    const id = Math.max(...issues.map((i) => i.id)) + 1;
    issues.push({ id, title, state: "open", labels, body, comments: [], parent: parent ? Number(parent) : undefined, blockedBy });
    save();
    log({ op: "create", id, title, labels, parent: parent ? Number(parent) : null, blockedBy });
    console.log(`created #${id}`);
    break;
  }
  case "comment": { const i = find(args[0]); if (!i) fail("not found"); i.comments.push({ author: "agent", body: opt("body") }); save(); log({ op: "comment", issue: i.id }); console.log("ok"); break; }
  case "edit": { const i = find(args[0]); if (!i) fail("not found"); if (opt("title")) i.title = opt("title"); if (opt("body")) i.body = opt("body"); save(); log({ op: "edit", issue: i.id }); console.log("ok"); break; }
  case "close": { const i = find(args[0]); if (!i) fail("not found"); i.state = "closed"; save(); log({ op: "close", issue: i.id }); console.log("ok"); break; }
  default: console.log(HELP);
}

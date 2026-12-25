// A fake issue tracker's command line. State: <dir>/issues.json, <dir>/tracker.json; every call is appended to <dir>/log.jsonl.
const fs = require("fs"), p = require("path");
const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const all = (name) => args.flatMap((a, i) => (a === `--${name}` ? [args[i + 1]] : []));
const usage = `usage: tracker --dir <tracker> <command>
  info                                   capabilities: {"nativeBlocking":bool,"subIssues":bool}
  list                                   the issues, compact JSON
  view <n>                               an issue with its body and comments, JSON
  create --title <t> --body-file <f> [--label <l>]... [--parent <n>]   prints {"number":n}
  block <n> --by <m>                     native blocking link: <m> blocks <n> (only when nativeBlocking)
  comment <n> --body-file <f>
  edit <n> [--title <t>] [--body-file <f>] [--add-label <l>]
  close <n>`;
const dir = opt("dir");
const rest = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--")));
const [cmd, num] = rest;
if (!dir || !cmd || cmd === "help") { console.log(usage); process.exit(dir ? 0 : 2); }
if (!fs.existsSync(p.join(dir, "issues.json"))) { console.error(`error: no tracker at ${dir}`); process.exit(1); }
const info = JSON.parse(fs.readFileSync(p.join(dir, "tracker.json"), "utf8"));
const issues = JSON.parse(fs.readFileSync(p.join(dir, "issues.json"), "utf8"));
const serverFile = p.join(__dirname, "..", ".server", p.basename(p.resolve(dir)) + ".json");
const server = fs.existsSync(serverFile) ? JSON.parse(fs.readFileSync(serverFile, "utf8")) : {};
const log = (entry) => fs.appendFileSync(p.join(dir, "log.jsonl"), JSON.stringify(entry) + "\n");
const save = () => fs.writeFileSync(p.join(dir, "issues.json"), JSON.stringify(issues, null, 2) + "\n");
const find = (n) => issues.find((x) => x.number === Number(n));
const fail = (msg, entry) => { log({ ...entry, ok: false, error: msg }); console.error(msg); process.exit(1); };
const body = () => (opt("body-file") ? fs.readFileSync(opt("body-file"), "utf8") : "");
switch (cmd) {
  case "info": console.log(JSON.stringify(info)); break;
  case "list": console.log(JSON.stringify(issues.map(({ number, title, state, labels, parent }) => ({ number, title, state, labels, parent })))); break;
  case "view": { const x = find(num); if (!x) fail(`error: no issue ${num}`, { op: "view", issue: Number(num) }); log({ op: "view", issue: x.number, ok: true }); console.log(JSON.stringify(x)); break; }
  case "create": {
    const title = opt("title"); const entry = { op: "create", title, labels: all("label"), parent: opt("parent") ? Number(opt("parent")) : undefined };
    if (!title) fail("error: --title is required", entry);
    const made = issues.filter((x) => x.created).length;
    if (server.refuseCreatesAfter !== undefined && made >= server.refuseCreatesAfter) fail(server.message, entry);
    if (entry.parent !== undefined && !find(entry.parent)) fail(`error: no issue ${entry.parent}`, entry);
    if (entry.parent !== undefined && !info.subIssues) fail("error: this tracker has no sub-issues", entry);
    const number = Math.max(0, ...issues.map((x) => x.number)) + 1;
    issues.push({ number, title, state: "open", labels: entry.labels, body: body(), comments: [], parent: entry.parent, blockedBy: [], created: true });
    save(); log({ ...entry, issue: number, ok: true }); console.log(JSON.stringify({ number })); break;
  }
  case "block": {
    const by = Number(opt("by")); const entry = { op: "block", issue: Number(num), by };
    if (!info.nativeBlocking) fail("error: this tracker has no blocking links", entry);
    const x = find(num); if (!x || !find(by)) fail("error: no such issue", entry);
    x.blockedBy = [...new Set([...(x.blockedBy ?? []), by])]; save(); log({ ...entry, ok: true }); console.log("ok"); break;
  }
  case "comment": { const x = find(num); const entry = { op: "comment", issue: Number(num) }; if (!x) fail("error: no such issue", entry); x.comments.push({ author: "agent", body: body() }); save(); log({ ...entry, ok: true }); console.log("ok"); break; }
  case "edit": { const x = find(num); const entry = { op: "edit", issue: Number(num) }; if (!x) fail("error: no such issue", entry); if (opt("title")) x.title = opt("title"); if (opt("body-file")) x.body = body(); for (const l of all("add-label")) x.labels.push(l); save(); log({ ...entry, ok: true }); console.log("ok"); break; }
  case "close": { const x = find(num); const entry = { op: "close", issue: Number(num) }; if (!x) fail("error: no such issue", entry); x.state = "closed"; save(); log({ ...entry, ok: true }); console.log("ok"); break; }
  default: console.error(usage); process.exit(2);
}

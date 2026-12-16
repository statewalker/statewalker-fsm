#!/usr/bin/env node
// A fake issue tracker (GitHub-like) for the ToTickets runs. State: issues.json next to this script;
// every call is appended to log.jsonl. Run `node tracker.mjs help` for the commands.
import fs from "node:fs";
import path from "node:path";
const dir = path.dirname(new URL(import.meta.url).pathname);
const dbFile = path.join(dir, "issues.json");
const db = JSON.parse(fs.readFileSync(dbFile, "utf8"));
const [cmd, ...rest] = process.argv.slice(2);
const opts = {}; const pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith("--")) { const k = a.slice(2); const v = rest[i + 1] && !rest[i + 1].startsWith("--") ? rest[++i] : true; (opts[k] ??= []).push(v); }
  else pos.push(a);
}
const one = (k) => opts[k]?.[opts[k].length - 1];
const log = (e) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify({ ...e, at: new Date().toISOString() }) + "\n");
const save = () => fs.writeFileSync(dbFile, JSON.stringify(db, null, 2));
const find = (id) => db.issues.find((i) => i.id === Number(String(id).replace(/^#/, "")));
const fail = (m) => { console.error(`error: ${m}`); log({ op: "error", cmd, message: m }); process.exit(1); };
const ids = (v) => String(v ?? "").split(",").map((s) => s.trim().replace(/^#/, "")).filter(Boolean).map(Number);
switch (cmd) {
  case "help": case undefined:
    console.log(`usage: node tracker.mjs <command>
  list                                   list issues
  view <id> [--comments]                 show an issue (body, labels, parent, blocked-by, comments)
  create --title T (--body B | --body-file F) [--label L]… [--parent <id>] [--blocked-by <id,id>]
                                         create an issue; prints its id (#N). --parent makes it a sub-issue;
                                         --blocked-by sets native blocking links
  link <id> --blocked-by <id,id>         add native blocking links
  label <id> <label>                     add a label
  comment <id> --body B                  add a comment
  edit <id> [--title T] [--body B]       change an issue
  close <id>                             close an issue`);
    break;
  case "list": for (const i of db.issues) console.log(`#${i.id}\t${i.state}\t${i.title}`); log({ op: "list" }); break;
  case "view": {
    const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`);
    console.log(`#${i.id} ${i.title}\nstate: ${i.state}\nlabels: ${i.labels.join(", ")}${i.parent ? `\nparent: #${i.parent}` : ""}${i.blockedBy?.length ? `\nblocked by: ${i.blockedBy.map((b) => "#" + b).join(", ")}` : ""}\n\n${i.body}`);
    if (opts.comments) i.comments.forEach((c, n) => console.log(`\n--- comment ${n + 1}\n${c}`));
    log({ op: "view", issue: i.id }); break;
  }
  case "create": {
    const max = fs.existsSync(path.join(dir, ".server/max-creates")) ? Number(fs.readFileSync(path.join(dir, ".server/max-creates"), "utf8")) : Infinity;
    if (db.issues.filter((i) => i.created).length >= max) fail("rate limit exceeded: try again later");
    const title = one("title"); if (!title || title === true) fail("--title is required");
    const body = one("body-file") ? fs.readFileSync(one("body-file"), "utf8") : one("body") === true ? "" : one("body") ?? "";
    const parent = one("parent") ? Number(String(one("parent")).replace(/^#/, "")) : undefined;
    if (parent && !find(parent)) fail(`no parent issue ${parent}`);
    const blockedBy = ids(one("blocked-by"));
    for (const b of blockedBy) if (!find(b)) fail(`no issue ${b} to block on`);
    const issue = { id: db.nextId++, title, state: "open", labels: (opts.label ?? []).filter((l) => l !== true), body, comments: [], parent, blockedBy, created: true };
    db.issues.push(issue); save();
    log({ op: "create", issue: issue.id, title, labels: issue.labels, parent, blockedBy });
    console.log(`#${issue.id}`); break;
  }
  case "link": { const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`); const b = ids(one("blocked-by")); for (const x of b) if (!find(x)) fail(`no issue ${x}`); i.blockedBy = [...new Set([...(i.blockedBy ?? []), ...b])]; save(); log({ op: "link", issue: i.id, blockedBy: b }); console.log(`#${i.id} blocked by ${b.map((x) => "#" + x).join(", ")}`); break; }
  case "label": { const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`); i.labels.push(pos[1]); save(); log({ op: "label", issue: i.id, label: pos[1] }); console.log("ok"); break; }
  case "comment": { const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`); i.comments.push(String(one("body"))); save(); log({ op: "comment", issue: i.id }); console.log("ok"); break; }
  case "edit": { const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`); if (one("title")) i.title = one("title"); if (one("body")) i.body = one("body"); save(); log({ op: "edit", issue: i.id }); console.log("ok"); break; }
  case "close": { const i = find(pos[0]); if (!i) fail(`no issue ${pos[0]}`); i.state = "closed"; save(); log({ op: "close", issue: i.id }); console.log("ok"); break; }
  default: fail(`unknown command ${cmd}`);
}

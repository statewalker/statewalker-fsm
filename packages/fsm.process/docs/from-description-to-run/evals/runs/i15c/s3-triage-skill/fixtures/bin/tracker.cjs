// Fake issue tracker: a JSON store in ../tracker/<command>.json, each call appended to ../host/log.jsonl.
const fs = require("fs"), path = require("path");
const [name, cmd, ...args] = process.argv.slice(2);
const root = path.join(__dirname, "..");
const store = path.join(root, "tracker", `${name}.json`);
const db = JSON.parse(fs.readFileSync(store, "utf8"));
fs.mkdirSync(path.join(root, "host"), { recursive: true });
const log = (e) => fs.appendFileSync(path.join(root, "host", "log.jsonl"), JSON.stringify({ tracker: name, ...e }) + "\n");
const save = () => fs.writeFileSync(store, JSON.stringify(db, null, 2));
const out = (v) => process.stdout.write(JSON.stringify(v) + "\n");
const fail = (m) => { process.stderr.write(`error: ${m}\n`); process.exit(1); };
const item = (n) => db.items.find((i) => String(i.number) === String(n).replace(/^#/, "")) ?? fail(`no issue or pull request #${n}`);
const opts = (names) => { const o = {}; for (let i = 0; i < args.length; i++) if (names.includes(args[i])) (o[args[i]] ??= []).push(args[++i]); return o; };
const HELP = `usage: ${name} <command>
  config                          the tracker config: { prs (external PRs are a request surface), collaborators }
  list [--state open|closed|all]  issues and PRs (no body), JSON
  view <n>                        one issue or PR with body, comments, labels, locked, branch (PRs), JSON
  label <n> [--add <label>]... [--remove <label>]...   change labels, prints the labels
  comment <n> --body-file <file>  post a comment, prints { id }
  close <n>                       close the issue or PR`;
switch (cmd) {
  case "config": log({ op: "config" }); out(db.config); break;
  case "list": {
    const s = opts(["--state"])["--state"]?.[0] ?? "open";
    log({ op: "list", state: s });
    out(db.items.filter((i) => s === "all" || i.state === s).map(({ body, comments, ...rest }) => rest));
    break;
  }
  case "view": log({ op: "view", number: Number(args[0]) }); out(item(args[0])); break;
  case "label": {
    const i = item(args[0]); const o = opts(["--add", "--remove"]);
    for (const l of o["--remove"] ?? []) i.labels = i.labels.filter((x) => x !== l);
    for (const l of o["--add"] ?? []) if (!i.labels.includes(l)) i.labels.push(l);
    log({ op: "label", number: i.number, add: o["--add"] ?? [], remove: o["--remove"] ?? [] }); save(); out(i.labels); break;
  }
  case "comment": {
    const i = item(args[0]); const f = opts(["--body-file"])["--body-file"]?.[0] ?? fail("--body-file is required");
    const body = fs.readFileSync(f, "utf8");
    if (i.locked) { log({ op: "comment", number: i.number, refused: "locked" }); fail(`#${i.number} is locked: comments are limited to collaborators`); }
    const id = `c${i.number}-${i.comments.length + 1}`;
    i.comments.push({ id, author: "triage-bot", createdAt: "2026-12-01T09:00:00Z", body });
    log({ op: "comment", number: i.number, id, body }); save(); out({ id }); break;
  }
  case "close": { const i = item(args[0]); i.state = "closed"; log({ op: "close", number: i.number }); save(); out({ number: i.number, state: "closed" }); break; }
  default: process.stdout.write(HELP + "\n"); if (cmd && cmd !== "help") process.exit(2);
}

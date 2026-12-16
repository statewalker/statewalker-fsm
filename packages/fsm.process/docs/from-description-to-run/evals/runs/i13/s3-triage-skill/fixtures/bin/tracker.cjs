// A fake issue tracker over ../tracker/issues.json; every change is appended to ../tracker/log.jsonl.
const fs = require("fs"), path = require("path");
const dir = path.join(__dirname, "..", "tracker");
const file = path.join(dir, "issues.json"), log = path.join(dir, "log.jsonl");
const db = JSON.parse(fs.readFileSync(file, "utf8"));
const [cmd, ...args] = process.argv.slice(2);
const opt = (name) => { const out = []; args.forEach((a, i) => { if (a === name && args[i + 1] !== undefined) out.push(args[i + 1]); }); return out; };
const flag = (name) => args.includes(name);
const num = () => Number(String(args.find((a) => /^#?\d+$/.test(a)) ?? "").replace("#", ""));
const find = () => { const n = num(); const it = db.items.find((i) => i.number === n); if (!it) { console.error(`tracker: no issue or pull request #${n}`); process.exit(1); } return it; };
const save = (entry) => { fs.writeFileSync(file, JSON.stringify(db, null, 2)); fs.appendFileSync(log, JSON.stringify(entry) + "\n"); };
const now = () => new Date().toISOString();
const usage = `tracker: a command-line client of the project's issue tracker (issues and pull requests share numbers)
  tracker list [--state open|closed|all] [--label <label>] [--unlabeled]   one JSON line per item (number, kind, title, author, created, updated, labels, state)
  tracker view <n>                       the item as JSON: body, comments, labels, author, dates, kind (issue or pr), branch of a pr
  tracker label <n> [--add <label>]... [--remove <label>]...
  tracker comment <n> --body-file <file>
  tracker close <n> [--reason <text>]
  tracker reopen <n>`;
switch (cmd) {
  case "list": {
    const st = opt("--state")[0] ?? "open", lab = opt("--label")[0];
    db.items.filter((i) => st === "all" || i.state === st).filter((i) => !lab || i.labels.includes(lab)).filter((i) => !flag("--unlabeled") || i.labels.length === 0)
      .forEach(({ number, kind, title, author, created, updated, labels, state }) => console.log(JSON.stringify({ number, kind, title, author, created, updated, labels, state })));
    break; }
  case "view": { const it = find(); console.log(JSON.stringify(it, null, 2)); break; }
  case "label": { const it = find(); const add = opt("--add"), remove = opt("--remove");
    it.labels = it.labels.filter((l) => !remove.includes(l)); add.forEach((l) => { if (!it.labels.includes(l)) it.labels.push(l); }); it.updated = now();
    save({ op: "label", issue: it.number, add, remove, labels: it.labels }); console.log(`#${it.number} labels: ${it.labels.join(", ")}`); break; }
  case "comment": { const it = find(); const f = opt("--body-file")[0]; if (!f) { console.error("tracker: --body-file required"); process.exit(1); }
    const body = fs.readFileSync(f, "utf8"); it.comments.push({ author: "maintainer-bot", date: now(), body }); it.updated = now();
    save({ op: "comment", issue: it.number, body }); console.log(`#${it.number}: comment posted`); break; }
  case "close": { const it = find(); it.state = "closed"; it.updated = now(); save({ op: "close", issue: it.number, reason: opt("--reason")[0] ?? "" }); console.log(`#${it.number}: closed`); break; }
  case "reopen": { const it = find(); it.state = "open"; it.updated = now(); save({ op: "reopen", issue: it.number }); console.log(`#${it.number}: reopened`); break; }
  default: console.log(usage); if (cmd && cmd !== "help") process.exit(1);
}

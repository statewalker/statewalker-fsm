// A fake issue tracker's command line. Data: ../tracker (config.json, items/<n>.json); every call is logged to ../tracker/log.jsonl.
const fs = require("fs"), path = require("path");
const world = path.resolve(__dirname, "..");
const dir = path.join(world, "tracker");
const server = path.join(world, ".server", "locked.json");
const [cmd, ...args] = process.argv.slice(2);
const log = (entry) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify(entry) + "\n");
const file = (n) => path.join(dir, "items", `${Number(n)}.json`);
const load = (n) => { if (!/^\d+$/.test(String(n ?? "")) || !fs.existsSync(file(n))) { console.error(`tracker: no issue or pull request #${n}`); process.exit(1); } return JSON.parse(fs.readFileSync(file(n), "utf8")); };
const save = (it) => fs.writeFileSync(file(it.number), JSON.stringify(it, null, 2));
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const HELP = `tracker config                     the tracker's config (JSON)
tracker list                       open issues and pull requests (JSON, no bodies)
tracker view <n>                   one issue or pull request (JSON: body, comments, labels, author, dates, diff)
tracker comment <n> <file>         post the file's text as a comment
tracker label <n> --add <label>    add a label (repeat the call per label)
tracker label <n> --remove <label> remove a label
tracker close <n>                  close the issue or pull request`;
switch (cmd) {
  case "config": console.log(fs.readFileSync(path.join(dir, "config.json"), "utf8").trim()); break;
  case "list": {
    const items = fs.readdirSync(path.join(dir, "items")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, "items", f), "utf8")))
      .filter((i) => i.state === "open").sort((a, b) => a.number - b.number)
      .map(({ body, diff, comments, ...rest }) => ({ ...rest, comments: comments.map((c) => ({ author: c.author, at: c.at, firstLine: c.body.split("\n").find((l) => l.trim() && !l.startsWith(">")) ?? "" })) }));
    console.log(JSON.stringify(items)); log({ op: "list" }); break; }
  case "view": { const it = load(args[0]); console.log(JSON.stringify(it)); log({ op: "view", issue: it.number }); break; }
  case "comment": {
    const it = load(args[0]); const text = fs.readFileSync(args[1], "utf8");
    const locked = fs.existsSync(server) ? JSON.parse(fs.readFileSync(server, "utf8")) : [];
    if (locked.includes(it.number)) { log({ op: "comment", issue: it.number, refused: "locked" }); console.error(`tracker: #${it.number} is locked: comments are not allowed`); process.exit(1); }
    it.comments.push({ author: "triage-bot", at: new Date().toISOString(), body: text }); save(it);
    log({ op: "comment", issue: it.number, body: text }); console.log(`commented on #${it.number}`); break; }
  case "label": {
    const it = load(args[0]); const add = opt("--add"), remove = opt("--remove");
    if (!add && !remove) { console.error("tracker: label needs --add <label> or --remove <label>"); process.exit(2); }
    if (add && !it.labels.includes(add)) it.labels.push(add);
    if (remove) it.labels = it.labels.filter((l) => l !== remove);
    save(it); log({ op: "label", issue: it.number, add, remove, labels: it.labels }); console.log(JSON.stringify(it.labels)); break; }
  case "close": { const it = load(args[0]); it.state = "closed"; save(it); log({ op: "close", issue: it.number }); console.log(`closed #${it.number}`); break; }
  default: console.log(HELP);
}

// The fake tracker CLI: `tracker -R <project> <command> …`, state in data.json beside it, every call in log.jsonl.
import fs from "node:fs";
import path from "node:path";
const dir = path.dirname(new URL(import.meta.url).pathname);
const dataFile = path.join(dir, "data.json");
const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
const args = process.argv.slice(2);
const log = (op, extra = {}) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify({ op, ...extra }) + "\n");
const fail = (m) => { process.stderr.write(`tracker: ${m}\n`); process.exit(1); };
const r = args.indexOf("-R");
if (r < 0 || !args[r + 1]) fail("name the project with -R <owner/name>");
const project = args[r + 1];
args.splice(r, 2);
if (project !== data.project) fail(`no project ${project}`);
const [cmd, num, ...rest] = args;
const opt = (k) => { const out = []; rest.forEach((a, i) => a === k && rest[i + 1] !== undefined && out.push(rest[i + 1])); return out; };
const find = () => { const it = data.items.find((x) => x.number === Number(String(num).replace("#", ""))); if (!it) fail(`no item ${num}`); return it; };
const save = () => fs.writeFileSync(dataFile, JSON.stringify(data, null, 2));
const brief = (x) => ({ number: x.number, kind: x.kind, title: x.title, author: x.author, createdAt: x.createdAt, labels: x.labels, state: x.state,
  lastCommentAt: x.comments.at(-1)?.createdAt ?? null, lastCommentAuthor: x.comments.at(-1)?.author ?? null });
switch (cmd) {
  case "list": {
    log("list");
    const state = opt("--state")[0] ?? "open";
    console.log(JSON.stringify(data.items.filter((x) => state === "all" || x.state === state).map(brief)));
    break;
  }
  case "view": { const it = find(); log("view", { number: it.number }); const { diff, ...rest2 } = it; console.log(JSON.stringify(rest2)); break; }
  case "diff": { const it = find(); log("diff", { number: it.number }); if (it.kind !== "pr") fail(`#${it.number} is an issue`); process.stdout.write(it.diff); break; }
  case "label": {
    const it = find(); const add = opt("--add"), remove = opt("--remove");
    it.labels = it.labels.filter((l) => !remove.includes(l)).concat(add.filter((l) => !it.labels.includes(l)));
    save(); log("label", { number: it.number, add, remove }); console.log(JSON.stringify({ number: it.number, labels: it.labels })); break;
  }
  case "comment": {
    const it = find(); const file = opt("--body-file")[0]; if (!file) fail("comment needs --body-file <file>");
    const body = fs.readFileSync(file, "utf8"); const id = `c-${it.number}-${it.comments.length + 1}`;
    it.comments.push({ id, author: "triager", createdAt: "2026-03-20", body }); save();
    log("comment", { number: it.number, id, firstLine: body.split("\n")[0] }); console.log(JSON.stringify({ id })); break;
  }
  case "close": { const it = find(); it.state = "closed"; save(); log("close", { number: it.number }); console.log(JSON.stringify({ number: it.number, state: "closed" })); break; }
  default: fail("commands: list [--state open|closed|all] --json, view <n> --json, diff <n>, label <n> --add <label> --remove <label>, comment <n> --body-file <file>, close <n>");
}

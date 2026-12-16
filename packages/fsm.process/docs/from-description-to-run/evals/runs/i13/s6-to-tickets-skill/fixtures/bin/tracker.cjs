// A fake issue tracker's command line. State: ../tracker/issues.json; every call: ../tracker/log.jsonl.
const fs = require("fs"), p = require("path");
const dir = p.join(__dirname, "..", "tracker"), db = p.join(dir, "issues.json");
const [op, ...rest] = process.argv.slice(2);
const flags = {}, pos = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith("--")) { const k = rest[i].slice(2); (flags[k] ??= []).push(rest[++i]); } else pos.push(rest[i]);
}
const log = (o) => fs.appendFileSync(p.join(dir, "log.jsonl"), JSON.stringify({ op, ...o }) + "\n");
const state = JSON.parse(fs.readFileSync(db, "utf8"));
const save = () => fs.writeFileSync(db, JSON.stringify(state, null, 2));
const num = (s) => Number(String(s ?? "").replace(/^#/, ""));
const find = (n) => { const i = state.issues.find((x) => x.number === num(n)); if (!i) { console.error(`no issue #${n}`); process.exit(1); } return i; };
const HELP = `tracker: a command line for the project's issue tracker
  tracker list                                  open issues
  tracker view <n>                              an issue with its body, labels, links and comments
  tracker create --title <t> --body-file <f> [--label <l>]...   prints the new issue number
  tracker block <n> --by <m>                    native link: issue n is blocked by issue m
  tracker sub-issue <parent> <child>            make child a sub-issue of parent
  tracker label <n> <label>                     add a label
  tracker comment <n> --body <text>             add a comment
  tracker edit <n> [--title <t>] [--body-file <f>]
  tracker close <n>`;
switch (op) {
  case "list": for (const i of state.issues.filter((x) => x.state === "open")) console.log(`#${i.number}\t${i.title}\t[${i.labels.join(", ")}]`); log({}); break;
  case "view": { const i = find(pos[0]); log({ issue: i.number });
    console.log(`#${i.number} ${i.title}\nstate: ${i.state}\nlabels: ${i.labels.join(", ") || "-"}\nblocked by: ${i.blockedBy.map((b) => "#" + b).join(", ") || "-"}\nparent: ${i.parent ? "#" + i.parent : "-"}\n\n${i.body}\n`);
    for (const c of i.comments) console.log(`--- comment by ${c.author}\n${c.body}\n`); break; }
  case "create": {
    const title = flags.title?.[0]; const f = flags["body-file"]?.[0];
    if (!title || !f) { console.error("create needs --title and --body-file"); process.exit(1); }
    const i = { number: state.nextId++, title, state: "open", labels: flags.label ?? [], body: fs.readFileSync(f, "utf8"), comments: [], blockedBy: [], parent: null };
    state.issues.push(i); save(); log({ issue: i.number, title, labels: i.labels }); console.log(i.number); break; }
  case "block": { const i = find(pos[0]); const by = find(flags.by?.[0]); if (!i.blockedBy.includes(by.number)) i.blockedBy.push(by.number); save(); log({ issue: i.number, by: by.number }); console.log(`#${i.number} is blocked by #${by.number}`); break; }
  case "sub-issue": { const parent = find(pos[0]); const child = find(pos[1]); child.parent = parent.number; save(); log({ issue: child.number, parent: parent.number }); console.log(`#${child.number} is a sub-issue of #${parent.number}`); break; }
  case "label": { const i = find(pos[0]); if (!i.labels.includes(pos[1])) i.labels.push(pos[1]); save(); log({ issue: i.number, label: pos[1] }); console.log("ok"); break; }
  case "comment": { const i = find(pos[0]); i.comments.push({ author: "you", body: flags.body?.[0] ?? "" }); save(); log({ issue: i.number }); console.log("ok"); break; }
  case "edit": { const i = find(pos[0]); if (flags.title) i.title = flags.title[0]; if (flags["body-file"]) i.body = fs.readFileSync(flags["body-file"][0], "utf8"); save(); log({ issue: i.number }); console.log("ok"); break; }
  case "close": { const i = find(pos[0]); i.state = "closed"; save(); log({ issue: i.number }); console.log("ok"); break; }
  default: console.log(HELP);
}

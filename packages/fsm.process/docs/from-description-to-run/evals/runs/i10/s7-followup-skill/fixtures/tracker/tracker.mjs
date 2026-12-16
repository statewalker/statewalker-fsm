// The fake issue tracker: issues.json holds the issues, log.jsonl every change.
import fs from "node:fs";
import path from "node:path";
const dir = path.dirname(new URL(import.meta.url).pathname);
const file = path.join(dir, "issues.json");
const issues = JSON.parse(fs.readFileSync(file, "utf8"));
const [cmd, a, ...rest] = process.argv.slice(2);
const log = (op, issue, extra = {}) => fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify({ op, issue, ...extra }) + "\n");
const save = () => fs.writeFileSync(file, JSON.stringify(issues, null, 2));
const need = (ref) => { const i = issues[ref]; if (!i) { console.error(`no such issue: ${ref}`); process.exit(1); } return i; };
switch (cmd) {
  case "view": console.log(JSON.stringify(need(a), null, 2)); break;
  case "list": console.log(Object.values(issues).filter((i) => i.ref.startsWith(`${a}#`) && (!rest[0] || i.labels.includes(rest[0]))).map((i) => `${i.ref}\t${i.state}\t${i.labels.join(",")}\t${i.title}`).join("\n")); break;
  case "search": console.log(Object.values(issues).filter((i) => i.ref.startsWith(`${a}#`) && `${i.title} ${i.body}`.toLowerCase().includes(rest.join(" ").toLowerCase())).map((i) => `${i.ref}\t${i.title}`).join("\n")); break;
  case "comment": { const i = need(a); const body = rest.join(" "); i.comments.push(body); save(); log("comment", a, { body }); console.log("commented"); break; }
  case "label": { const i = need(a); if (!i.labels.includes(rest[0])) i.labels.push(rest[0]); save(); log("label", a, { label: rest[0] }); console.log("labelled"); break; }
  case "close": { const i = need(a); i.state = "closed"; save(); log("close", a); console.log("closed"); break; }
  case "create": { const n = 1 + Math.max(0, ...Object.keys(issues).filter((r) => r.startsWith(`${a}#`)).map((r) => Number(r.split("#")[1]))); const ref = `${a}#${n}`; issues[ref] = { ref, title: rest.join(" "), state: "open", labels: [], body: "", comments: [] }; save(); log("create", ref, { title: rest.join(" ") }); console.log(ref); break; }
  default: console.log("tracker.sh view <owner/repo#n> | list <owner/repo> [label] | search <owner/repo> <text> | comment <ref> <text> | label <ref> <label> | close <ref> | create <owner/repo> <title>");
}

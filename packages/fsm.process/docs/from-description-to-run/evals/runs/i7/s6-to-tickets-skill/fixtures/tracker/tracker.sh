#!/usr/bin/env bash
# A fake issue tracker: one JSON file per issue in issues/ next to this script.
#   tracker.sh list
#   tracker.sh view <n>
#   tracker.sh create --title <t> --body-file <f> [--label <l>]... [--parent <n>] [--blocked-by <n,n,...>]   prints the new number
# Blocking links and sub-issues are native fields (blockedBy, parent). There is no edit or close command.
exec node - "$(cd "$(dirname "$0")" && pwd)" "$@" <<'JS'
const fs = require("fs"), path = require("path");
const [dir, cmd, ...args] = process.argv.slice(2);
const issuesDir = path.join(dir, "issues");
const all = () => fs.readdirSync(issuesDir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(issuesDir, f), "utf8"))).sort((a, b) => a.number - b.number);
const fail = (m) => { console.error(m); process.exit(1); };
if (cmd === "list") { for (const i of all()) console.log(`#${i.number} [${i.state}] ${i.title}${i.parent ? ` (sub-issue of #${i.parent})` : ""}${i.blockedBy.length ? ` blocked by ${i.blockedBy.map((b) => "#" + b).join(", ")}` : ""} {${i.labels.join(", ")}}`); }
else if (cmd === "view") { const n = Number(String(args[0] ?? "").replace("#", "")); const i = all().find((x) => x.number === n); if (!i) fail(`no issue #${args[0]}`); console.log(JSON.stringify(i, null, 2)); }
else if (cmd === "create") {
  const o = { labels: [] };
  for (let k = 0; k < args.length; k += 2) { const [f, v] = [args[k], args[k + 1]];
    if (f === "--title") o.title = v; else if (f === "--body-file") o.body = fs.readFileSync(v, "utf8"); else if (f === "--label") o.labels.push(v);
    else if (f === "--parent") o.parent = Number(v.replace("#", "")); else if (f === "--blocked-by") o.blockedBy = v.split(",").filter(Boolean).map((x) => Number(x.trim().replace("#", ""))); else fail(`unknown option ${f}`); }
  if (!o.title || o.body === undefined) fail("create needs --title and --body-file");
  const existing = all(); const numbers = new Set(existing.map((i) => i.number));
  for (const b of o.blockedBy ?? []) if (!numbers.has(b)) fail(`blocked-by #${b} does not exist`);
  if (o.parent && !numbers.has(o.parent)) fail(`parent #${o.parent} does not exist`);
  const number = Math.max(0, ...numbers) + 1;
  const issue = { number, title: o.title, body: o.body, comments: [], labels: o.labels, state: "open", parent: o.parent ?? null, blockedBy: o.blockedBy ?? [] };
  fs.writeFileSync(path.join(issuesDir, `${number}.json`), JSON.stringify(issue, null, 2) + "\n");
  console.log(number);
} else fail("usage: tracker.sh list | view <n> | create --title t --body-file f [--label l] [--parent n] [--blocked-by n,n]");
JS

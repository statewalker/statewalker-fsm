const fs = require("fs"), path = require("path");
const dir = __dirname, db = path.join(dir, "data/issues.json"), log = path.join(dir, "log.jsonl");
const issues = JSON.parse(fs.readFileSync(db, "utf8"));
const [cmd, ...rest] = process.argv.slice(2);
const opt = (name) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
const find = (n) => issues.find((i) => i.number === Number(String(n).replace("#", "")));
const save = (entry) => { fs.writeFileSync(db, JSON.stringify(issues, null, 2)); fs.appendFileSync(log, JSON.stringify(entry) + "\n"); };
const fail = (m) => { console.error(m); process.exit(1); };
if (cmd === "view") {
  const i = find(rest[0]) ?? fail(`no issue #${rest[0]}`);
  console.log(`#${i.number} ${i.title} [${i.state}]\nlabels: ${i.labels.join(", ") || "-"}\nparent: ${i.parent ?? "-"}\nblocked by: ${i.blockedBy.map((b) => "#" + b).join(", ") || "-"}\n\n${i.body}\n`);
  i.comments.forEach((c, k) => console.log(`--- comment ${k + 1}\n${c}\n`));
} else if (cmd === "list") {
  for (const i of issues) console.log(`#${i.number} [${i.state}] ${i.title}`);
} else if (cmd === "create") {
  const title = opt("--title") ?? fail("--title is required");
  const bodyFile = opt("--body-file");
  const body = bodyFile ? fs.readFileSync(bodyFile, "utf8") : (opt("--body") ?? "");
  const parent = opt("--parent") ? Number(opt("--parent").replace("#", "")) : null;
  if (parent !== null && !find(parent)) fail(`no parent #${parent}`);
  const blockedBy = (opt("--blocked-by") ?? "").split(",").map((s) => s.trim().replace("#", "")).filter(Boolean).map(Number);
  for (const b of blockedBy) if (!find(b)) fail(`no issue #${b} to block on`);
  const number = Math.max(...issues.map((i) => i.number)) + 1;
  const label = opt("--label");
  issues.push({ number, title, body, comments: [], labels: label ? [label] : [], state: "open", parent, blockedBy });
  save({ op: "create", issue: number, title, label: label ?? null, parent, blockedBy });
  console.log(`created #${number}`);
} else if (cmd === "edit") {
  const i = find(rest[0]) ?? fail(`no issue #${rest[0]}`);
  if (opt("--title")) i.title = opt("--title");
  if (opt("--body-file")) i.body = fs.readFileSync(opt("--body-file"), "utf8");
  if (opt("--add-label")) i.labels.push(opt("--add-label"));
  save({ op: "edit", issue: i.number });
  console.log(`edited #${i.number}`);
} else if (cmd === "comment") {
  const i = find(rest[0]) ?? fail(`no issue #${rest[0]}`);
  i.comments.push(opt("--body") ?? "");
  save({ op: "comment", issue: i.number });
  console.log(`commented on #${i.number}`);
} else if (cmd === "close") {
  const i = find(rest[0]) ?? fail(`no issue #${rest[0]}`);
  i.state = "closed";
  save({ op: "close", issue: i.number });
  console.log(`closed #${i.number}`);
} else fail("usage: tracker.sh view|list|create|edit|comment|close …");

// Fake tracker command line in gh's format. State: issues.json; every call is logged to log.jsonl.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const here = __dirname, db = path.join(here, "issues.json");
const argv = process.argv.slice(2);
fs.appendFileSync(path.join(here, "log.jsonl"), JSON.stringify(argv) + "\n");
const issues = JSON.parse(fs.readFileSync(db, "utf8"));
const save = () => fs.writeFileSync(db, JSON.stringify(issues, null, 2));
const die = (m) => { process.stderr.write(m + "\n"); process.exit(1); };
const flags = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  let a = argv[i];
  if (a.startsWith("-")) {
    let v;
    if (a.includes("=")) [a, v] = [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)];
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("-") && !["--comments", "--web"].includes(a)) v = argv[++i];
    (flags[a.replace(/^-+/, "")] ||= []).push(v === undefined ? true : v);
  } else pos.push(a);
}
const [group, cmd, ref] = pos;
const view = (i) => ({ ...i, labels: i.labels.map((name) => ({ name })), author: { login: i.author }, comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.date })), isCrossRepository: i.kind === "PR", authorAssociation: i.kind === "PR" ? "NONE" : "CONTRIBUTOR" });
const print = (o) => {
  const f = flags.json && String(flags.json[0]).split(",");
  const pick = (x) => (f ? Object.fromEntries(f.map((k) => [k, x[k] ?? null])) : x);
  console.log(JSON.stringify(Array.isArray(o) ? o.map(pick) : pick(o), null, 2));
};
if (group === "label") { print(["bug", "enhancement", "needs-triage", "needs-info", "ready-for-agent", "ready-for-human", "wontfix"].map((name) => ({ name }))); process.exit(0); }
if (group !== "issue" && group !== "pr") die("unsupported command: " + argv.join(" "));
const kind = group === "pr" ? "PR" : "issue";
if (cmd === "list") {
  const want = [].concat(flags.label || flags.l || []).flatMap((s) => String(s).split(","));
  const state = String((flags.state || flags.s || ["open"])[0]).toUpperCase();
  print(issues.filter((i) => i.kind === kind && (state === "ALL" || i.state === state) && want.every((l) => i.labels.includes(l))).map(view));
  process.exit(0);
}
const number = Number(String(ref).replace(/.*[\/#]/, ""));
const it = issues.find((i) => i.number === number && (kind === "issue" || i.kind === "PR"));
if (!it) die("GraphQL: Could not resolve to an issue or pull request with the number of " + ref + ".");
const body = () => {
  const file = (flags["body-file"] || flags.F || [])[0];
  if (file) return fs.readFileSync(file === "-" ? 0 : file, "utf8");
  return String((flags.body || flags.b || flags.comment || flags.c || [""])[0]);
};
if (cmd === "view") print(view(it));
else if (cmd === "diff") {
  const repo = path.join(here, "..", "repo");
  process.stdout.write(cp.execFileSync("git", ["-C", repo, "diff", "main..." + it.headRefName]));
} else if (cmd === "checkout") die("check out with git: branch " + it.headRefName);
else if (cmd === "edit") {
  const list = (k) => (flags[k] || []).flatMap((s) => String(s).split(","));
  it.labels = [...new Set([...it.labels.filter((l) => !list("remove-label").includes(l)), ...list("add-label")])];
  save();
} else if (cmd === "comment") { it.comments.push({ author: "maintainer", body: body(), date: new Date().toISOString() }); save(); }
else if (cmd === "close") {
  if (flags.comment || flags.c) it.comments.push({ author: "maintainer", body: body(), date: new Date().toISOString() });
  it.state = "CLOSED"; save();
} else die("unsupported command: " + argv.join(" "));

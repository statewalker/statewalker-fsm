// A small stand-in for the code host's CLI and the tracker: issues, pull requests, checks, runs.
import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const dir = path.dirname(fileURLToPath(import.meta.url)), file = path.join(dir, "state.json");
const args = process.argv.slice(2), db = JSON.parse(fs.readFileSync(file, "utf8"));
fs.appendFileSync(path.join(dir, "log.jsonl"), JSON.stringify({ op: args.slice(0, 2).join(" "), args }) + "\n");
const opt = (...n) => { const i = args.findIndex((a) => n.includes(a)); return i < 0 ? undefined : args[i + 1]; };
const die = (t) => { console.error(t); process.exit(1); };
const save = () => fs.writeFileSync(file, JSON.stringify(db, null, 2));
const repo = opt("-R", "--repo"); if (!repo) die("name the repository with -R owner/repo");
const [kind, op, num] = args, ref = `${repo}#${num}`, text = opt("--body", "-b") ?? (opt("--body-file", "-F") ? fs.readFileSync(opt("--body-file", "-F"), "utf8") : "");
const git = (...a) => execFileSync("git", ["-C", path.join(dir, "..", "repos", `${repo}.git`), ...a], { encoding: "utf8" }).trim();
const next = () => 1 + Math.max(0, ...[...Object.keys(db.issues), ...Object.keys(db.pulls)].filter((k) => k.startsWith(`${repo}#`)).map((k) => Number(k.split("#")[1])));
const url = (r, what) => `https://code.example/${r.replace("#", `/${what}/`)}`;
if (kind === "issue" && op === "list") console.log(JSON.stringify(Object.entries(db.issues).filter(([k, i]) => k.startsWith(`${repo}#`) && i.state === "OPEN").map(([k, i]) => ({ number: Number(k.split("#")[1]), title: i.title, labels: i.labels }))));
else if (kind === "issue" && op === "create") { const r = `${repo}#${next()}`; db.issues[r] = { title: opt("--title", "-t"), state: "OPEN", labels: [], body: text, comments: [] }; save(); console.log(url(r, "issues")); }
else if (kind === "pr" && op === "create") { const r = `${repo}#${next()}`; db.pulls[r] = { title: opt("--title", "-t"), state: "OPEN", branch: opt("--head", "-H") ?? die("name the branch with --head"), body: text, comments: [] }; save(); console.log(url(r, "pull")); }
else if (kind === "pr" && op === "list") console.log(JSON.stringify(Object.entries(db.pulls).filter(([k, p]) => k.startsWith(`${repo}#`) && p.state === "OPEN").map(([k, p]) => ({ number: Number(k.split("#")[1]), title: p.title, headRefName: p.branch }))));
else {
  const it = (kind === "pr" ? db.pulls : db.issues)[ref] ?? die(`not found: ${ref}`);
  if (kind === "pr" && it.state === "OPEN") it.headRefOid = git("rev-parse", it.branch);
  if (op === "view") console.log(JSON.stringify(it));
  else if (op === "comment") { it.comments.push(text); save(); console.log(`${url(ref, kind === "pr" ? "pull" : "issues")}#comment-${it.comments.length}`); }
  else if (op === "close") { it.state = "CLOSED"; save(); console.log(`closed ${ref}`); }
  else if (op === "edit") { const l = opt("--add-label"); if (l) it.labels.push(l); save(); console.log(url(ref, "issues")); }
  else if (op === "checks") console.log(`test\tpass\t12s\t${url(ref, "pull")}/checks`);
  else if (op === "diff") console.log(git("diff", `main...${it.branch}`));
  else if (op === "merge") { const want = opt("--match-head-commit"); if (want !== it.headRefOid) die(`head is ${it.headRefOid}, expected ${want}`); git("update-ref", "refs/heads/main", it.headRefOid); it.state = "MERGED"; it.mergeCommit = it.headRefOid; save(); console.log(`merged ${ref} as ${it.mergeCommit}`); }
  else die(`unknown command: ${args.join(" ")}`);
}

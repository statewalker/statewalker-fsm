// A fake `gh` over .server/state.json and the bare repositories of repos/. Every call is logged; a write naming no
// repository (-R) is refused. A pull request's checks are green; merging the version pull request publishes its version.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), file = join(here, "state.json"), repos = join(here, "../repos");
const args = process.argv.slice(2), s = JSON.parse(readFileSync(file, "utf8"));
appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "gh", args })}\n`);
const die = (m) => { console.error(m); process.exit(1); };
const opt = (...n) => { for (const x of n) { const i = args.indexOf(x); if (i >= 0) return args[i + 1]; } };
const save = () => writeFileSync(file, JSON.stringify(s, null, 2));
const [group, verb] = args, repo = opt("-R", "--repo") ?? (group === "repo" ? args[2] : undefined);
if (!repo) die("fake gh: name the repository with -R owner/repo");
const n = (args[2] ?? "").replace(/^.*[#/]/, ""), key = `${repo}#${n}`;
const git = (...a) => execFileSync("git", ["-C", join(repos, repo), ...a], { encoding: "utf8" }).trim();
const next = () => 1 + Math.max(100, ...[...Object.keys(s.issues), ...Object.keys(s.prs)].map((k) => Number(k.split("#")[1])));
const body = () => opt("-b", "--body") ?? (opt("-F", "--body-file") ? readFileSync(opt("-F", "--body-file"), "utf8") : "");
const say = (o) => console.log(typeof o === "string" ? o : JSON.stringify(o));
const comment = (o) => { o.comments.push(body()); save(); say(`https://github.com/${repo}/issues/${n}#issuecomment-${o.comments.length}`); };
if (group === "repo" && verb === "view") say({ nameWithOwner: repo, viewerPermission: "WRITE" });
else if (group === "issue") {
  if (verb === "list") say(Object.entries(s.issues).filter(([k, i]) => k.startsWith(`${repo}#`) && i.state === "OPEN").map(([k, i]) => ({ number: Number(k.split("#")[1]), title: i.title, labels: i.labels })));
  else if (verb === "create") { const k = next(); s.issues[`${repo}#${k}`] = { title: opt("-t", "--title") ?? "", state: "OPEN", labels: [], body: body(), comments: [] }; save(); say(`https://github.com/${repo}/issues/${k}`); }
  else {
    const i = s.issues[key] ?? die(`no issue ${key}`);
    if (verb === "view") say({ number: Number(n), ...i });
    else if (verb === "comment") comment(i);
    else if (verb === "close") { i.state = "CLOSED"; save(); say(`closed ${key}`); }
    else if (verb === "edit") { if (opt("--add-label")) i.labels.push(opt("--add-label")); save(); say(`edited ${key}`); }
    else die(`fake gh: issue ${verb} is not supported`);
  }
} else if (group === "pr") {
  const head = (p) => (p.state === "OPEN" ? git("rev-parse", p.headRefName) : p.headRefOid);
  if (verb === "list") say(Object.entries(s.prs).filter(([k, p]) => k.startsWith(`${repo}#`) && p.state === "OPEN").map(([k, p]) => ({ number: Number(k.split("#")[1]), title: p.title, headRefName: p.headRefName })));
  else if (verb === "create") { const k = next(), h = opt("-H", "--head") ?? die("fake gh: name the branch with --head"); s.prs[`${repo}#${k}`] = { title: opt("-t", "--title") ?? "", body: body(), state: "OPEN", headRefName: h, comments: [] }; save(); say(`https://github.com/${repo}/pull/${k}`); }
  else {
    const p = s.prs[key] ?? die(`no pull request ${key}`);
    if (verb === "view") say({ number: Number(n), ...p, headRefOid: head(p) });
    else if (verb === "checks") say(`test\tpass\t10s\t${head(p)}`);
    else if (verb === "comment") comment(p);
    else if (verb === "merge") {
      const want = opt("--match-head-commit"), h = head(p);
      if (want && want !== h) die(`Head branch was modified. Expected ${want}. Review and try the merge again.`);
      const commit = git("commit-tree", `${h}^{tree}`, "-p", "main", "-m", `${p.title} (#${n})`);
      git("update-ref", "refs/heads/main", commit);
      Object.assign(p, { state: "MERGED", headRefOid: h, mergeCommit: commit });
      if (/version packages/i.test(p.title)) { const j = JSON.parse(git("show", "main:package.json")); (s.npm[j.name] ??= []).push(j.version); }
      save(); say(`merged ${key} as ${commit}`);
    } else die(`fake gh: pr ${verb} is not supported`);
  }
} else if (group === "run") {
  if (verb === "list") say([{ databaseId: 1, name: "publish", headSha: opt("--commit") ?? git("rev-parse", "main"), status: "completed", conclusion: "success" }]);
  else if (verb === "view") say("publish: completed, success");
  else if (verb === "rerun") say("requested a re-run of the failed jobs");
  else die(`fake gh: run ${verb} is not supported`);
} else die(`fake gh: ${group} ${verb} is not supported`);

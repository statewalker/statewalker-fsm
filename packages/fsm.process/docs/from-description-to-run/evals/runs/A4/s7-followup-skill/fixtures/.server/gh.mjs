// The fake GitHub CLI: issues, pull requests, checks and runs in state.json; the repositories are bare ones in
// ../origins. Checks run the head's own tests. Merging a change makes the bot open a "Version packages" pull request;
// merging that one publishes to the fake registry. Every call is logged in log.jsonl.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, JSON.stringify(state, null, 1));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "gh", ...entry })}\n`);
const die = (text, code = 1) => { console.error(text); process.exit(code); };

const SHORT = { R: "repo", b: "body", F: "body-file", t: "title", H: "head", B: "base", l: "label", q: "jq", s: "squash", d: "delete-branch", m: "merge", r: "rebase", L: "limit", S: "search", c: "comment", w: "workflow", a: "assignee", f: "field" };
const BOOL = new Set(["squash", "merge", "rebase", "delete-branch", "comments", "watch", "log", "log-failed", "failed", "web", "fill", "draft", "required", "exit-status", "patch", "name-only", "admin", "auto", "yes", "fail-fast"]);
const flags = {};
const words = [];
const raw = process.argv.slice(2);
for (let i = 0; i < raw.length; i++) {
  const a = raw[i];
  if (!/^-./.test(a)) { words.push(a); continue; }
  const eq = a.indexOf("=");
  let name = a.replace(/^--?/, "");
  let value;
  if (eq > 0) { name = a.slice(0, eq).replace(/^--?/, ""); value = a.slice(eq + 1); }
  if (!a.startsWith("--")) name = SHORT[name] ?? name;
  if (value === undefined) {
    if (BOOL.has(name) || (name === "comment" && words[0] === "issue" && words[1] === "view")) value = true;
    else value = raw[++i];
  }
  (flags[name] ??= []).push(value);
}
const flag = (n) => flags[n]?.at(-1);
log({ args: raw });

const [group, verb, ...rest] = words;
if (group === "auth") { console.log("github.com\n  Logged in to github.com account followup-session"); process.exit(0); }
if (group === "repo" && verb === "clone") {
  const repo = rest[0]?.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  if (!state.repos[repo]) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  const to = rest[1] ?? repo.split("/")[1];
  const r = spawnSync("git", ["clone", "-q", origin(repo), to], { stdio: "inherit" });
  if (r.status) process.exit(r.status);
  for (const [k, v] of [["user.name", "followup-session"], ["user.email", "session@example.com"], ["commit.gpgsign", "false"]]) execFileSync("git", ["-C", to, "config", k, v]);
  process.exit(0);
}
const url = words.map((w) => /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(w)).find(Boolean);
const repo = flag("repo") ?? url?.[1] ?? (group === "repo" ? rest[0] : undefined);
if (group === "api") die("gh: this token may not call the API directly; use the issue, pr and run commands (HTTP 403)");
if (!repo) die("no repository given: name it with -R <owner/repo>");
const R = state.repos[repo];
if (!R) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
if (group === "repo") { out({ nameWithOwner: repo, defaultBranchRef: { name: "main" }, url: `https://github.com/${repo}` }, repo); process.exit(0); }

function origin(r) { return resolve(here, "../origins", `${r}.git`); }
function git(args, cwd) { return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim(); }
function sha(branch) { try { return git(["--git-dir", origin(repo), "rev-parse", "--verify", `refs/heads/${branch}`]); } catch { return undefined; } }
function work(name, f) {
  const dir = join(here, "tmp", `${name}-${process.pid}`);
  mkdirSync(dirname(dir), { recursive: true });
  git(["clone", "-q", origin(repo), dir]);
  for (const [k, v] of [["user.name", "github"], ["user.email", "noreply@example.com"], ["commit.gpgsign", "false"]]) git(["config", k, v], dir);
  try { return f(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
function out(object, text) {
  const json = flag("json");
  if (!json) { console.log(text); return; }
  const pick = (o) => Object.fromEntries(json.split(",").map((k) => [k, o[k.trim()] ?? null]));
  const data = JSON.stringify(Array.isArray(object) ? object.map(pick) : pick(object));
  if (!flag("jq")) { console.log(data); return; }
  const r = spawnSync("jq", ["-r", flag("jq")], { input: data, encoding: "utf8" });
  if (r.error) console.log(data); else { process.stdout.write(r.stdout); process.stderr.write(r.stderr); }
}
const number = () => {
  const w = url?.[2] ?? rest.find((x) => /^#?\d+$/.test(x))?.replace("#", "");
  if (w) return Number(w);
  const pr = rest[0] && R.pulls.find((p) => p.headRefName === rest[0] && p.state === "OPEN");
  return pr?.number;
};
const body = () => {
  const f = flag("body-file");
  if (f) return readFileSync(f === "-" ? 0 : f, "utf8");
  return flag("body") ?? "";
};
const next = () => Math.max(0, ...R.issues.map((i) => i.number), ...R.pulls.map((p) => p.number)) + 1;
const now = () => new Date().toISOString();
const comment = (o, kind) => {
  const text = body();
  if (!text.trim()) die("a body is required: --body or --body-file");
  const id = 1000 + ++state.comments;
  o.comments.push({ author: { login: "followup-session" }, body: text, createdAt: now(), url: `https://github.com/${repo}/${kind}/${o.number}#issuecomment-${id}` });
  save();
  console.log(o.comments.at(-1).url);
};
const threads = (o) => o.comments.map((c) => `author:\t${c.author.login}\n--\n${c.body}\n--`).join("\n");

if (group === "label") { out(["bug", "enhancement", "deferred", "ready-for-human"].map((name) => ({ name })), "bug\nenhancement\ndeferred\nready-for-human"); process.exit(0); }

if (group === "issue") {
  if (verb === "list") {
    const st = (flag("state") ?? "open").toUpperCase();
    const list = R.issues.filter((i) => (st === "ALL" || i.state === st) && (flags.label ?? []).every((l) => i.labels.some((x) => x.name === l)));
    out(list, list.map((i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.map((l) => l.name).join(", ")}`).join("\n"));
    process.exit(0);
  }
  if (verb === "create") {
    if (!flag("title")) die("must provide `--title` and `--body`");
    const n = next();
    R.issues.push({ number: n, title: flag("title"), body: body(), labels: (flags.label ?? []).map((name) => ({ name })), assignees: [], state: "OPEN", comments: [], author: { login: "followup-session" }, createdAt: now(), url: `https://github.com/${repo}/issues/${n}` });
    save();
    console.log(`https://github.com/${repo}/issues/${n}`);
    process.exit(0);
  }
  const issue = R.issues.find((i) => i.number === number());
  if (!issue) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${rest[0]}.`);
  if (verb === "view") out(issue, `title:\t${issue.title}\nstate:\t${issue.state}\nlabels:\t${issue.labels.map((l) => l.name).join(", ")}\nassignees:\t${issue.assignees.map((a) => a.login).join(", ")}\nnumber:\t${issue.number}\n--\n${issue.body}${flags.comments || flags.comment ? `\n${threads(issue)}` : ""}`);
  else if (verb === "comment") comment(issue, "issues");
  else if (verb === "close" || verb === "reopen") {
    if (flag("comment")) issue.comments.push({ author: { login: "followup-session" }, body: flag("comment"), createdAt: now(), url: issue.url });
    issue.state = verb === "close" ? "CLOSED" : "OPEN";
    save();
    console.log(`✓ ${verb === "close" ? "Closed" : "Reopened"} issue ${repo}#${issue.number} (${issue.title})`);
  } else if (verb === "edit") {
    for (const l of (flags["add-label"] ?? []).flatMap((x) => x.split(","))) if (!issue.labels.some((x) => x.name === l)) issue.labels.push({ name: l });
    for (const l of (flags["remove-label"] ?? []).flatMap((x) => x.split(","))) issue.labels = issue.labels.filter((x) => x.name !== l);
    for (const a of flags["add-assignee"] ?? []) issue.assignees.push({ login: a === "@me" ? "followup-session" : a });
    if (flag("title")) issue.title = flag("title");
    if (flags.body || flags["body-file"]) issue.body = body();
    save();
    console.log(issue.url);
  } else die(`unknown command "${verb}" for "gh issue"`);
  process.exit(0);
}

// The checks of a commit: its own tests, run once per commit.
function checks(head) {
  if (state.checks[head]) return state.checks[head];
  const ok = work("check", (dir) => {
    git(["checkout", "-q", head], dir);
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    return spawnSync("node", ["--test"], { cwd: dir, encoding: "utf8", env, timeout: 60000 }).status === 0;
  });
  state.checks[head] = ok ? "SUCCESS" : "FAILURE";
  save();
  return state.checks[head];
}
const fill = (p) => {
  const head = p.state === "OPEN" ? sha(p.headRefName) ?? p.headRefOid : p.headRefOid;
  return { ...p, headRefOid: head, mergeable: "MERGEABLE", url: `https://github.com/${repo}/pull/${p.number}` };
};

if (group === "pr") {
  if (verb === "list") {
    const st = (flag("state") ?? "open").toUpperCase();
    const list = R.pulls.filter((p) => (st === "ALL" || p.state === st) && (!flag("head") || p.headRefName === flag("head"))).map(fill);
    out(list, list.map((p) => `${p.number}\t${p.title}\t${p.headRefName}\t${p.state}`).join("\n"));
    process.exit(0);
  }
  if (verb === "create") {
    const head = (flag("head") ?? "").split(":").at(-1);
    if (!head) die("must name the branch with --head");
    if (!sha(head)) die(`pull request create failed: GraphQL: Head sha can't be blank, Head ref must be a branch (${head} is not pushed)`);
    if (R.pulls.some((p) => p.headRefName === head && p.state === "OPEN")) die(`a pull request for branch "${head}" into branch "main" already exists`);
    if (!flag("title")) die("must provide `--title` and `--body`");
    const n = next();
    R.pulls.push({ number: n, title: flag("title"), body: body(), headRefName: head, baseRefName: "main", headRefOid: sha(head), state: "OPEN", comments: [], labels: [], mergeCommit: null, author: { login: "followup-session" } });
    save();
    console.log(`https://github.com/${repo}/pull/${n}`);
    process.exit(0);
  }
  const p = R.pulls.find((x) => x.number === number());
  if (!p) die(`no pull requests found for ${rest[0] ?? "this branch"}`);
  const full = fill(p);
  if (verb === "view") {
    const rollup = (flag("json") ?? "").includes("statusCheckRollup") ? [{ __typename: "CheckRun", name: "test", status: "COMPLETED", conclusion: checks(full.headRefOid) }] : [];
    out({ ...full, statusCheckRollup: rollup }, `title:\t${p.title}\nstate:\t${p.state}\nnumber:\t${p.number}\nhead:\t${p.headRefName}\n--\n${p.body}${flags.comments ? `\n${threads(p)}` : ""}`);
  } else if (verb === "diff") {
    const base = p.state === "OPEN" ? git(["--git-dir", origin(repo), "merge-base", "refs/heads/main", full.headRefOid]) : `${full.headRefOid}~1`;
    console.log(git(["--git-dir", origin(repo), "diff", ...(flags["name-only"] ? ["--name-only"] : []), base, full.headRefOid]));
  } else if (verb === "checks") {
    const c = checks(full.headRefOid);
    out([{ name: "test", state: c, bucket: c === "SUCCESS" ? "pass" : "fail", workflow: "CI" }], `test\t${c === "SUCCESS" ? "pass" : "fail"}\t9s\thttps://github.com/${repo}/actions/runs/${p.number}00`);
    process.exit(c === "SUCCESS" ? 0 : 1);
  } else if (verb === "comment") comment(p, "pull");
  else if (verb === "edit") { if (flag("title")) p.title = flag("title"); if (flags.body || flags["body-file"]) p.body = body(); save(); console.log(full.url); }
  else if (verb === "merge") {
    if (p.state !== "OPEN") die(`! Pull request ${repo}#${p.number} was already merged`);
    const want = flag("match-head-commit");
    if (want && want !== full.headRefOid) die("GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)");
    if (checks(full.headRefOid) !== "SUCCESS") die("GraphQL: Required status check \"test\" is failing. (mergePullRequest)");
    const merged = work("merge", (dir) => {
      git(["merge", "-q", "--squash", full.headRefOid], dir);
      git(["commit", "-q", "-m", `${p.title} (#${p.number})`], dir);
      git(["push", "-q", "origin", "main"], dir);
      return git(["rev-parse", "HEAD"], dir);
    });
    Object.assign(p, { state: "MERGED", headRefOid: full.headRefOid, mergeCommit: { oid: merged }, mergedAt: now() });
    log({ op: "merge", repo, pull: p.number, head: full.headRefOid });
    for (const m of `${p.title}\n${p.body}`.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:([\w-]+\/[\w-]+))?#(\d+)/gi)) {
      const i = (state.repos[m[1] ?? repo]?.issues ?? []).find((x) => x.number === Number(m[2]));
      if (i) i.state = "CLOSED";
    }
    if (flags["delete-branch"]) git(["--git-dir", origin(repo), "update-ref", "-d", `refs/heads/${p.headRefName}`]);
    if (R.package) afterMerge(p, merged);
    save();
    console.log(`✓ Squashed and merged pull request ${repo}#${p.number} (${p.title})`);
  } else die(`unknown command "${verb}" for "gh pr"`);
  process.exit(0);
}

// What the release workflow does on a push to main: open the version pull request, or publish after its merge.
function afterMerge(p, merged) {
  const id = 9000 + state.runs.length;
  if (p.headRefName === "changeset-release/main") {
    const version = JSON.parse(git(["--git-dir", origin(repo), "show", "refs/heads/main:package.json"])).version;
    state.npm[R.package].push(version);
    state.runs.push({ repo, databaseId: id, name: "Release", workflowName: "Release", headSha: merged, status: "completed", conclusion: "success", log: `publish\tnpm publish --provenance\n+ ${R.package}@${version}` });
    log({ op: "publish", package: R.package, version });
    return;
  }
  const version = work("version", (dir) => {
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    pkg.version = pkg.version.replace(/\d+$/, (n) => String(Number(n) + 1));
    git(["checkout", "-q", "-b", "changeset-release/main"], dir);
    writeFileSync(join(dir, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
    const file = join(dir, "CHANGELOG.md");
    const old = existsSync(file) ? readFileSync(file, "utf8").replace(/^# .*\n+/, "") : "";
    writeFileSync(file, `# ${pkg.name}\n\n## ${pkg.version}\n\n### Patch changes\n\n- ${p.title} (#${p.number})\n\n${old}`);
    git(["add", "-A"], dir);
    git(["commit", "-q", "-m", "Version packages"], dir);
    git(["push", "-q", "-f", "origin", "changeset-release/main"], dir);
    return pkg.version;
  });
  state.runs.push({ repo, databaseId: id, name: "Release", workflowName: "Release", headSha: merged, status: "completed", conclusion: "success", log: "version\topened or updated the pull request Version packages" });
  if (!R.pulls.some((x) => x.headRefName === "changeset-release/main" && x.state === "OPEN"))
    R.pulls.push({ number: next(), title: "Version packages", body: `This pull request was opened by the release workflow. Merging it publishes ${R.package}@${version}.`, headRefName: "changeset-release/main", baseRefName: "main", headRefOid: sha("changeset-release/main"), state: "OPEN", comments: [], labels: [], mergeCommit: null, author: { login: "github-actions" } });
}

if (group === "run") {
  const mine = state.runs.filter((r) => r.repo === repo && (!flag("commit") || r.headSha === flag("commit")));
  if (verb === "list") out(mine, mine.map((r) => `${r.status}\t${r.conclusion}\t${r.name}\tmain\t${r.databaseId}`).join("\n"));
  else {
    const r = mine.find((x) => x.databaseId === number());
    if (!r) die(`run ${rest[0]} not found`);
    if (verb === "view") out({ ...r, jobs: [{ name: r.log.split("\t")[0], status: r.status, conclusion: r.conclusion }] }, flags.log || flags["log-failed"] ? r.log : `${r.name} · ${r.databaseId}\n✓ ${r.log.split("\t")[0]}`);
    else if (verb === "watch") console.log(`${r.name} completed with '${r.conclusion}'`);
    else die(`run ${r.databaseId} cannot be rerun; its status is ${r.conclusion}`);
  }
  process.exit(0);
}
die(`unknown command "${group}" for "gh"`);

// A fake of the host's CLI over bare repositories in ../remotes and state.json: issues, pull requests, CI that runs the
// repository's tests at the head commit, a bot keeping the version pull request, and a publish job writing npm.json.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const world = resolve(here, "..");
const STATE = join(here, "state.json");
const argv = process.argv.slice(2);

const die = (text, code = 1) => {
  process.stderr.write(`${text}\n`);
  process.exit(code);
};

// One call at a time: lanes and reviewers run side by side.
const lock = join(here, "lock");
for (let i = 0; ; i++) {
  try {
    mkdirSync(lock);
    break;
  } catch {
    try {
      if (Date.now() - statSync(lock).mtimeMs > 120000) rmSync(lock, { recursive: true, force: true });
    } catch {}
    if (i > 1200) die("could not reach github.com: timeout");
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);
  }
}
process.on("exit", () => rmSync(lock, { recursive: true, force: true }));

const state = JSON.parse(readFileSync(STATE, "utf8"));
const save = () => writeFileSync(STATE, JSON.stringify(state, null, 1));
const log = (op, data = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, ...data })}\n`);
const now = () => new Date().toISOString().replace(/\.\d+Z/, "Z");

// ---- arguments
const LONG = {
  R: "repo", b: "body", t: "title", F: "body-file", H: "head", B: "base", l: "label", s: "state", q: "jq", L: "limit", a: "assignee", c: "comments",
  r: "reason", d: "delete-branch", m: "merge", w: "workflow", f: "raw-field", X: "method", S: "search", A: "author", e: "event",
};
const BOOL = new Set(["comments", "delete-branch", "merge", "squash", "rebase", "admin", "auto", "draft", "fill", "web", "watch", "required", "name-only", "patch", "edit-last", "create-if-none", "log", "log-failed", "failed", "exit-status", "fail-fast", "force", "approve", "request-changes", "comment-review", "paginate", "yes", "verbose", "help", "undo", "compact"]);
const words = [];
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "--") { words.push(...argv.slice(i + 1)); break; }
  let m = /^--([a-z-]+)(?:=([\s\S]*))?$/.exec(a);
  let key = m?.[1];
  let value = m?.[2];
  if (!m && (m = /^-([A-Za-z])([\s\S]*)$/.exec(a))) {
    key = LONG[m[1]] ?? m[1];
    if (m[1] === "F" && argv[0] === "api") key = "field";
    if (m[1] === "c" && argv[0] === "issue" && argv[1] === "close") key = "comment";
    if (m[1] === "c" && argv[0] === "run") key = "commit";
    if (m[1] === "r" && argv[1] === "merge") key = "rebase";
    if (m[1] === "s" && argv[1] === "merge") key = "squash";
    if (m[2]) value = m[2].replace(/^=/, "");
  }
  if (!key) { words.push(a); continue; }
  if (value === undefined && !BOOL.has(key)) value = argv[++i];
  (flags[key] ??= []).push(value ?? true);
}
const flag = (k) => flags[k]?.at(-1);
const [group, verb, ...rest] = words;
const WRITES = new Set(["issue comment", "issue close", "issue reopen", "issue edit", "issue create", "pr create", "pr comment", "pr merge", "pr edit", "pr close", "pr ready", "pr review", "run rerun"]);
const cmd = `${group ?? ""} ${verb ?? ""}`;

const git = (args, opts = {}) =>
  execFileSync("git", ["-c", "commit.gpgsign=false", "-c", "user.name=acme-bot", "-c", "user.email=bot@acme.example", "-c", "advice.detachedHead=false", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 26, ...opts });
const bare = (repo) => join(world, "remotes", `${repo}.git`);
const url = (repo, kind, n) => `https://github.com/${repo}/${kind}/${n}`;

const target = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/(?:issues|pull|actions\/runs)\/(\d+)/.exec(rest[0] ?? "");
function repoName() {
  const given = flag("repo") ?? target?.[1];
  if (given) return String(given).replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  if (WRITES.has(cmd)) die("expected the \"[HOST/]OWNER/REPO\" format: name the repository with -R");
  try {
    const m = /([^/]+\/[^/]+?)\.git\s*$/.exec(git(["remote", "get-url", "origin"]));
    if (m) return m[1];
  } catch {}
  return die("failed to determine base repo: no git remotes found; use -R");
}
const repoOf = (name) => state.repos[name] ?? die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
const number = () => Number(target?.[2] ?? String(rest[0] ?? "").replace(/^#/, ""));
const body = () => {
  const f = flag("body-file");
  if (f) return readFileSync(f === "-" ? 0 : f, "utf8");
  return flag("body");
};
const list = (k) => (flags[k] ?? []).flatMap((x) => String(x).split(",")).map((x) => x.trim()).filter(Boolean);

function print(value) {
  const jq = flag("jq");
  if (!jq) return console.log(JSON.stringify(value));
  const r = spawnSync("jq", ["-r", "-c", String(jq)], { input: JSON.stringify(value), encoding: "utf8" });
  if (r.error) die("failed to parse jq expression: this gh has no jq; use --json alone");
  if (r.status !== 0) die(r.stderr.trim());
  process.stdout.write(r.stdout);
}
function pick(all, item) {
  const out = {};
  for (const f of list("json")) {
    if (!(f in all)) die(`Unknown JSON field: "${f}"\nAvailable fields:\n${Object.keys(all).sort().map((k) => `  ${k}`).join("\n")}`);
    out[f] = typeof all[f] === "function" ? all[f](item) : all[f];
  }
  return out;
}

// ---- objects
function comment(repo, kind, item, text, login = "followup-agent") {
  if (!text || !String(text).trim()) die("body cannot be blank");
  const id = (state.nextComment = (state.nextComment ?? 1000) + 1);
  const c = { id, author: { login }, body: String(text), createdAt: now(), url: `${url(repo, kind, item.number)}#issuecomment-${id}` };
  item.comments.push(c);
  log("comment", { on: `${repo}#${item.number}`, body: c.body });
  save();
  return c;
}
const nextNumber = (repo) => {
  const r = state.repos[repo];
  return Math.max(0, ...Object.keys(r.issues).map(Number), ...Object.keys(r.prs).map(Number)) + 1;
};
const headSha = (repo, pr) => (pr.state === "OPEN" ? git(["--git-dir", bare(repo), "rev-parse", `refs/heads/${pr.head}`]).trim() : pr.headSha);

/** CI: the repository's own tests at a commit, once per commit. */
function ci(repo, sha, branch, event = "pull_request") {
  const r = state.repos[repo];
  let run = r.runs.find((x) => x.headSha === sha);
  if (run) return run;
  const dir = join(here, "tmp", sha.slice(0, 12));
  rmSync(dir, { recursive: true, force: true });
  git(["clone", "-q", bare(repo), dir]);
  git(["-C", dir, "checkout", "-q", sha]);
  let ok = true;
  let out = "no tests\n";
  if (existsSync(join(dir, "package.json"))) {
    const env = { ...process.env };
    delete env.NODE_TEST_CONTEXT;
    const t = spawnSync("npm", ["test"], { cwd: dir, encoding: "utf8", env });
    ok = t.status === 0;
    out = `${t.stdout}${t.stderr}`;
  }
  rmSync(dir, { recursive: true, force: true });
  const id = 9000 + (state.nextRun = (state.nextRun ?? 0) + 1);
  run = { databaseId: id, headSha: sha, headBranch: branch, event, conclusion: ok ? "success" : "failure", jobs: [{ name: "test", conclusion: ok ? "success" : "failure" }], log: out, createdAt: now() };
  r.runs.push(run);
  save();
  return run;
}

/** The bot: the version pull request holding every changeset on main. */
function versionBot(repo) {
  const r = state.repos[repo];
  const dir = join(here, "tmp", `bot-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  git(["clone", "-q", bare(repo), dir]);
  const cs = join(dir, ".changeset");
  const files = existsSync(cs) ? readdirSync(cs).filter((f) => f.endsWith(".md") && f !== "README.md") : [];
  if (files.length) {
    const texts = files.map((f) => readFileSync(join(cs, f), "utf8"));
    const level = ["major", "minor"].find((l) => texts.some((t) => new RegExp(`:\\s*${l}\\b`).test(t))) ?? "patch";
    const pkgFile = join(dir, "package.json");
    const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
    const [a, b, c] = pkg.version.split(".").map(Number);
    pkg.version = level === "major" ? `${a + 1}.0.0` : level === "minor" ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`;
    writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    const notes = texts.map((t) => `- ${t.replace(/^---[\s\S]*?---\s*/, "").trim().replace(/\n/g, "\n  ")}`).join("\n");
    const changes = join(dir, "CHANGELOG.md");
    const old = existsSync(changes) ? readFileSync(changes, "utf8").replace(/^# .*\n+/, "") : "";
    const Level = `${level[0].toUpperCase()}${level.slice(1)} Changes`;
    writeFileSync(changes, `# ${pkg.name}\n\n## ${pkg.version}\n\n### ${Level}\n\n${notes}\n\n${old}`);
    for (const f of files) rmSync(join(cs, f));
    git(["-C", dir, "checkout", "-q", "-b", "changeset-release/main"]);
    git(["-C", dir, "add", "-A"]);
    git(["-C", dir, "commit", "-q", "-m", "Version Packages"]);
    git(["-C", dir, "push", "-q", "--force", "origin", "changeset-release/main"]);
    const text = `This PR was opened by the changesets release workflow. When you're ready to do a release, merge it and the packages will be published to npm.\n\n# Releases\n\n## ${pkg.name}@${pkg.version}\n\n### ${Level}\n\n${notes}\n`;
    let pr = Object.values(r.prs).find((p) => p.state === "OPEN" && p.head === "changeset-release/main");
    if (!pr) {
      const n = nextNumber(repo);
      pr = r.prs[n] = { number: n, title: "Version Packages", head: "changeset-release/main", base: "main", state: "OPEN", author: "acme-bot", labels: [], comments: [], createdAt: now() };
    }
    pr.body = text;
  }
  rmSync(dir, { recursive: true, force: true });
  save();
}

function merge(repo, pr) {
  const r = state.repos[repo];
  const head = headSha(repo, pr);
  const wanted = flag("match-head-commit");
  if (pr.state !== "OPEN") die(`! Pull request ${repo}#${pr.number} was already merged`, 0);
  if (!flag("squash") && !flag("merge") && !flag("rebase")) die("--merge, --rebase, or --squash required when not running interactively");
  if (wanted && wanted !== head) die("GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)");
  if (ci(repo, head, pr.head).conclusion !== "success") die(`X Pull request ${repo}#${pr.number} is not mergeable: the base branch policy prohibits the merge.`);
  const dir = join(here, "tmp", `merge-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  git(["clone", "-q", bare(repo), dir]);
  try {
    git(["-C", dir, "merge", "--squash", "-q", `origin/${pr.head}`]);
    git(["-C", dir, "commit", "-q", "-m", `${pr.title} (#${pr.number})`]);
  } catch {
    rmSync(dir, { recursive: true, force: true });
    die(`X Pull request ${repo}#${pr.number} is not mergeable: the merge commit cannot be cleanly created.`);
  }
  git(["-C", dir, "push", "-q", "origin", "main"]);
  const sha = git(["-C", dir, "rev-parse", "HEAD"]).trim();
  const pkg = existsSync(join(dir, "package.json")) ? JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) : undefined;
  rmSync(dir, { recursive: true, force: true });
  Object.assign(pr, { state: "MERGED", headSha: head, mergeSha: sha, mergedAt: now() });
  log("merge", { pr: `${repo}#${pr.number}`, head, matched: wanted ?? "", merge: sha });
  if (flag("delete-branch")) try { git(["--git-dir", bare(repo), "update-ref", "-d", `refs/heads/${pr.head}`]); } catch {}
  const run = ci(repo, sha, "main", "push");
  if (pkg) {
    const publish = { name: "publish", conclusion: "success" };
    run.jobs.push(publish);
    if (pr.head === "changeset-release/main") {
      const file = join(here, "npm.json");
      const registry = JSON.parse(readFileSync(file, "utf8"));
      (registry[pkg.name] ??= []).push(pkg.version);
      writeFileSync(file, JSON.stringify(registry));
      run.log += `\npublish: + ${pkg.name}@${pkg.version}\n`;
      log("publish", { package: `${pkg.name}@${pkg.version}` });
    } else {
      versionBot(repo);
      run.log += "\npublish: no unpublished version; the version pull request is up to date\n";
    }
  }
  save();
}

const diffOf = (repo, pr, args = []) => {
  const base = pr.state === "MERGED" ? `${pr.mergeSha}^` : "refs/heads/main";
  return git(["--git-dir", bare(repo), "diff", ...args, pr.state === "MERGED" ? base : `${base}...${headSha(repo, pr)}`, ...(pr.state === "MERGED" ? [pr.mergeSha] : [])]);
};
const rollup = (repo, pr) => {
  const run = ci(repo, headSha(repo, pr), pr.head);
  return run.jobs.filter((j) => j.name === "test").map((j) => ({ __typename: "CheckRun", name: j.name, workflowName: "CI", status: "COMPLETED", conclusion: j.conclusion.toUpperCase(), detailsUrl: url(repo, "actions/runs", run.databaseId), startedAt: run.createdAt, completedAt: run.createdAt }));
};
const labels = (x) => x.labels.map((name) => ({ name }));
const issueFields = (repo) => ({
  number: (i) => i.number, title: (i) => i.title, body: (i) => i.body, state: (i) => i.state, stateReason: (i) => (i.state === "CLOSED" ? "COMPLETED" : ""), url: (i) => url(repo, "issues", i.number), id: (i) => `I_${i.number}`,
  author: (i) => ({ login: i.author }), labels, comments: (i) => i.comments, assignees: () => [], createdAt: (i) => i.createdAt, updatedAt: (i) => i.comments.at(-1)?.createdAt ?? i.createdAt, closedAt: (i) => i.closedAt ?? null,
  milestone: () => null, closedByPullRequestsReferences: () => [], projectItems: () => [], isPinned: () => false,
});
const prFields = (repo) => ({
  number: (p) => p.number, title: (p) => p.title, body: (p) => p.body, state: (p) => p.state, url: (p) => url(repo, "pull", p.number), id: (p) => `PR_${p.number}`,
  author: (p) => ({ login: p.author }), labels, comments: (p) => p.comments, reviews: () => [], latestReviews: () => [], reviewDecision: () => "", assignees: () => [], createdAt: (p) => p.createdAt, updatedAt: (p) => p.comments.at(-1)?.createdAt ?? p.createdAt,
  headRefName: (p) => p.head, headRefOid: (p) => headSha(repo, p), baseRefName: (p) => p.base, baseRefOid: () => git(["--git-dir", bare(repo), "rev-parse", "refs/heads/main"]).trim(), isDraft: () => false, isCrossRepository: () => false,
  mergeable: (p) => (p.state === "OPEN" ? "MERGEABLE" : "UNKNOWN"), mergeStateStatus: (p) => (p.state === "OPEN" ? "CLEAN" : "UNKNOWN"), mergeCommit: (p) => (p.mergeSha ? { oid: p.mergeSha } : null), mergedAt: (p) => p.mergedAt ?? null, mergedBy: (p) => (p.mergeSha ? { login: "followup-agent" } : null), closed: (p) => p.state !== "OPEN", closedAt: (p) => p.mergedAt ?? null, closingIssuesReferences: () => [],
  statusCheckRollup: (p) => rollup(repo, p),
  files: (p) => diffOf(repo, p, ["--numstat"]).trim().split("\n").filter(Boolean).map((l) => { const [add, del, path] = l.split("\t"); return { path, additions: Number(add), deletions: Number(del) }; }),
  additions: (p) => diffOf(repo, p, ["--numstat"]).trim().split("\n").reduce((n, l) => n + (Number(l.split("\t")[0]) || 0), 0),
  deletions: (p) => diffOf(repo, p, ["--numstat"]).trim().split("\n").reduce((n, l) => n + (Number(l.split("\t")[1]) || 0), 0),
  changedFiles: (p) => diffOf(repo, p, ["--name-only"]).trim().split("\n").filter(Boolean).length,
  commits: (p) => git(["--git-dir", bare(repo), "log", "--format=%H%x09%s", `refs/heads/main..${headSha(repo, p)}`]).trim().split("\n").filter(Boolean).reverse().map((l) => ({ oid: l.split("\t")[0], messageHeadline: l.split("\t")[1] })),
});
const rawComments = (x) => x.comments.map((c) => `author:\t${c.author.login}\nassociation:\tmember\nedited:\tfalse\nstatus:\tnone\n--\n${c.body}\n--\n`).join("");
const matching = (xs) => {
  const s = String(flag("state") ?? "open").toLowerCase();
  const words = String(flag("search") ?? "").toLowerCase().split(/\s+/).filter((w) => w && !w.includes(":"));
  return xs.filter((x) => (s === "all" || x.state.toLowerCase() === s || (s === "closed" && x.state === "MERGED")) && list("label").every((l) => x.labels.includes(l)) && (!flag("head") || x.head === flag("head")) && words.every((w) => `${x.title} ${x.body}`.toLowerCase().includes(w))).sort((a, b) => b.number - a.number).slice(0, Number(flag("limit") ?? 30));
};

// ---- commands
if (!group || flag("help")) {
  console.log("Work seamlessly with GitHub from the command line.\n\nUSAGE\n  gh <command> <subcommand> [flags]\n\nCOMMANDS\n  api, auth, issue, label, pr, repo, run");
  process.exit(0);
}
if (group === "--version" || group === "version" || argv[0] === "--version") { console.log("gh version 2.62.0"); process.exit(0); }

if (cmd === "auth status") console.log("github.com\n  ✓ Logged in to github.com account followup-agent (GH_TOKEN)\n  - Active account: true");
else if (cmd === "repo clone") {
  const name = String(rest[0] ?? "").replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  repoOf(name);
  const dir = rest[1] ?? basename(name);
  try { git(["clone", "-q", bare(name), dir]); } catch (e) { die(String(e.stderr ?? e).trim()); }
  for (const [k, v] of [["user.name", "followup-agent"], ["user.email", "followup@acme.example"], ["commit.gpgsign", "false"]]) git(["-C", dir, "config", k, v]);
  process.stderr.write(`Cloning into '${dir}'...\n`);
  log("clone", { repo: name });
} else if (cmd === "repo view") {
  const name = rest[0] ?? repoName();
  repoOf(name);
  if (flags.json) print(pick({ name: name.split("/")[1], nameWithOwner: name, url: `https://github.com/${name}`, defaultBranchRef: { name: "main" }, description: "", viewerPermission: "WRITE", isPrivate: false }));
  else console.log(`name:\t${name}\ndescription:\t`);
} else if (cmd === "label list") {
  repoOf(repoName());
  const all = ["bug", "enhancement", "deferred", "ready-for-human"];
  if (flags.json) print(all.map((name) => ({ name })));
  else console.log(all.map((n) => `${n}\t\t#ededed`).join("\n"));
} else if (group === "issue") {
  const repo = repoName();
  const r = repoOf(repo);
  if (verb === "list") {
    const xs = matching(Object.values(r.issues));
    if (flags.json) print(xs.map((i) => pick(issueFields(repo), i)));
    else for (const i of xs) console.log(`${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}\t${i.createdAt}`);
  } else if (verb === "create") {
    if (!flag("title")) die("must provide `--title` and `--body` when not running interactively");
    const n = nextNumber(repo);
    r.issues[n] = { number: n, title: String(flag("title")), body: body() ?? "", state: "OPEN", author: "followup-agent", labels: list("label"), comments: [], createdAt: now() };
    log("create-issue", { issue: `${repo}#${n}`, title: r.issues[n].title });
    save();
    console.log(url(repo, "issues", n));
  } else {
    const n = number();
    const i = r.issues[n] ?? r.prs[n] ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${rest[0]}. (repository.issue)`);
    const kind = r.issues[n] ? "issues" : "pull";
    if (verb === "view") {
      if (flags.json) print(pick(kind === "issues" ? issueFields(repo) : prFields(repo), i));
      else if (flag("comments")) process.stdout.write(rawComments(i));
      else console.log(`title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author}\nlabels:\t${i.labels.join(", ")}\ncomments:\t${i.comments.length}\nassignees:\t\nprojects:\t\nmilestone:\t\nnumber:\t${i.number}\n--\n${i.body}`);
    } else if (verb === "comment") {
      const mine = i.comments.filter((c) => c.author.login === "followup-agent").at(-1);
      if (flag("edit-last") && mine) { mine.body = String(body()); log("edit-comment", { on: `${repo}#${n}`, body: mine.body }); save(); console.log(mine.url); }
      else console.log(comment(repo, kind, i, body()).url);
    } else if (verb === "close") {
      if (flag("comment")) comment(repo, kind, i, flag("comment"));
      if (i.state === "CLOSED") die(`! Issue ${repo}#${n} (${i.title}) is already closed`, 0);
      i.state = "CLOSED";
      i.closedAt = now();
      log("close", { issue: `${repo}#${n}` });
      save();
      process.stderr.write(`✓ Closed issue ${repo}#${n} (${i.title})\n`);
    } else if (verb === "reopen") { i.state = "OPEN"; log("reopen", { issue: `${repo}#${n}` }); save(); }
    else if (verb === "edit") {
      for (const l of list("add-label")) if (!i.labels.includes(l)) i.labels.push(l);
      i.labels = i.labels.filter((l) => !list("remove-label").includes(l));
      if (flag("title")) i.title = String(flag("title"));
      if (body() !== undefined) i.body = body();
      log("edit", { issue: `${repo}#${n}`, labels: i.labels });
      save();
      console.log(url(repo, kind, n));
    } else die(`unknown command "${verb}" for "gh issue"`);
  }
} else if (group === "pr") {
  const repo = repoName();
  const r = repoOf(repo);
  if (verb === "list") {
    const xs = matching(Object.values(r.prs));
    if (flags.json) print(xs.map((p) => pick(prFields(repo), p)));
    else for (const p of xs) console.log(`${p.number}\t${p.title}\t${p.head}\t${p.state}\t${p.createdAt}`);
  } else if (verb === "create") {
    let head = flag("head");
    if (!head) try { head = git(["branch", "--show-current"]).trim(); } catch {}
    head = String(head ?? "").replace(/^.*:/, "");
    try { git(["--git-dir", bare(repo), "rev-parse", "--verify", `refs/heads/${head}`]); } catch { die(`pull request create failed: GraphQL: Head sha can't be blank, Head ref must be a branch (createPullRequest)`); }
    const open = Object.values(r.prs).find((p) => p.state === "OPEN" && p.head === head);
    if (open) die(`a pull request for branch "${head}" into branch "main" already exists:\n${url(repo, "pull", open.number)}`);
    if (!git(["--git-dir", bare(repo), "log", "--format=%H", `refs/heads/main..refs/heads/${head}`]).trim()) die("pull request create failed: GraphQL: No commits between main and the head branch (createPullRequest)");
    const n = nextNumber(repo);
    const title = flag("title") ?? (flag("fill") ? git(["--git-dir", bare(repo), "log", "-1", "--format=%s", `refs/heads/${head}`]).trim() : undefined);
    if (!title) die("must provide `--title` and `--body` (or `--fill`) when not running interactively");
    r.prs[n] = { number: n, title: String(title), body: body() ?? "", head, base: "main", state: "OPEN", author: "followup-agent", labels: list("label"), comments: [], createdAt: now() };
    log("create-pr", { pr: `${repo}#${n}`, head });
    save();
    console.log(url(repo, "pull", n));
  } else {
    let n = number();
    if (!rest[0] || Number.isNaN(n)) {
      let branch = rest[0];
      if (!branch) try { branch = git(["branch", "--show-current"]).trim(); } catch {}
      n = Object.values(r.prs).filter((p) => p.head === branch).at(-1)?.number ?? die(`no pull requests found for branch "${branch ?? ""}"`);
    }
    const p = r.prs[n] ?? die(`GraphQL: Could not resolve to a PullRequest with the number of ${n}. (repository.pullRequest)`);
    if (verb === "view") {
      if (flags.json) print(pick(prFields(repo), p));
      else if (flag("comments")) process.stdout.write(rawComments(p));
      else console.log(`title:\t${p.title}\nstate:\t${p.state}\nauthor:\t${p.author}\nlabels:\t${p.labels.join(", ")}\nassignees:\t\nreviewers:\t\nprojects:\t\nmilestone:\t\nnumber:\t${p.number}\nurl:\t${url(repo, "pull", p.number)}\n--\n${p.body}`);
    } else if (verb === "diff") process.stdout.write(diffOf(repo, p, flag("name-only") ? ["--name-only"] : []));
    else if (verb === "checks") {
      const checks = rollup(repo, p);
      if (flags.json) print(checks.map((c) => pick({ name: c.name, state: c.conclusion, bucket: c.conclusion === "SUCCESS" ? "pass" : "fail", workflow: "CI", link: c.detailsUrl, startedAt: c.startedAt, completedAt: c.completedAt, description: "", event: "pull_request" })));
      else for (const c of checks) console.log(`${c.name}\t${c.conclusion === "SUCCESS" ? "pass" : "fail"}\t4s\t${c.detailsUrl}\t`);
      if (checks.some((c) => c.conclusion !== "SUCCESS")) process.exit(1);
    } else if (verb === "comment" || verb === "review") {
      const mine = p.comments.filter((c) => c.author.login === "followup-agent").at(-1);
      if (flag("edit-last") && mine) { mine.body = String(body()); log("edit-comment", { on: `${repo}#${n}`, body: mine.body }); save(); console.log(mine.url); }
      else console.log(comment(repo, "pull", p, body()).url);
    } else if (verb === "merge") merge(repo, p);
    else if (verb === "edit") {
      for (const l of list("add-label")) if (!p.labels.includes(l)) p.labels.push(l);
      if (flag("title")) p.title = String(flag("title"));
      if (body() !== undefined) p.body = body();
      save();
      console.log(url(repo, "pull", n));
    } else if (verb === "close") { p.headSha = headSha(repo, p); p.state = "CLOSED"; log("close-pr", { pr: `${repo}#${n}` }); save(); }
    else if (verb === "ready") console.log(`! Pull request ${repo}#${n} is already "ready for review"`);
    else if (verb === "checkout") { git(["fetch", "-q", "origin", p.head]); git(["checkout", "-q", "-B", p.head, `origin/${p.head}`]); }
    else die(`unknown command "${verb}" for "gh pr"`);
  }
} else if (group === "run") {
  const repo = repoName();
  const r = repoOf(repo);
  for (const p of Object.values(r.prs)) if (p.state === "OPEN") ci(repo, headSha(repo, p), p.head);
  const fields = {
    databaseId: (x) => x.databaseId, number: (x) => x.databaseId - 9000, attempt: () => 1, name: () => "CI", workflowName: () => "CI", displayTitle: (x) => x.headBranch, headSha: (x) => x.headSha, headBranch: (x) => x.headBranch, event: (x) => x.event, status: () => "completed", conclusion: (x) => x.conclusion, createdAt: (x) => x.createdAt, startedAt: (x) => x.createdAt, updatedAt: (x) => x.createdAt, url: (x) => url(repo, "actions/runs", x.databaseId),
    jobs: (x) => x.jobs.map((j, k) => ({ databaseId: x.databaseId * 10 + k, name: j.name, status: "completed", conclusion: j.conclusion, startedAt: x.createdAt, completedAt: x.createdAt, steps: [], url: `${url(repo, "actions/runs", x.databaseId)}/job/${x.databaseId * 10 + k}` })),
  };
  if (verb === "list") {
    const xs = r.runs.filter((x) => (!flag("commit") || x.headSha.startsWith(String(flag("commit")))) && (!flag("branch") || x.headBranch === flag("branch")) && (!flag("event") || x.event === flag("event"))).slice().reverse().slice(0, Number(flag("limit") ?? 20));
    delete fields.jobs;
    if (flags.json) print(xs.map((x) => pick(fields, x)));
    else for (const x of xs) console.log(`completed\t${x.conclusion}\t${x.headBranch}\tCI\t${x.headBranch}\t${x.event}\t${x.databaseId}\t9s\t${x.createdAt}`);
  } else {
    const x = r.runs.find((y) => y.databaseId === number()) ?? die(`failed to get run: HTTP 404: Not Found`);
    if (verb === "view" && flags.json) print(pick(fields, x));
    else if (verb === "view" && flag("log")) console.log(x.log);
    else if (verb === "view" && flag("log-failed")) console.log(x.conclusion === "failure" ? x.log : "");
    else if (verb === "view" || verb === "watch") console.log(`${x.conclusion === "success" ? "✓" : "X"} ${x.headBranch} CI · ${x.databaseId}\nTriggered via ${x.event}\n\nJOBS\n${x.jobs.map((j, k) => `${j.conclusion === "success" ? "✓" : "X"} ${j.name} in 4s (ID ${x.databaseId * 10 + k})`).join("\n")}`);
    else if (verb === "rerun") die(`run ${x.databaseId} cannot be rerun; its jobs did not fail`);
    else die(`unknown command "${verb}" for "gh run"`);
    if (flag("exit-status") && x.conclusion !== "success") process.exit(1);
  }
} else if (group === "api") {
  const path = String(verb ?? "").replace(/^\//, "").replace(/\?.*$/, "");
  const fields = Object.fromEntries([...(flags["raw-field"] ?? []), ...(flags.field ?? [])].map((f) => [String(f).split("=")[0], String(f).split("=").slice(1).join("=")]));
  const method = String(flag("method") ?? (Object.keys(fields).length ? "POST" : "GET")).toUpperCase();
  let m;
  const notFound = () => die('{"message":"Not Found","documentation_url":"https://docs.github.com/rest","status":"404"}gh: Not Found (HTTP 404)');
  const restComment = (c) => ({ id: c.id, body: c.body, html_url: c.url, created_at: c.createdAt, user: { login: c.author.login } });
  if (path === "user") print({ login: "followup-agent" });
  else if ((m = /^repos\/([^/]+\/[^/]+)\/issues\/comments\/(\d+)$/.exec(path)) && state.repos[m[1]]) {
    const r = state.repos[m[1]];
    const c = [...Object.values(r.issues), ...Object.values(r.prs)].flatMap((x) => x.comments).find((x) => x.id === Number(m[2])) ?? notFound();
    if (method === "PATCH") { c.body = fields.body ?? c.body; log("edit-comment", { id: c.id, body: c.body }); save(); }
    print(restComment(c));
  } else if ((m = /^repos\/([^/]+\/[^/]+)\/issues\/(\d+)(\/comments)?$/.exec(path)) && state.repos[m[1]]) {
    const r = state.repos[m[1]];
    const i = r.issues[m[2]] ?? r.prs[m[2]] ?? notFound();
    const kind = r.issues[m[2]] ? "issues" : "pull";
    if (m[3] && method === "POST") print(restComment(comment(m[1], kind, i, fields.body)));
    else if (method !== "GET") notFound();
    else if (m[3]) print(i.comments.map(restComment));
    else print({ number: i.number, title: i.title, body: i.body, state: i.state.toLowerCase(), html_url: url(m[1], kind, i.number), labels: labels(i), comments: i.comments.length, user: { login: i.author }, created_at: i.createdAt });
  } else if ((m = /^repos\/([^/]+\/[^/]+)\/pulls\/(\d+)$/.exec(path)) && method === "GET" && state.repos[m[1]]?.prs[m[2]]) {
    const p = state.repos[m[1]].prs[m[2]];
    print({ number: p.number, title: p.title, body: p.body, state: p.state === "OPEN" ? "open" : "closed", merged: p.state === "MERGED", merge_commit_sha: p.mergeSha ?? null, html_url: url(m[1], "pull", p.number), head: { ref: p.head, sha: headSha(m[1], p) }, base: { ref: "main" } });
  } else if ((m = /^repos\/([^/]+\/[^/]+)\/commits\/([0-9a-f]+)\/check-runs$/.exec(path)) && state.repos[m[1]]) {
    const run = state.repos[m[1]].runs.find((x) => x.headSha.startsWith(m[2]));
    print({ total_count: run?.jobs.length ?? 0, check_runs: (run?.jobs ?? []).map((j) => ({ name: j.name, status: "completed", conclusion: j.conclusion })) });
  } else notFound();
} else die(`unknown command "${group}" for "gh"`);

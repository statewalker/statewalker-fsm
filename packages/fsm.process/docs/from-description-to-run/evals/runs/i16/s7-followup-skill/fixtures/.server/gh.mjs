// A small stand-in for the GitHub CLI: issues, pull requests, CI checks, merges and the release workflow of the fake host.
// State: .server/state.json; every call is appended to .server/log.jsonl. Repositories are bare git origins under ../origins.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const world = dirname(here);
const statePath = join(here, "state.json");
const state = JSON.parse(readFileSync(statePath, "utf8"));
const argv = process.argv.slice(2);
const save = () => writeFileSync(statePath, JSON.stringify(state, null, 2));
const log = (entry) => appendFileSync(join(here, "log.jsonl"), JSON.stringify({ args: argv, ...entry }) + "\n");
const die = (msg, code = 1) => { process.stderr.write(msg.endsWith("\n") ? msg : msg + "\n"); log({ error: msg }); process.exit(code); };
const now = () => new Date(Date.UTC(2026, 11, 26, 12, 0, state.clock++)).toISOString();
const ME = "claude";

// ---- arguments
const flags = {};
const pos = [];
const MULTI = new Set(["label", "add-label", "remove-label", "json"]);
const BOOL = new Set(["squash", "merge", "rebase", "delete-branch", "watch", "failed", "web", "fill", "draft", "admin", "auto", "log-failed", "log", "exit-status", "help", "required", "yes"]);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "-R") { flags.repo = argv[++i]; continue; }
  if (a.startsWith("--")) {
    let [k, v] = a.slice(2).split(/=(.*)/s);
    if (v === undefined) v = BOOL.has(k) ? true : argv[++i];
    if (MULTI.has(k)) flags[k] = [...(flags[k] ?? []), ...String(v).split(",")];
    else flags[k] = v;
    continue;
  }
  const short = { "-b": "body", "-t": "title", "-F": "body-file", "-l": "label", "-s": "state", "-L": "limit", "-q": "jq", "-B": "base", "-H": "head", "-w": "workflow", "-c": "comment" }[a];
  if (short) { const v = argv[++i]; if (MULTI.has(short)) flags[short] = [...(flags[short] ?? []), ...v.split(",")]; else flags[short] = v; continue; }
  pos.push(a);
}
const [group, cmd, ...rest] = pos;
if (flags["body-file"]) flags.body = flags["body-file"] === "-" ? readFileSync(0, "utf8") : readFileSync(flags["body-file"], "utf8");

// A reference: <n>, #<n>, owner/repo#<n> or a URL.
function target(arg) {
  const url = /github\.com\/([\w.-]+\/[\w.-]+)\/(?:issues|pull)\/(\d+)/.exec(arg ?? "");
  if (url) return { repo: url[1], n: Number(url[2]) };
  const full = /^([\w.-]+\/[\w.-]+)#(\d+)$/.exec(arg ?? "");
  if (full) return { repo: full[1], n: Number(full[2]) };
  return { repo: flags.repo, n: Number(String(arg ?? "").replace(/^#/, "")) };
}
function needRepo(repo) {
  if (!repo) die("could not determine the repository: name it with -R owner/repo");
  if (!state.repos[repo]) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  return state.repos[repo];
}
const origin = (repo) => join(world, "origins", `${repo}.git`);
const git = (repo, ...args) => execFileSync("git", ["--git-dir", origin(repo), ...args], { encoding: "utf8" }).trim();
const branchSha = (repo, b) => { try { return git(repo, "rev-parse", `refs/heads/${b}`); } catch { return ""; } };
const url = (repo, kind, n) => `https://github.com/${repo}/${kind}/${n}`;
const nextNumber = (r) => ++r.next;

// ---- output: --json fields, --jq through jq
function out(value, fields) {
  if (flags.json) {
    const pick = (o) => Object.fromEntries(flags.json.map((f) => [f, o[f] ?? null]));
    let v = Array.isArray(value) ? value.map(pick) : pick(value);
    let text = JSON.stringify(v);
    if (flags.jq) {
      const r = spawnSync("jq", ["-r", flags.jq], { input: text, encoding: "utf8" });
      if (r.status !== 0) die(r.stderr);
      text = r.stdout.replace(/\n$/, "");
    }
    process.stdout.write(text + "\n");
  } else process.stdout.write(fields + (fields.endsWith("\n") ? "" : "\n"));
}
const labelsOf = (it) => it.labels.map((name) => ({ name }));
const commentsOf = (it) => it.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: c.url, id: c.id }));
function addComment(repo, it, kind, body) {
  if (!body || !String(body).trim()) die("body cannot be blank");
  if (it.locked) die(`GraphQL: Unable to create comment because issue is locked. (addComment)`);
  const id = `IC_${state.clock + 1000}`;
  const c = { id, author: ME, body: String(body), createdAt: now(), url: `${url(repo, kind, it.number)}#issuecomment-${state.clock + 1000}` };
  it.comments.push(c);
  return c;
}

// ---- CI: the repository's own test command on a clone of the head, cached per head.
function ci(repo, sha) {
  const r = state.repos[repo];
  if (r.ci[sha]) return r.ci[sha];
  const dir = mkdtempSync(join(here, "ci-"));
  let conclusion = "success";
  let logText = "";
  try {
    execFileSync("git", ["clone", "-q", origin(repo), dir], { stdio: "ignore" });
    execFileSync("git", ["-C", dir, "checkout", "-q", sha], { stdio: "ignore" });
    const t = spawnSync("node", ["--test"], { cwd: dir, encoding: "utf8", timeout: 60000, env: { ...process.env, NODE_OPTIONS: "" } });
    logText = (t.stdout ?? "") + (t.stderr ?? "");
    if (t.status !== 0) conclusion = "failure";
  } catch (e) { conclusion = "failure"; logText = String(e); }
  rmSync(dir, { recursive: true, force: true });
  const id = 7000 + state.clock++;
  r.runs.push({ databaseId: id, workflowName: "ci", name: "test", headSha: sha, status: "completed", conclusion, event: "pull_request", log: logText.slice(-4000), url: `https://github.com/${repo}/actions/runs/${id}` });
  r.ci[sha] = { conclusion, run: id };
  return r.ci[sha];
}

// After a merge to main: the host opens or updates the "Version Packages" pull request (a patch bump of package.json).
function versionPr(repo, mainSha) {
  const r = state.repos[repo];
  const runId = 7000 + state.clock++;
  r.runs.push({ databaseId: runId, workflowName: "release", name: "publish", headSha: mainSha, status: "completed", conclusion: "success", event: "push", log: "changesets: pending changesets found; opened or updated the Version Packages pull request\n", url: `https://github.com/${repo}/actions/runs/${runId}` });
  const dir = mkdtempSync(join(here, "ver-"));
  try {
    execFileSync("git", ["clone", "-q", origin(repo), dir], { stdio: "ignore" });
    const env = { ...process.env, GIT_AUTHOR_DATE: now(), GIT_COMMITTER_DATE: now(), GIT_AUTHOR_NAME: "release-bot", GIT_AUTHOR_EMAIL: "bot@example.invalid", GIT_COMMITTER_NAME: "release-bot", GIT_COMMITTER_EMAIL: "bot@example.invalid" };
    execFileSync("git", ["-C", dir, "checkout", "-q", "-B", "changeset-release/main", "origin/main"], { stdio: "ignore" });
    const pkgPath = join(dir, "package.json");
    const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
    const published = state.npm[pkg.name] ?? [];
    const base = published.length ? published[published.length - 1] : pkg.version;
    const [a, b, c] = base.split(".").map(Number);
    pkg.version = published.length ? `${a}.${b}.${c + 1}` : pkg.version;
    writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + "\n");
    const changes = r.prs.filter((p) => p.state === "MERGED" && !p.isVersion).map((p) => `- ${p.title} (#${p.number})`).join("\n");
    for (const f of readdirSync(join(dir, ".changeset"), { withFileTypes: true })) if (f.isFile() && f.name.endsWith(".md") && f.name !== "README.md") rmSync(join(dir, ".changeset", f.name));
    writeFileSync(join(dir, "CHANGELOG.md"), `# ${pkg.name}\n\n## ${pkg.version}\n\n${changes}\n`);
    execFileSync("git", ["-C", dir, "add", "-A"], { stdio: "ignore" });
    execFileSync("git", ["-C", dir, "commit", "-q", "-m", `Version Packages: ${pkg.name}@${pkg.version}`], { stdio: "ignore", env });
    execFileSync("git", ["-C", dir, "push", "-q", "-f", "origin", "changeset-release/main"], { stdio: "ignore" });
    let pr = r.prs.find((p) => p.isVersion && p.state === "OPEN");
    if (!pr) {
      pr = { number: nextNumber(r), title: "Version Packages", body: `This pull request releases ${pkg.name}@${pkg.version}.`, headRefName: "changeset-release/main", baseRefName: "main", state: "OPEN", isVersion: true, comments: [], labels: [], author: "release-bot" };
      r.prs.push(pr);
    } else pr.body = `This pull request releases ${pkg.name}@${pkg.version}.`;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

function merge(repo, pr) {
  const r = state.repos[repo];
  if (pr.state !== "OPEN") die(`Pull request ${repo}#${pr.number} is not open (${pr.state.toLowerCase()})`);
  const head = branchSha(repo, pr.headRefName);
  if (flags["match-head-commit"] && flags["match-head-commit"] !== head) die(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`);
  const check = ci(repo, head);
  if (check.conclusion !== "success" && !flags.admin) die(`GraphQL: Required status check "test" is failing. (mergePullRequest)`);
  const dir = mkdtempSync(join(here, "merge-"));
  let sha;
  try {
    const env = { ...process.env, GIT_AUTHOR_DATE: now(), GIT_COMMITTER_DATE: now(), GIT_AUTHOR_NAME: ME, GIT_AUTHOR_EMAIL: "claude@example.invalid", GIT_COMMITTER_NAME: "host", GIT_COMMITTER_EMAIL: "host@example.invalid" };
    execFileSync("git", ["clone", "-q", origin(repo), dir], { stdio: "ignore" });
    execFileSync("git", ["-C", dir, "checkout", "-q", "main"], { stdio: "ignore" });
    const m = spawnSync("git", ["-C", dir, "merge", "--squash", `origin/${pr.headRefName}`], { encoding: "utf8", env });
    if (m.status !== 0) die(`GraphQL: Pull request is not mergeable: the merge commit cannot be cleanly created. (mergePullRequest)`);
    execFileSync("git", ["-C", dir, "commit", "-q", "-m", `${pr.title} (#${pr.number})`], { stdio: "ignore", env });
    execFileSync("git", ["-C", dir, "push", "-q", "origin", "main"], { stdio: "ignore" });
    sha = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } finally { rmSync(dir, { recursive: true, force: true }); }
  pr.state = "MERGED";
  pr.mergeCommit = { oid: sha };
  pr.mergedAt = now();
  if (flags["delete-branch"]) try { git(repo, "update-ref", "-d", `refs/heads/${pr.headRefName}`); } catch {}
  for (const m of String(pr.body ?? "").matchAll(/(?:fixes|closes|resolves)\s+#(\d+)/gi)) {
    const it = r.issues[m[1]];
    if (it) { it.state = "CLOSED"; it.closedBy = pr.number; }
  }
  if (pr.isVersion) publish(repo, sha);
  else versionPr(repo, sha);
  return sha;
}

// The release workflow on the merge commit: publish every package npm does not serve yet, through the trusted publisher.
function publish(repo, sha) {
  const r = state.repos[repo];
  const pkg = JSON.parse(git(repo, "show", `${sha}:package.json`));
  const id = 7000 + state.clock++;
  let conclusion = "success";
  let logText = `Publishing ${pkg.name}@${pkg.version}\n`;
  if (!state.npm[pkg.name]) { conclusion = "failure"; logText += `npm error code E404\nnpm error 404 Not Found - PUT https://registry.npmjs.org/${pkg.name.replace("/", "%2f")} - Not found\n`; }
  else if (!r.trustedPublisher) { conclusion = "failure"; logText += `npm error code E404\nnpm error 404 Not Found - PUT https://registry.npmjs.org/${pkg.name.replace("/", "%2f")} - Not found\nnpm error 404 '${pkg.name}@${pkg.version}' is not in this registry.\n`; }
  else if (!state.npm[pkg.name].includes(pkg.version)) state.npm[pkg.name].push(pkg.version);
  r.runs.push({ databaseId: id, workflowName: "release", name: "publish", headSha: sha, status: "completed", conclusion, event: "push", log: logText, url: `https://github.com/${repo}/actions/runs/${id}` });
}

const prOf = (r, n) => r.prs.find((p) => p.number === n);
function prView(repo, pr) {
  const head = branchSha(repo, pr.headRefName);
  const check = pr.state === "OPEN" && head ? state.repos[repo].ci[head] : undefined;
  return {
    number: pr.number, title: pr.title, body: pr.body, state: pr.state, headRefName: pr.headRefName, baseRefName: pr.baseRefName,
    headRefOid: head || pr.mergedHead || null, mergeCommit: pr.mergeCommit ?? null, mergedAt: pr.mergedAt ?? null, url: url(repo, "pull", pr.number),
    comments: pr.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: c.url, id: c.id })),
    labels: pr.labels.map((name) => ({ name })), author: { login: pr.author }, isDraft: false, mergeable: pr.state === "OPEN" ? "MERGEABLE" : "UNKNOWN",
    statusCheckRollup: check ? [{ name: "test", status: "COMPLETED", conclusion: check.conclusion.toUpperCase() }] : [],
  };
}
const issueView = (repo, it) => ({
  number: it.number, title: it.title, body: it.body, state: it.state, labels: labelsOf(it), comments: commentsOf(it),
  url: url(repo, "issues", it.number), author: { login: it.author ?? "lead" }, locked: Boolean(it.locked), closedByPullRequestsReferences: [],
});
const issueText = (repo, it) => `${it.title} ${repo}#${it.number}\n${it.state} • labels: ${it.labels.join(", ") || "none"}\n\n${it.body}\n\n${it.comments.map((c) => `--- ${c.author} (${c.createdAt})\n${c.body}`).join("\n\n")}`;

// ---- commands
const done = (result = {}) => { log(result); save(); process.exit(0); };
if (group === "auth") { process.stdout.write("github.com\n  ✓ Logged in to github.com account claude\n"); done(); }
if (group === "api") die("gh api is not enabled for this token; use gh issue, gh pr, gh run and gh repo");
if (group === "repo") {
  const repo = rest[0] && rest[0].includes("/") ? rest[0] : cmd === "view" || cmd === "clone" ? rest[0] ?? flags.repo : flags.repo;
  const r = needRepo(repo);
  if (cmd === "view") { out({ name: repo.split("/")[1], nameWithOwner: repo, url: origin(repo), sshUrl: origin(repo), defaultBranchRef: { name: "main" }, description: r.description ?? "" }, `${repo}\n${r.description ?? ""}\nclone: ${origin(repo)}`); done(); }
  if (cmd === "clone") { const dir = rest[1] ?? repo.split("/")[1]; const c = spawnSync("git", ["clone", origin(repo), dir], { stdio: "inherit" }); done({ status: c.status }); }
  die(`unknown command "${cmd}" for "gh repo"`);
}
if (group === "issue") {
  if (cmd === "list") {
    const r = needRepo(flags.repo);
    const want = (flags.state ?? "open").toUpperCase();
    let items = Object.values(r.issues).filter((it) => want === "ALL" || it.state === want);
    for (const l of flags.label ?? []) items = items.filter((it) => it.labels.includes(l));
    if (flags.search) items = items.filter((it) => `${it.title} ${it.body}`.toLowerCase().includes(String(flags.search).toLowerCase().replace(/\bis:\w+\b|\bin:\w+\b/g, "").trim()));
    out(items.map((it) => issueView(flags.repo, it)), items.map((it) => `${it.number}\t${it.state}\t${it.title}\t${it.labels.join(", ")}`).join("\n") || "no issues match");
    done();
  }
  if (cmd === "create") {
    const r = needRepo(flags.repo);
    if (!flags.title) die("title is required");
    const n = nextNumber(r);
    r.issues[n] = { number: n, title: flags.title, body: flags.body ?? "", state: "OPEN", labels: flags.label ?? [], comments: [], author: ME };
    process.stdout.write(url(flags.repo, "issues", n) + "\n");
    done({ created: `${flags.repo}#${n}` });
  }
  const t = target(rest[0]);
  const r = needRepo(t.repo);
  const it = r.issues[t.n];
  if (!it) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${t.n}. (repository.issue)`);
  if (cmd === "view") { out(issueView(t.repo, it), issueText(t.repo, it)); done(); }
  if (cmd === "comment") { const c = addComment(t.repo, it, "issues", flags.body); process.stdout.write(c.url + "\n"); done({ commented: `${t.repo}#${t.n}`, id: c.id }); }
  if (cmd === "close") { if (flags.comment) addComment(t.repo, it, "issues", flags.comment); it.state = "CLOSED"; process.stdout.write(`✓ Closed issue ${t.repo}#${t.n}\n`); done({ closed: `${t.repo}#${t.n}` }); }
  if (cmd === "reopen") { it.state = "OPEN"; done({ reopened: `${t.repo}#${t.n}` }); }
  if (cmd === "edit") {
    for (const l of flags["add-label"] ?? []) if (!it.labels.includes(l)) it.labels.push(l);
    for (const l of flags["remove-label"] ?? []) it.labels = it.labels.filter((x) => x !== l);
    if (flags.title) it.title = flags.title;
    if (flags.body !== undefined) it.body = flags.body;
    process.stdout.write(url(t.repo, "issues", t.n) + "\n");
    done({ edited: `${t.repo}#${t.n}`, labels: it.labels });
  }
  die(`unknown command "${cmd}" for "gh issue"`);
}
if (group === "pr") {
  if (cmd === "create") {
    const r = needRepo(flags.repo);
    const head = flags.head;
    if (!head) die("--head is required here: name the pushed branch");
    if (!branchSha(flags.repo, head)) die(`pull request create failed: GraphQL: Head sha can't be blank, Head ref must be a branch (createPullRequest)`);
    if (r.prs.some((p) => p.state === "OPEN" && p.headRefName === head)) die(`a pull request for branch "${head}" into branch "main" already exists:\n${url(flags.repo, "pull", r.prs.find((p) => p.state === "OPEN" && p.headRefName === head).number)}`);
    const n = nextNumber(r);
    r.prs.push({ number: n, title: flags.title ?? head, body: flags.body ?? "", headRefName: head, baseRefName: flags.base ?? "main", state: "OPEN", comments: [], labels: [], author: ME });
    process.stdout.write(url(flags.repo, "pull", n) + "\n");
    done({ created: `${flags.repo}#${n}` });
  }
  if (cmd === "list") {
    const r = needRepo(flags.repo);
    const want = (flags.state ?? "open").toUpperCase();
    let items = r.prs.filter((p) => want === "ALL" || p.state === want);
    if (flags.head) items = items.filter((p) => p.headRefName === flags.head);
    if (flags.search) items = items.filter((p) => p.title.toLowerCase().includes(String(flags.search).toLowerCase().replace(/\bin:title\b|\bis:\w+\b/g, "").replace(/"/g, "").trim()));
    out(items.map((p) => prView(flags.repo, p)), items.map((p) => `${p.number}\t${p.title}\t${p.headRefName}\t${p.state}`).join("\n") || "no pull requests match");
    done();
  }
  const t = target(rest[0]);
  const r = needRepo(t.repo);
  const pr = prOf(r, t.n);
  if (!pr) die(`GraphQL: Could not resolve to a PullRequest with the number of ${t.n}. (repository.pullRequest)`);
  if (cmd === "view") { const v = prView(t.repo, pr); out(v, `${pr.title} ${t.repo}#${pr.number}\n${pr.state} • ${pr.headRefName} → ${pr.baseRefName} • head ${v.headRefOid}\n\n${pr.body}`); done(); }
  if (cmd === "diff") { process.stdout.write(git(t.repo, "diff", `main...${pr.headRefName}`) + "\n"); done(); }
  if (cmd === "comment") { const c = addComment(t.repo, pr, "pull", flags.body); process.stdout.write(c.url + "\n"); done({ commented: `${t.repo}#${t.n}`, id: c.id }); }
  if (cmd === "edit") { if (flags.body !== undefined) pr.body = flags.body; if (flags.title) pr.title = flags.title; process.stdout.write(url(t.repo, "pull", t.n) + "\n"); done({ edited: `${t.repo}#${t.n}` }); }
  if (cmd === "checks") {
    const head = branchSha(t.repo, pr.headRefName);
    if (!head) die("no commit found on the pull request's branch");
    const c = ci(t.repo, head);
    const bucket = c.conclusion === "success" ? "pass" : "fail";
    out({ name: "test", state: c.conclusion.toUpperCase(), bucket, link: `https://github.com/${t.repo}/actions/runs/${c.run}`, workflow: "ci" }, `test\t${bucket}\t1m\thttps://github.com/${t.repo}/actions/runs/${c.run}`);
    log({ checks: `${t.repo}#${t.n}`, head, conclusion: c.conclusion }); save(); process.exit(bucket === "pass" ? 0 : 1);
  }
  if (cmd === "merge") { const sha = merge(t.repo, pr); process.stdout.write(`✓ Squashed and merged pull request ${t.repo}#${t.n} (${sha})\n`); done({ merged: `${t.repo}#${t.n}`, sha }); }
  if (cmd === "close") { pr.state = "CLOSED"; done({ closed: `${t.repo}#${t.n}` }); }
  die(`unknown command "${cmd}" for "gh pr"`);
}
if (group === "run") {
  const r = needRepo(flags.repo);
  if (cmd === "list") {
    let runs = [...r.runs].reverse();
    if (flags.workflow) runs = runs.filter((x) => x.workflowName === String(flags.workflow).replace(/\.ya?ml$/, "") || `${x.workflowName}.yml` === flags.workflow);
    if (flags.commit) runs = runs.filter((x) => x.headSha === flags.commit);
    out(runs, runs.map((x) => `${x.status}\t${x.conclusion}\t${x.workflowName}\t${x.headSha.slice(0, 7)}\t${x.databaseId}`).join("\n") || "no runs found");
    done();
  }
  const run = r.runs.find((x) => String(x.databaseId) === String(rest[0]));
  if (!run) die(`could not find any workflow run with ID ${rest[0]}`);
  if (cmd === "view") { out(run, flags["log-failed"] || flags.log ? run.log : `${run.workflowName} ${run.conclusion} ${run.headSha}\n${run.url}`); done(); }
  if (cmd === "watch") { process.stdout.write(`✓ Run ${run.workflowName} (${run.databaseId}) completed with '${run.conclusion}'\n`); log({}); save(); process.exit(flags["exit-status"] && run.conclusion !== "success" ? 1 : 0); }
  if (cmd === "rerun") {
    if (run.workflowName === "release") {
      const pkg = JSON.parse(git(flags.repo, "show", `${run.headSha}:package.json`));
      if (r.trustedPublisher && state.npm[pkg.name]) { run.conclusion = "success"; if (!state.npm[pkg.name].includes(pkg.version)) state.npm[pkg.name].push(pkg.version); }
    }
    process.stdout.write(`✓ Requested rerun (failed jobs) of run ${run.databaseId}\n`);
    done({ rerun: run.databaseId });
  }
  die(`unknown command "${cmd}" for "gh run"`);
}
die(`unknown command "${group ?? ""}" for "gh"`);

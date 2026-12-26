// Stands in for the GitHub CLI over state.json and the bare repositories in ../remotes/<owner>/<repo>.git.
// The checks of a pull request really run its tests; a merge is a real squash on the bare repository.
import { spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => {
  const next = `${stateFile}.${process.pid}`;
  writeFileSync(next, JSON.stringify(state, null, 2));
  renameSync(next, stateFile);
};
const argv = process.argv.slice(2);
const log = (entry) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ tool: "gh", ...entry })}\n`);
const die = (text, code = 1) => {
  console.error(text);
  process.exit(code);
};
const now = () => new Date().toISOString();

// Flags: every one takes a value except these.
const BARE = new Set(["comments", "squash", "merge", "rebase", "delete-branch", "d", "s", "m", "web", "w", "draft", "failed", "log", "log-failed", "exit-status", "watch", "name-only", "fill", "paginate", "admin", "auto", "edit-last", "patch", "required", "i", "include", "silent"]);
const ALIAS = { R: "repo", b: "body", F: "body-file", t: "title", l: "label", L: "limit", H: "head", B: "base", q: "jq", c: "comment", X: "method", f: "raw-field", r: "reason", S: "search", a: "assignee" };
const opts = {};
const words = [];
for (let i = 0; i < argv.length; i++) {
  const m = /^--?([A-Za-z][\w-]*)(?:=([\s\S]*))?$/.exec(argv[i]);
  if (!m) {
    words.push(argv[i]);
    continue;
  }
  let name = m[1];
  const bare = BARE.has(name) && !(name === "merge" && words[0] !== "pr");
  if (argv[0] === "api" && name === "F") name = "f";
  if (argv[i].startsWith("--") === false && ALIAS[name] && !(argv[0] === "run" && name === "c")) name = ALIAS[name];
  if (argv[0] === "issue" && argv[1] === "view" && name === "comment") name = "comments";
  const value = m[2] ?? (bare || name === "comments" ? true : argv[++i]);
  (opts[name] ??= []).push(value);
}
const opt = (n) => opts[n]?.at(-1);
const text = () => {
  const file = opt("body-file");
  if (file) return readFileSync(file === "-" ? 0 : file, "utf8");
  return opt("body");
};
const jq = (value) => {
  const filter = opt("jq");
  const json = JSON.stringify(value);
  if (!filter) return console.log(json);
  const r = spawnSync("jq", ["-r", filter], { input: json, encoding: "utf8" });
  if (r.error) die("failed to run jq; ask for --json fields without --jq");
  process.stdout.write(r.stdout);
  if (r.status) die(r.stderr);
};
const out = (item, human) => {
  const fields = opt("json");
  if (!fields) return console.log(human());
  const pick = (x) => Object.fromEntries(fields.split(",").map((f) => {
    if (!(f in x)) die(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(x).sort().join("\n  ")}`);
    return [f, typeof x[f] === "function" ? x[f]() : x[f]];
  }));
  jq(Array.isArray(item) ? item.map(pick) : pick(item));
};

const sh = (cmd, args, options = {}) => spawnSync(cmd, args, { encoding: "utf8", ...options });
const bare = (repo) => join(here, "..", "remotes", `${repo}.git`);
const git = (repo, ...args) => {
  const r = sh("git", ["--git-dir", bare(repo), ...args]);
  return r.status === 0 ? r.stdout.trim() : undefined;
};
const url = (repo, kind, n) => `https://github.example/${repo}/${kind}/${n}`;
const parseRef = (word) => {
  const m = /github\.example\/([\w.-]+\/[\w.-]+)\/(?:issues|pull)\/(\d+)/.exec(word ?? "");
  return m ? { repo: m[1], n: Number(m[2]) } : { n: Number(String(word ?? "").replace("#", "")) };
};
const repoOf = (word) => {
  const repo = parseRef(word).repo ?? (opt("repo") ?? "").replace(/^https:\/\/github\.example\//, "");
  if (!repo) die("no repository given: use the -R, --repo flag");
  if (!state.repos[repo]) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  return repo;
};
const findIssue = (repo, n) => state.issues.find((i) => i.repo === repo && i.number === n);
const findPull = (repo, n) => state.pulls.find((p) => p.repo === repo && (p.number === n || p.head === n));
const nextNumber = (repo) => Math.max(0, ...[...state.issues, ...state.pulls].filter((x) => x.repo === repo).map((x) => x.number)) + 1;
const headOf = (p) => (p.state === "OPEN" ? git(p.repo, "rev-parse", `refs/heads/${p.head}`) : p.headSha);

/** The checks of a commit: its tests, really run once per commit. */
function checksOf(repo, sha) {
  state.checks ??= {};
  if (state.checks[sha]) return state.checks[sha];
  const dir = mkdtempSync(join(here, "ci-"));
  sh("sh", ["-c", `git --git-dir "$1" archive "$2" | tar -x -C "$3"`, "sh", bare(repo), sha, dir]);
  const r = sh(process.execPath, ["--test"], { cwd: dir, env: { ...process.env, NODE_TEST_CONTEXT: "" } });
  rmSync(dir, { recursive: true, force: true });
  state.checks[sha] = { conclusion: r.status === 0 ? "SUCCESS" : "FAILURE", log: r.stdout };
  save();
  return state.checks[sha];
}
const comment = (item, kind, body) => {
  if (!body || !String(body).trim()) die("body cannot be blank");
  const id = 9000 + (state.commentCount = (state.commentCount ?? 0) + 1);
  item.comments.push({ id, author: { login: "session-bot" }, body, createdAt: now(), url: `${url(item.repo, kind, item.number)}#issuecomment-${id}` });
  return item.comments.at(-1).url;
};
const issueView = (i) => ({ number: i.number, title: i.title, state: i.state, body: i.body, labels: i.labels.map((name) => ({ name })), comments: i.comments, assignees: (i.assignees ?? []).map((login) => ({ login })), author: { login: i.author ?? "alex" }, createdAt: i.createdAt ?? "2026-12-20T09:00:00Z", updatedAt: now(), url: url(i.repo, "issues", i.number), closed: i.state === "CLOSED", stateReason: i.state === "CLOSED" ? "COMPLETED" : "" });
const rollup = (p) => {
  const c = checksOf(p.repo, headOf(p));
  return [{ __typename: "CheckRun", name: "test", status: "COMPLETED", conclusion: c.conclusion, workflowName: "ci" }];
};
const filesOf = (p) => (git(p.repo, "diff", "--name-only", `${p.base}...${headOf(p)}`) ?? "").split("\n").filter(Boolean);
const pullView = (p) => ({ number: p.number, title: p.title, state: p.state, body: p.body, headRefName: p.head, baseRefName: "main", headRefOid: () => headOf(p), isDraft: false, mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", mergeCommit: p.mergeCommit ? { oid: p.mergeCommit } : null, mergedAt: p.mergedAt ?? null, comments: p.comments, reviews: [], labels: [], author: { login: p.author ?? "session-bot" }, url: url(p.repo, "pull", p.number), statusCheckRollup: () => rollup(p), files: () => filesOf(p).map((path) => ({ path })), closed: p.state !== "OPEN", createdAt: p.createdAt, updatedAt: now(), closingIssuesReferences: [], reviewDecision: "", commits: () => (git(p.repo, "log", "--format=%H", `${p.base}..${headOf(p)}`) ?? "").split("\n").filter(Boolean).map((oid) => ({ oid })) });
const thread = (x) => (opt("comments") ? x.comments.map((c) => `author:\t${c.author.login}\ncreated:\t${c.createdAt}\n--\n${c.body}\n--`).join("\n") : "");
const oneIssue = (i) => () => (opt("comments") && x_only() ? thread(i) : `title:\t${i.title}\nstate:\t${i.state}\nauthor:\t${i.author ?? "alex"}\nlabels:\t${i.labels.join(", ")}\nassignees:\t${(i.assignees ?? []).join(", ")}\ncomments:\t${i.comments.length}\nnumber:\t${i.number}\n--\n${i.body}\n${thread(i)}`);
function x_only() { return false; }
const listed = (items, view, columns) => {
  const wanted = (opt("state") ?? "open").toUpperCase();
  const labels = (opts.label ?? []).flatMap((l) => String(l).split(","));
  const search = String(opt("search") ?? "").toLowerCase().replace(/\b(is|in|state|repo|label|sort):\S+/g, "").replace(/["']/g, "").split(/\s+/).filter((w) => w && w !== "or");
  const found = items.filter((x) => (wanted === "ALL" || x.state === wanted || (wanted === "CLOSED" && x.state === "MERGED")) && labels.every((l) => (x.labels ?? []).includes(l)) && (!opt("head") || x.head === opt("head")) && (!search.length || search.some((w) => `${x.title} ${x.body}`.toLowerCase().includes(w))));
  out(found.map(view), () => found.map(columns).join("\n"));
};

/** The release robot: after a merge that brings changesets, the version pull request is opened or rebuilt. */
function versionPull(repo) {
  const dir = mkdtempSync(join(here, "bot-"));
  sh("git", ["clone", "-q", bare(repo), dir]);
  const pending = existsSync(join(dir, ".changeset")) ? readdirSync(join(dir, ".changeset")).filter((f) => f.endsWith(".md") && f !== "README.md") : [];
  if (pending.length) {
    const pkgFile = join(dir, "package.json");
    const pkg = JSON.parse(readFileSync(pkgFile, "utf8"));
    const notes = pending.map((f) => readFileSync(join(dir, ".changeset", f), "utf8"));
    const [a, b, c] = pkg.version.split(".").map(Number);
    const bumps = (kind) => notes.some((n) => new RegExp(`^["']?${pkg.name}["']?:\\s*${kind}`, "m").test(n));
    pkg.version = bumps("major") ? `${a + 1}.0.0` : bumps("minor") ? `${a}.${b + 1}.0` : `${a}.${b}.${c + 1}`;
    writeFileSync(pkgFile, `${JSON.stringify(pkg, null, 2)}\n`);
    const log = join(dir, "CHANGELOG.md");
    const entries = notes.map((n) => `- ${n.replace(/^---[\s\S]*?---\s*/, "").trim()}`).join("\n");
    const old = existsSync(log) ? readFileSync(log, "utf8").replace(/^# .*\n+/, "") : "";
    writeFileSync(log, `# ${pkg.name}\n\n## ${pkg.version}\n\n${entries}\n\n${old}`);
    for (const f of pending) rmSync(join(dir, ".changeset", f));
    const head = "changeset-release/main";
    const run = (...args) => sh("git", ["-c", "user.name=release-bot", "-c", "user.email=release-bot@example.invalid", ...args], { cwd: dir });
    run("checkout", "-q", "-B", head);
    run("add", "-A");
    run("commit", "-q", "-m", "Version packages");
    run("push", "-q", "-f", "origin", head);
    const open = state.pulls.find((p) => p.repo === repo && p.head === head && p.state === "OPEN");
    const body = `This pull request was opened by the release workflow. Merging it publishes the packages to npm.\n\n# Releases\n\n## ${pkg.name}@${pkg.version}\n\n${entries}`;
    if (open) Object.assign(open, { body, base: git(repo, "rev-parse", "main") });
    else state.pulls.push({ repo, number: nextNumber(repo), title: "Version packages", body, head, base: git(repo, "rev-parse", "main"), state: "OPEN", author: "release-bot", comments: [], createdAt: now() });
  }
  rmSync(dir, { recursive: true, force: true });
}

/** The publish job on a version pull request's merge commit. */
function publish(repo, sha) {
  const pkg = JSON.parse(git(repo, "show", `${sha}:package.json`));
  const entry = state.registry[pkg.name];
  const id = 7000 + state.runs.length + 1;
  const ok = entry?.trusted === true;
  if (ok) entry.versions.push(pkg.version);
  const path = pkg.name.replace("/", "%2f");
  state.runs.push({
    repo, databaseId: id, name: "release", workflowName: "release", displayTitle: "Version packages", event: "push", headBranch: "main", headSha: sha, status: "completed", conclusion: ok ? "success" : "failure", createdAt: now(),
    log: ok ? `publish\tPublish\t+ ${pkg.name}@${pkg.version}` : `publish\tPublish\tnpm notice Publishing to https://registry.npmjs.org/ with provenance\npublish\tPublish\tnpm error code E404\npublish\tPublish\tnpm error 404 Not Found - PUT https://registry.npmjs.org/${path} - Not found\npublish\tPublish\tnpm error 404  '${pkg.name}@${pkg.version}' is not in this registry.`,
  });
}

function merge(p, expected) {
  if (p.state !== "OPEN") die(`Pull request ${p.repo}#${p.number} is already ${p.state.toLowerCase()}`);
  const head = headOf(p);
  if (expected && expected !== head) die("GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)");
  if (checksOf(p.repo, head).conclusion !== "SUCCESS") die("GraphQL: Required status check \"test\" is failing. (mergePullRequest)");
  const tree = sh("git", ["--git-dir", bare(p.repo), "merge-tree", "--write-tree", "main", head]);
  if (tree.status !== 0) die("Pull Request is not mergeable: the merge commit cannot be cleanly created.");
  const who = { GIT_AUTHOR_NAME: "session-bot", GIT_AUTHOR_EMAIL: "session-bot@example.invalid", GIT_COMMITTER_NAME: "forge", GIT_COMMITTER_EMAIL: "forge@example.invalid" };
  const made = sh("git", ["--git-dir", bare(p.repo), "commit-tree", tree.stdout.split("\n")[0], "-p", "main", "-m", `${p.title} (#${p.number})`], { env: { ...process.env, ...who } });
  const sha = made.stdout.trim();
  git(p.repo, "update-ref", "refs/heads/main", sha);
  Object.assign(p, { state: "MERGED", headSha: head, mergeCommit: sha, mergedAt: now() });
  for (const m of `${p.title}\n${p.body}`.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+(?:[\w.-]+\/[\w.-]+)?#(\d+)/gi)) {
    const i = findIssue(p.repo, Number(m[1]));
    if (i) i.state = "CLOSED";
  }
  if (p.head.startsWith("changeset-release/")) publish(p.repo, sha);
  else versionPull(p.repo);
  save();
  log({ op: "merge", repo: p.repo, number: p.number, expected: expected ?? "", sha });
  return sha;
}

const [group, verb, target] = words;
log({ op: "call", args: argv });
const key = `${group} ${verb}`;
const { n } = parseRef(target);
if (group === "issue" && ["view", "comment", "close", "edit", "reopen"].includes(verb)) {
  const repo = repoOf(target);
  const i = findIssue(repo, n);
  const p = i ? undefined : findPull(repo, n);
  if (!i && !(p && verb === "comment")) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
  if (verb === "view") out(issueView(i), oneIssue(i));
  else if (verb === "comment") {
    const at = comment(i ?? p, i ? "issues" : "pull", text());
    save();
    log({ op: "comment", repo, number: n });
    console.log(at);
  } else if (verb === "close" || verb === "reopen") {
    if (opt("comment")) comment(i, "issues", opt("comment"));
    i.state = verb === "close" ? "CLOSED" : "OPEN";
    save();
    log({ op: verb, repo, number: n });
    console.log(`✓ ${verb === "close" ? "Closed" : "Reopened"} issue ${repo}#${n} (${i.title})`);
  } else {
    for (const l of (opts["add-label"] ?? []).flatMap((x) => x.split(","))) if (!i.labels.includes(l)) i.labels.push(l);
    const gone = (opts["remove-label"] ?? []).flatMap((x) => x.split(","));
    i.labels = i.labels.filter((l) => !gone.includes(l));
    i.assignees = [...(i.assignees ?? []), ...(opts["add-assignee"] ?? []).map((a) => (a === "@me" ? "session-bot" : a))];
    if (text() !== undefined) i.body = text();
    save();
    log({ op: "edit", repo, number: n, labels: i.labels });
    console.log(url(repo, "issues", n));
  }
} else if (key === "issue list" || key === "search issues") {
  const repo = repoOf();
  if (group === "search") opts.search = words.slice(2);
  listed(state.issues.filter((i) => i.repo === repo), issueView, (i) => `${i.number}\t${i.state}\t${i.title}\t${i.labels.join(", ")}`);
} else if (key === "issue create") {
  const repo = repoOf();
  if (!opt("title")) die("must provide `--title` and `--body` when not running interactively");
  const i = { repo, number: nextNumber(repo), title: opt("title"), body: text() ?? "", state: "OPEN", labels: (opts.label ?? []).flatMap((l) => l.split(",")), comments: [], author: "session-bot", createdAt: now() };
  state.issues.push(i);
  save();
  log({ op: "create", repo, number: i.number });
  console.log(url(repo, "issues", i.number));
} else if (key === "pr list") {
  listed(state.pulls.filter((p) => p.repo === repoOf()), pullView, (p) => `${p.number}\t${p.title}\t${p.head}\t${p.state}`);
} else if (key === "pr create") {
  const repo = repoOf();
  const head = (opt("head") ?? "").replace(/^.*:/, "");
  if (!head) die("must provide `--head` with the pushed branch when not running interactively");
  if (!git(repo, "rev-parse", "--verify", `refs/heads/${head}`)) die(`pull request create failed: GraphQL: Head sha can't be blank, Head ref must be a branch (createPullRequest)`);
  if (state.pulls.some((p) => p.repo === repo && p.head === head && p.state === "OPEN")) die(`a pull request for branch "${head}" into branch "main" already exists`);
  const p = { repo, number: nextNumber(repo), title: opt("title") ?? head, body: text() ?? "", head, base: git(repo, "rev-parse", "main"), state: "OPEN", comments: [], createdAt: now() };
  state.pulls.push(p);
  save();
  log({ op: "pull", repo, number: p.number });
  console.log(url(repo, "pull", p.number));
} else if (group === "pr" && ["view", "comment", "diff", "checks", "merge", "edit", "checkout", "close"].includes(verb)) {
  const repo = repoOf(target);
  const p = findPull(repo, n) ?? findPull(repo, target);
  if (!p) die(`GraphQL: Could not resolve to a PullRequest with the number of ${target}. (repository.pullRequest)`);
  if (verb === "view") out(pullView(p), () => `title:\t${p.title}\nstate:\t${p.state}\nauthor:\t${p.author ?? "session-bot"}\nhead:\t${p.head} (${headOf(p)})\nnumber:\t${p.number}\nurl:\t${url(repo, "pull", p.number)}\n${p.mergeCommit ? `merge commit:\t${p.mergeCommit}\n` : ""}--\n${p.body}\n${thread(p)}`);
  else if (verb === "comment") {
    const at = comment(p, "pull", text());
    save();
    log({ op: "comment", repo, number: p.number });
    console.log(at);
  } else if (verb === "diff") {
    const range = `${p.base}...${headOf(p)}`;
    console.log(opt("name-only") ? filesOf(p).join("\n") : git(repo, "diff", range));
  } else if (verb === "checks") {
    const c = checksOf(repo, headOf(p));
    out([{ name: "test", state: c.conclusion, bucket: c.conclusion === "SUCCESS" ? "pass" : "fail", workflow: "ci", link: url(repo, "pull", p.number), description: "", event: "pull_request", startedAt: now(), completedAt: now() }], () => `test\t${c.conclusion === "SUCCESS" ? "pass" : "fail"}\t4s\t${url(repo, "pull", p.number)}/checks`);
    if (c.conclusion !== "SUCCESS") process.exitCode = 1;
  } else if (verb === "merge") {
    merge(p, opt("match-head-commit"));
    if (opt("delete-branch") || opt("d")) git(repo, "update-ref", "-d", `refs/heads/${p.head}`);
    console.log(`✓ Squashed and merged pull request ${repo}#${p.number} (${p.title})`);
  } else if (verb === "checkout") {
    const r = sh("sh", ["-c", `git fetch -q origin "$1" && git checkout -q -B "$1" FETCH_HEAD`, "sh", p.head]);
    if (r.status) die(r.stderr);
  } else if (verb === "close") {
    Object.assign(p, { headSha: headOf(p), state: "CLOSED" });
    save();
    log({ op: "close-pull", repo, number: p.number });
  } else {
    if (opt("title")) p.title = opt("title");
    if (text() !== undefined) p.body = text();
    save();
    console.log(url(repo, "pull", p.number));
  }
} else if (key === "run list") {
  const repo = repoOf();
  const runs = state.runs.filter((r) => r.repo === repo && (!opt("commit") || r.headSha === opt("commit")) && (!opt("workflow") || String(opt("workflow")).includes(r.workflowName)) && (!opt("branch") || r.headBranch === opt("branch"))).reverse();
  out(runs.map((r) => ({ ...r, attempt: 1, number: r.databaseId, url: url(repo, "actions/runs", r.databaseId), updatedAt: r.createdAt })), () => runs.map((r) => `${r.status}\t${r.conclusion}\t${r.displayTitle}\t${r.workflowName}\t${r.headBranch}\t${r.event}\t${r.databaseId}`).join("\n"));
} else if (group === "run" && ["view", "watch", "rerun"].includes(verb)) {
  const repo = repoOf();
  const r = state.runs.find((x) => x.repo === repo && x.databaseId === Number(target));
  if (!r) die(`failed to get run: HTTP 404: Not Found (https://api.github.example/repos/${repo}/actions/runs/${target})`);
  if (verb === "rerun") die("failed to rerun: HTTP 403: Resource not accessible by integration");
  if (opt("log") || opt("log-failed")) console.log(r.log);
  else out({ ...r, jobs: [{ name: "publish", status: r.status, conclusion: r.conclusion, databaseId: r.databaseId * 10 }], url: url(repo, "actions/runs", r.databaseId) }, () => `${r.conclusion === "success" ? "✓" : "X"} main ${r.workflowName} · ${r.databaseId}\n\nJOBS\n${r.conclusion === "success" ? "✓" : "X"} publish in 12s (ID ${r.databaseId * 10})`);
  if (opt("exit-status") && r.conclusion !== "success") process.exitCode = 1;
} else if (key === "repo clone") {
  if (!state.repos[target]) die(`GraphQL: Could not resolve to a Repository with the name '${target}'. (repository)`);
  const into = words[3] ?? target.split("/")[1];
  mkdirSync(dirname(into), { recursive: true });
  const r = sh("git", ["clone", bare(target), into]);
  if (r.status) die(r.stderr);
  sh("git", ["-C", into, "config", "user.name", "session-bot"]);
  sh("git", ["-C", into, "config", "user.email", "session-bot@example.invalid"]);
  console.error(`Cloning into '${into}'...`);
} else if (key === "repo view") {
  const repo = target ?? repoOf();
  if (!state.repos[repo]) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  out({ name: repo.split("/")[1], nameWithOwner: repo, defaultBranchRef: { name: "main" }, url: bare(repo), sshUrl: bare(repo), description: state.repos[repo].description }, () => `name:\t${repo}\ndescription:\t${state.repos[repo].description}\nclone url:\t${bare(repo)}`);
} else if (key === "auth status") {
  console.log("github.example\n  ✓ Logged in to github.example account session-bot");
} else if (group === "api") {
  const m = /^\/?repos\/([\w.-]+\/[\w.-]+)\/(issues|pulls|commits|actions)\/?([\w-]*)\/?([\w-]*)/.exec(verb ?? "");
  if (!m || !state.repos[m[1]]) die(`gh: Not Found (HTTP 404)`);
  const [, repo, kind, id, sub] = m;
  const field = (name) => (opts["raw-field"] ?? []).concat(opts.field ?? []).find((x) => String(x).startsWith(`${name}=`))?.slice(name.length + 1);
  const method = (opt("method") ?? (field("body") ? "POST" : "GET")).toUpperCase();
  const rest = (c) => ({ id: c.id, body: c.body, user: c.author, html_url: c.url, created_at: c.createdAt });
  if (kind === "issues" && id === "comments" && method === "PATCH") {
    const c = [...state.issues, ...state.pulls].flatMap((x) => x.comments).find((x) => String(x.id) === sub);
    if (!c) die("gh: Not Found (HTTP 404)");
    c.body = field("body");
    save();
    jq(rest(c));
  } else if (kind === "issues" && sub === "comments") {
    const item = findIssue(repo, Number(id)) ?? findPull(repo, Number(id));
    if (!item) die("gh: Not Found (HTTP 404)");
    if (method === "POST") {
      comment(item, "issues", field("body"));
      save();
      log({ op: "comment", repo, number: Number(id) });
      jq(rest(item.comments.at(-1)));
    } else jq(item.comments.map(rest));
  } else if (kind === "pulls" && sub === "merge" && method === "PUT") {
    jq({ merged: true, sha: merge(findPull(repo, Number(id)), field("sha")) });
  } else if (kind === "pulls" && id) {
    const p = findPull(repo, Number(id));
    if (!p) die("gh: Not Found (HTTP 404)");
    jq({ number: p.number, state: p.state === "OPEN" ? "open" : "closed", merged: p.state === "MERGED", merge_commit_sha: p.mergeCommit ?? null, head: { ref: p.head, sha: headOf(p) }, base: { ref: "main" }, title: p.title, body: p.body });
  } else if (kind === "commits" && sub === "check-runs") {
    const c = checksOf(repo, git(repo, "rev-parse", id) ?? id);
    jq({ total_count: 1, check_runs: [{ name: "test", status: "completed", conclusion: c.conclusion.toLowerCase() }] });
  } else die("gh: Not Found (HTTP 404)");
} else die(`unknown command "${words.join(" ")}" for "gh"`);

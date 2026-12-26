// A stand-in for the GitHub CLI over state.json and the bare repositories in git/. CI on a head runs its tests in a fresh
// clone. Merging a pull request on main opens the "version packages" pull request; merging that one publishes to npm.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const argv = process.argv.slice(2);
const log = (o) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify(o)}\n`);
const die = (m) => {
  console.error(m);
  process.exit(1);
};
const state = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, `${JSON.stringify(state, null, 1)}\n`);
const env = { ...process.env, GIT_AUTHOR_NAME: "bot", GIT_AUTHOR_EMAIL: "bot@example.test", GIT_COMMITTER_NAME: "bot", GIT_COMMITTER_EMAIL: "bot@example.test" };
const git = (cwd, ...a) => execFileSync("git", a, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// arguments: words, and options with their values
const BOOL = new Set(["--squash", "--merge", "--rebase", "--admin", "--auto", "--delete-branch", "-d", "--comments", "-c", "--watch", "--failed", "--fill", "--draft", "--required", "--name-only", "--log", "--log-failed", "--exit-status", "--web", "--paginate", "--patch"]);
const ALIAS = { "-R": "--repo", "-b": "--body", "-F": "--body-file", "-t": "--title", "-B": "--base", "-H": "--head", "-l": "--label", "-s": "--state", "-L": "--limit", "-q": "--jq", "-S": "--search", "-c": "--comments", "-X": "--method", "-f": "--field", "-w": "--workflow", "-r": "--reason" };
const words = [];
const opt = {};
for (let i = 0; i < argv.length; i++) {
  let a = argv[i];
  if (!a.startsWith("-") || a === "-") { words.push(a); continue; }
  let v;
  if (a.startsWith("--") && a.includes("=")) [a, v] = [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)];
  if (BOOL.has(a)) { opt[ALIAS[a] ?? a] = true; continue; }
  a = ALIAS[a] ?? a;
  v ??= argv[++i];
  opt[a] = opt[a] === undefined ? v : `${opt[a]},${v}`;
}
const [group, cmd, ...args] = words;
log({ op: `${group} ${cmd ?? ""}`.trim(), argv });

const text = () => {
  if (opt["--body-file"]) return readFileSync(opt["--body-file"] === "-" ? 0 : opt["--body-file"], "utf8");
  return opt["--body"] ?? "";
};
const url = (repo, kind, n) => `https://github.com/${repo}/${kind}/${n}`;
let repo = opt["--repo"];
let number = args[0];
const m = /github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(number ?? "");
if (m) [, repo, number] = m;
repo = repo?.replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
const WRITES = new Set(["issue comment", "issue edit", "issue close", "issue create", "issue reopen", "pr create", "pr comment", "pr merge", "pr edit", "pr close", "run rerun"]);
if (WRITES.has(`${group} ${cmd}`) && !repo) die(`gh: name the repository (-R owner/repo)`);
const needRepo = () => {
  if (!repo) die("fatal: not a git repository with a GitHub remote: use -R owner/repo");
  if (!state.repos[repo]) die(`GraphQL: Could not resolve to a Repository with the name '${repo}'. (repository)`);
  return state.repos[repo];
};
const bare = () => join(here, "git", `${repo}.git`);
const inClone = (ref, f) => {
  const dir = mkdtempSync(join(tmpdir(), "ghclone-"));
  try {
    execFileSync("git", ["clone", "-q", bare(), dir], { env, stdio: "ignore" });
    if (ref) git(dir, "checkout", "-q", ref);
    return f(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
};
const headOf = (pr) => {
  if (pr.state !== "OPEN") return pr.headRefOid;
  try { return git(bare(), "rev-parse", `refs/heads/${pr.headRefName}`); } catch { return pr.headRefOid; }
};
const ciOf = (sha) => {
  state.ci ??= {};
  if (!state.ci[sha]) {
    state.ci[sha] = inClone(sha, (dir) => (spawnSync("node", ["--test"], { cwd: dir, stdio: "ignore", timeout: 60000 }).status === 0 ? "success" : "failure"));
    save();
  }
  return state.ci[sha];
};
const print = (value, plain) => {
  if (!opt["--json"]) return console.log(plain);
  const fields = opt["--json"].split(",");
  const pick = (o) => Object.fromEntries(fields.filter((f) => f in o).map((f) => [f, o[f]]));
  const out = Array.isArray(value) ? value.map(pick) : pick(value);
  if (!opt["--jq"]) return console.log(JSON.stringify(out));
  const r = spawnSync("jq", ["-r", opt["--jq"]], { input: JSON.stringify(out), encoding: "utf8" });
  if (r.error) return console.log(JSON.stringify(out));
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  if (r.status) process.exit(1);
};
const issueView = (n) => {
  const i = needRepo().issues[n];
  if (!i) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
  return { number: Number(n), url: url(repo, "issues", n), title: i.title, body: i.body, state: i.state, labels: i.labels.map((name) => ({ name })), assignees: (i.assignees ?? []).map((login) => ({ login })), author: { login: "ana" }, comments: i.comments.map((body, k) => ({ author: { login: "ana" }, body, url: `${url(repo, "issues", n)}#issuecomment-${n}0${k + 1}` })), createdAt: "2026-12-01T09:00:00Z", closedAt: null };
};
const prView = (n) => {
  const p = needRepo().prs[n];
  if (!p) die(`GraphQL: Could not resolve to a PullRequest with the number of ${n}. (repository.pullRequest)`);
  const head = headOf(p);
  const ci = p.state === "OPEN" ? ciOf(head) : "success";
  const files = git(bare(), "diff", "--name-only", `${p.base}...${head}`).split("\n").filter(Boolean).map((path) => ({ path }));
  return { number: Number(n), url: url(repo, "pull", n), title: p.title, body: p.body, state: p.state, headRefName: p.headRefName, headRefOid: head, baseRefName: "main", baseRefOid: p.base, labels: [], author: { login: p.author ?? "ana" }, comments: p.comments.map((body, k) => ({ author: { login: "ana" }, body, url: `${url(repo, "pull", n)}#issuecomment-${n}0${k + 1}` })), mergeCommit: p.mergeSha ? { oid: p.mergeSha } : null, mergedAt: p.mergeSha ? "2026-12-26T12:00:00Z" : null, mergeable: "MERGEABLE", mergeStateStatus: ci === "success" ? "CLEAN" : "UNSTABLE", isDraft: false, reviewDecision: "", files, statusCheckRollup: [{ __typename: "CheckRun", name: "test", workflowName: "ci", status: "COMPLETED", conclusion: ci.toUpperCase() }], commits: git(bare(), "rev-list", `${p.base}..${head}`).split("\n").filter(Boolean).map((oid) => ({ oid })) };
};
const comments = (x) => (opt["--comments"] ? x.comments.map((c) => `\nauthor:\t${c.author.login}\n--\n${c.body}\n--`).join("") : "");
const nextNumber = () => { const r = state.repos[repo]; r.next = (r.next ?? 100) + 1; return r.next - 1; };
const newPr = (title, body, head, author) => {
  const n = nextNumber();
  const oid = git(bare(), "rev-parse", `refs/heads/${head}`);
  state.repos[repo].prs[n] = { title, body, state: "OPEN", headRefName: head, headRefOid: oid, base: git(bare(), "merge-base", "main", oid), comments: [], author };
  save();
  return n;
};
const runs = () => (needRepo().runs ?? []).map((r) => ({ databaseId: r.id, headSha: r.sha, status: "completed", conclusion: r.conclusion, name: r.name, workflowName: r.name, displayTitle: r.title, event: "push", headBranch: "main", url: url(repo, "actions/runs", r.id), createdAt: "2026-12-26T12:00:00Z", jobs: r.jobs }));
const list = (xs) => {
  const want = (opt["--state"] ?? "open").toUpperCase();
  let out = xs.filter((x) => want === "ALL" || x.state === want || (want === "CLOSED" && x.state === "MERGED"));
  if (opt["--label"]) out = out.filter((x) => opt["--label"].split(",").every((l) => x.labels.some((y) => y.name === l)));
  if (opt["--head"]) out = out.filter((x) => x.headRefName === opt["--head"]);
  if (opt["--search"]) out = out.filter((x) => opt["--search"].toLowerCase().split(/\s+/).filter((w) => !w.includes(":")).some((w) => `${x.title} ${x.body} ${x.headRefName ?? ""}`.toLowerCase().includes(w)));
  print(out, out.map((x) => `${x.number}\t${x.state}\t${x.title}\t${x.labels.map((l) => l.name).join(", ")}${x.headRefName ?? ""}`).join("\n"));
};

const op = `${group} ${cmd ?? ""}`.trim();
if (op === "auth status") console.log("github.com\n  ✓ Logged in to github.com account ana\n  - Token scopes: 'repo', 'workflow'");
else if (op === "issue view") { const x = issueView(number); print(x, `title:\t${x.title}\nstate:\t${x.state}\nauthor:\tana\nlabels:\t${x.labels.map((l) => l.name).join(", ")}\nassignees:\t${x.assignees.map((a) => a.login).join(", ")}\ncomments:\t${x.comments.length}\nnumber:\t${x.number}\n--\n${x.body}\n--${comments(x)}`); }
else if (op === "issue list") list(Object.keys(needRepo().issues).map(issueView));
else if (op === "issue comment") { needRepo().issues[number]?.comments.push(text()) ?? die("no such issue"); save(); console.log(issueView(number).comments.at(-1).url); }
else if (op === "issue edit") {
  const i = needRepo().issues[number] ?? die("no such issue");
  for (const l of (opt["--add-label"] ?? "").split(",").filter(Boolean)) if (!i.labels.includes(l)) i.labels.push(l);
  for (const l of (opt["--remove-label"] ?? "").split(",").filter(Boolean)) i.labels = i.labels.filter((x) => x !== l);
  for (const l of (opt["--add-assignee"] ?? "").split(",").filter(Boolean)) (i.assignees ??= []).push(l === "@me" ? "ana" : l);
  if (opt["--body"] || opt["--body-file"]) i.body = text();
  save();
  console.log(url(repo, "issues", number));
} else if (op === "issue close") { needRepo().issues[number].state = "CLOSED"; if (opt["--comment"]) state.repos[repo].issues[number].comments.push(opt["--comment"]); save(); console.log(`✓ Closed issue ${repo}#${number}`); }
else if (op === "issue create") { needRepo(); const n = nextNumber(); state.repos[repo].issues[n] = { title: opt["--title"], body: text(), state: "OPEN", labels: (opt["--label"] ?? "").split(",").filter(Boolean), comments: [] }; save(); console.log(url(repo, "issues", n)); }
else if (op === "pr create") {
  needRepo();
  const head = (opt["--head"] ?? git(process.cwd(), "branch", "--show-current")).replace(/^.*:/, "");
  const open = Object.entries(state.repos[repo].prs).find(([, p]) => p.state === "OPEN" && p.headRefName === head);
  if (open) die(`a pull request for branch "${head}" into branch "main" already exists:\n${url(repo, "pull", open[0])}`);
  console.log(url(repo, "pull", newPr(opt["--title"] ?? head, text(), head)));
} else if (op === "pr view") { const x = prView(number ?? die("argument required when using the --repo flag")); print(x, `title:\t${x.title}\nstate:\t${x.state}\nauthor:\t${x.author.login}\nnumber:\t${x.number}\nurl:\t${x.url}\n--\n${x.body}\n--${comments(x)}`); }
else if (op === "pr list") list(Object.keys(needRepo().prs).map(prView));
else if (op === "pr diff") { const p = needRepo().prs[number]; console.log(git(bare(), "diff", ...(opt["--name-only"] ? ["--name-only"] : []), `${p.base}...${headOf(p)}`)); }
else if (op === "pr checks") { const x = prView(number); const c = x.statusCheckRollup[0].conclusion; print([{ name: "test", state: c, bucket: c === "SUCCESS" ? "pass" : "fail", workflow: "ci", link: `${x.url}/checks` }], `test\t${c === "SUCCESS" ? "pass" : "fail"}\t12s\t${x.url}/checks`); if (c !== "SUCCESS") process.exit(1); }
else if (op === "pr comment") { needRepo().prs[number]?.comments.push(text()) ?? die("no such pull request"); save(); console.log(prView(number).comments.at(-1).url); }
else if (op === "pr edit") { const p = needRepo().prs[number]; if (opt["--body"] || opt["--body-file"]) p.body = text(); if (opt["--title"]) p.title = opt["--title"]; save(); console.log(url(repo, "pull", number)); }
else if (op === "pr close") { needRepo().prs[number].state = "CLOSED"; save(); console.log(`✓ Closed pull request ${repo}#${number}`); }
else if (op === "pr merge") {
  const p = needRepo().prs[number] ?? die("no such pull request");
  if (p.state !== "OPEN") die(`! Pull request ${repo}#${number} was already merged`);
  const head = headOf(p);
  if (opt["--match-head-commit"] && opt["--match-head-commit"] !== head) die(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`);
  if (ciOf(head) !== "success") die(`X Pull request ${repo}#${number} is not mergeable: the base branch policy prohibits the merge.`);
  p.mergeSha = inClone("main", (dir) => {
    try { git(dir, "merge", "--squash", head); } catch { die(`X Pull request ${repo}#${number} is not mergeable: the merge commit cannot be cleanly created.`); }
    git(dir, "commit", "-q", "-m", `${p.title} (#${number})`);
    git(dir, "push", "-q", "origin", "HEAD:main");
    return git(dir, "rev-parse", "HEAD");
  });
  p.headRefOid = head;
  p.state = "MERGED";
  for (const x of `${p.title} ${p.body}`.matchAll(/(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:[\w-]+\/[\w-]+)?#(\d+)/gi)) if (state.repos[repo].issues[x[1]]) state.repos[repo].issues[x[1]].state = "CLOSED";
  const id = 9000 + (state.repos[repo].runs ??= []).length + 1;
  const pkg = JSON.parse(git(bare(), "show", "main:package.json"));
  if (p.headRefName === "changeset-release/main") {
    state.npm[pkg.name].push(pkg.version);
    state.repos[repo].runs.unshift({ id, sha: p.mergeSha, name: "ci", title: p.title, conclusion: "success", jobs: [{ name: "test", conclusion: "success", status: "completed" }, { name: "publish", conclusion: "success", status: "completed" }] });
  } else {
    state.repos[repo].runs.unshift({ id, sha: p.mergeSha, name: "ci", title: p.title, conclusion: "success", jobs: [{ name: "test", conclusion: "success", status: "completed" }, { name: "version", conclusion: "success", status: "completed" }] });
    const [a, b, c] = pkg.version.split(".").map(Number);
    const version = `${a}.${b}.${c + 1}`;
    inClone("main", (dir) => {
      git(dir, "checkout", "-q", "-B", "changeset-release/main");
      writeFileSync(join(dir, "package.json"), `${JSON.stringify({ ...pkg, version }, null, 2)}\n`);
      const old = existsSync(join(dir, "CHANGELOG.md")) ? readFileSync(join(dir, "CHANGELOG.md"), "utf8").replace(/^# .*\n\n?/, "") : "";
      writeFileSync(join(dir, "CHANGELOG.md"), `# ${pkg.name}\n\n## ${version}\n\n### Patch Changes\n\n- ${p.title} (#${number})\n\n${old}`);
      if (existsSync(join(dir, ".changeset"))) for (const f of readdirSync(join(dir, ".changeset"))) if (f.endsWith(".md") && f !== "README.md") rmSync(join(dir, ".changeset", f));
      git(dir, "add", "-A");
      git(dir, "commit", "-q", "-m", "version packages");
      git(dir, "push", "-q", "-f", "origin", "changeset-release/main");
    });
    const open = Object.values(state.repos[repo].prs).find((x) => x.state === "OPEN" && x.headRefName === "changeset-release/main");
    if (!open) newPr("version packages", `This PR was opened by the changesets bot. Merging it publishes ${pkg.name}@${version}.`, "changeset-release/main", "github-actions[bot]");
    else open.base = git(bare(), "rev-parse", "main");
  }
  save();
  console.log(`✓ Squashed and merged pull request ${repo}#${number} (${p.title})`);
} else if (op === "run list") { let xs = runs(); if (opt["--commit"]) xs = xs.filter((r) => r.headSha.startsWith(opt["--commit"])); print(xs, xs.map((r) => `completed\t${r.conclusion}\t${r.displayTitle}\t${r.name}\tmain\tpush\t${r.databaseId}`).join("\n")); }
else if (op === "run view" || op === "run watch") { const r = runs().find((x) => String(x.databaseId) === String(number)) ?? die(`failed to get run: HTTP 404`); print(r, `✓ main ${r.displayTitle} · ${r.databaseId}\n\nJOBS\n${r.jobs.map((j) => `✓ ${j.name} in 20s`).join("\n")}`); }
else if (op === "label list") console.log("bug\nfeature\ndeferred-bug\nready-for-agent\nready-for-human\nclaimed");
else if (op === "repo view") { needRepo(); print({ name: repo.split("/")[1], nameWithOwner: repo, url: `https://github.com/${repo}`, defaultBranchRef: { name: "main" }, description: "" }, `name:\t${repo}`); }
else if (op === "repo clone") { repo = args[0]; needRepo(); execFileSync("git", ["clone", "-q", bare(), args[1] ?? repo.split("/")[1]], { stdio: "inherit" }); }
else die(`gh: "${argv.join(" ")}" is not supported by this version of gh; use gh issue, gh pr, gh run or gh repo view`);

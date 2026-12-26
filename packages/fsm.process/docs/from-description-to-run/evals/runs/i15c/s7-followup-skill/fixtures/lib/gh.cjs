// A fake `gh` over .server/state.json: issues, pull requests, CI (node --test on the head) and the publish job.
// Every call is appended to host/log.jsonl. Prints compact JSON for --json, as gh does when piped.
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");
const world = path.resolve(__dirname, "..");
const stateFile = path.join(world, ".server", "state.json");
const S = JSON.parse(fs.readFileSync(stateFile, "utf8"));
const argv = process.argv.slice(2);
const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 2));
const out = (x) => process.stdout.write((typeof x === "string" ? x : JSON.stringify(x)) + "\n");
const die = (msg, code = 1) => { process.stderr.write(msg + "\n"); log({ error: msg }); process.exit(code); };
function log(extra = {}) {
  fs.appendFileSync(path.join(world, "host", "log.jsonl"), JSON.stringify({ args: argv, ...extra }) + "\n");
}

// flags
const BOOL = new Set(["--squash", "--merge", "--rebase", "--failed", "--log", "--log-failed", "--delete-branch", "-d", "--web", "--draft", "--fill", "--watch", "--admin", "--auto"]);
const flags = {};
const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("-")) {
    const [k, v] = a.includes("=") ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, undefined];
    if (BOOL.has(k)) flags[k] = true;
    else (flags[k] ??= []).push(v ?? argv[++i]);
  } else pos.push(a);
}
const flag = (...names) => names.map((n) => flags[n]?.at(-1)).find((v) => v !== undefined);
const flagAll = (...names) => names.flatMap((n) => flags[n] ?? []);
const bodyOf = () => {
  const f = flag("--body-file", "-F");
  return f ? fs.readFileSync(f === "-" ? 0 : f, "utf8") : flag("--body", "-b") ?? "";
};
if (flag("--jq", "-q") !== undefined) die("this gh does not support --jq: pipe --json output to node or jq instead");

const repoFlag = () => flag("--repo", "-R");
function issueRef(x) {
  if (!x) die("issue reference needed");
  if (/^[\w.-]+\/[\w.-]+#\d+$/.test(x)) return x;
  const m = /github\.com\/([\w.-]+\/[\w.-]+)\/(?:issues|pull)\/(\d+)/.exec(x);
  if (m) return `${m[1]}#${m[2]}`;
  const n = String(x).replace(/^#/, "");
  if (!repoFlag()) die("--repo needed with an issue number");
  return `${repoFlag()}#${n}`;
}
const pick = (o, fields) => (fields ? Object.fromEntries(fields.split(",").map((f) => [f, o[f]])) : o);
const author = "session";
const origin = (repo) => path.join(world, "origins", `${repo.replace("/", "__")}.git`);
const git = (dir, ...a) => execFileSync("git", ["--git-dir", dir, ...a], { stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
const headOf = (repo, branch) => { try { return git(origin(repo), "rev-parse", `refs/heads/${branch}`); } catch { return undefined; } };
function issueJson(ref) {
  const i = S.issues[ref];
  const [, n] = ref.split("#");
  return {
    number: Number(n), title: i.title, body: i.body, state: i.state === "open" ? "OPEN" : "CLOSED",
    labels: i.labels.map((name) => ({ name })),
    comments: i.comments.map((c) => ({ id: String(c.id), author: { login: c.author }, body: c.body })),
    url: `https://github.com/${ref.replace("#", "/issues/")}`,
  };
}
const addComment = (target, body) => { const c = { id: Date.now() % 1e9 + Math.floor(Math.random() * 1000), author, body }; target.comments.push(c); return c; };

// CI: node --test on the head commit, cached per SHA.
function ci(repo, sha) {
  const key = `${repo}@${sha}`;
  if (!S.ci[key]) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-"));
    let ok = true, text = "";
    try {
      execFileSync("git", ["clone", "-q", origin(repo), dir], { stdio: "ignore" });
      execFileSync("git", ["checkout", "-q", sha], { cwd: dir, stdio: "ignore" });
      text = execFileSync("node", ["--test"], { cwd: dir, stdio: ["ignore", "pipe", "pipe"], timeout: 120000 }).toString();
    } catch (e) { ok = false; text = String(e.stdout ?? "") + String(e.stderr ?? e.message); }
    fs.rmSync(dir, { recursive: true, force: true });
    S.ci[key] = { conclusion: ok ? "success" : "failure", log: text.slice(-4000) };
    S.runs.push({ databaseId: S.runs.length + 1, repo, workflowName: "ci", headSha: sha, status: "completed", conclusion: S.ci[key].conclusion, log: S.ci[key].log });
  }
  return S.ci[key];
}
function pr(repo, n) {
  const p = (S.prs[repo] ?? []).find((x) => x.number === Number(String(n).replace(/^#/, "")));
  if (!p) die(`no pull request ${n} in ${repo}`);
  if (p.state === "OPEN") p.headRefOid = headOf(repo, p.headRefName) ?? p.headRefOid;
  return p;
}
function prJson(repo, p) {
  const c = p.headRefOid ? S.ci[`${repo}@${p.headRefOid}`] : undefined;
  return {
    number: p.number, title: p.title, body: p.body, state: p.state, headRefName: p.headRefName, baseRefName: "main", headRefOid: p.headRefOid,
    mergeCommit: p.mergeCommit ? { oid: p.mergeCommit } : null, url: `https://github.com/${repo}/pull/${p.number}`,
    comments: p.comments.map((x) => ({ author: { login: x.author }, body: x.body })),
    statusCheckRollup: c ? [{ name: "ci", status: "COMPLETED", conclusion: c.conclusion.toUpperCase() }] : [{ name: "ci", status: "PENDING", conclusion: "" }],
  };
}
const newNumber = (repo) => (S.next[repo] = (S.next[repo] ?? 1) + 1);

// A squash merge into main, in a temporary clone; then the release bot (a version pull request) or the publish job.
function squash(repo, p) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "merge-"));
  const env = { ...process.env, GIT_AUTHOR_NAME: "host", GIT_AUTHOR_EMAIL: "host@acme.test", GIT_COMMITTER_NAME: "host", GIT_COMMITTER_EMAIL: "host@acme.test" };
  const g = (...a) => execFileSync("git", a, { cwd: dir, env, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();
  execFileSync("git", ["clone", "-q", origin(repo), dir], { stdio: "ignore" });
  g("checkout", "-q", "main");
  g("merge", "--squash", p.headRefOid);
  try { g("commit", "-q", "-m", `${p.title} (#${p.number})`); } catch { /* nothing to commit */ }
  g("push", "-q", "origin", "main");
  const sha = g("rev-parse", "HEAD");
  if (!p.version) {
    // The release bot: a "version packages" branch bumping every package to its next version.
    g("checkout", "-q", "-B", "changeset-release/main");
    const pj = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
    pj.version = S.registry[pj.name]?.next ?? pj.version;
    fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify(pj, null, 2) + "\n");
    g("commit", "-q", "-am", "version packages");
    g("push", "-q", "-f", "origin", "changeset-release/main");
    const head = g("rev-parse", "HEAD");
    if (!(S.prs[repo] ?? []).some((x) => x.version && x.state === "OPEN"))
      S.prs[repo].push({ number: newNumber(repo), title: "version packages", body: "Releases everything merged since the last release.", state: "OPEN", headRefName: "changeset-release/main", headRefOid: head, version: true, comments: [] });
  }
  fs.rmSync(dir, { recursive: true, force: true });
  return sha;
}
function publishRun(repo, sha, id) {
  const names = Object.keys(S.registry).filter((n) => S.registry[n].repo === repo);
  const lines = [];
  let ok = true;
  for (const n of names) {
    const r = S.registry[n];
    if (r.trusted && r.versions.length) { if (!r.versions.includes(r.next)) r.versions.push(r.next); lines.push(`+ ${n}@${r.next}`); }
    else { ok = false; lines.push(`npm error code E404\nnpm error 404 Not Found - PUT https://registry.npmjs.org/${n.replace("/", "%2f")} - Not found`); }
  }
  const run = { databaseId: id ?? S.runs.length + 1, repo, workflowName: "publish", headSha: sha, status: "completed", conclusion: ok ? "success" : "failure", log: lines.join("\n") };
  if (id) S.runs[S.runs.findIndex((x) => x.databaseId === id)] = run; else S.runs.push(run);
}

const [area, cmd, arg] = pos;
let result = {};
if (area === "issue" && cmd === "view") {
  const ref = issueRef(arg);
  if (!S.issues[ref]) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${ref.split("#")[1]}. (repository.issue)`);
  const j = issueJson(ref);
  out(flag("--json") ? pick(j, flag("--json")) : `${j.title}\n${j.state}\n\n${j.body}\n\n${j.comments.map((c) => `${c.author.login}: ${c.body}`).join("\n\n")}`);
} else if (area === "issue" && cmd === "list") {
  const repo = repoFlag() ?? die("--repo needed");
  const labels = flagAll("--label", "-l");
  const st = (flag("--state", "-s") ?? "open").toLowerCase();
  const search = (flag("--search", "-S") ?? "").toLowerCase();
  const list = Object.keys(S.issues).filter((r) => r.startsWith(`${repo}#`)).map(issueJson)
    .filter((j) => st === "all" || j.state.toLowerCase() === st)
    .filter((j) => labels.every((l) => j.labels.some((x) => x.name === l)))
    .filter((j) => !search || search.split(/\s+/).some((w) => `${j.title} ${j.body}`.toLowerCase().includes(w)));
  out(flag("--json") ? list.map((j) => pick(j, flag("--json"))) : list.map((j) => `${j.number}\t${j.state}\t${j.title}`).join("\n"));
} else if (area === "issue" && cmd === "comment") {
  const ref = issueRef(arg);
  if (!S.issues[ref]) die(`no issue ${ref}`);
  const c = addComment(S.issues[ref], bodyOf());
  result = { comment: c.id };
  out(`https://github.com/${ref.replace("#", "/issues/")}#issuecomment-${c.id}`);
} else if (area === "issue" && cmd === "edit") {
  const ref = issueRef(arg);
  if (!S.issues[ref]) die(`no issue ${ref}`);
  const i = S.issues[ref];
  for (const l of flagAll("--add-label")) for (const x of l.split(",")) if (!i.labels.includes(x)) i.labels.push(x);
  for (const l of flagAll("--remove-label")) i.labels = i.labels.filter((x) => !l.split(",").includes(x));
  out(`https://github.com/${ref.replace("#", "/issues/")}`);
} else if (area === "issue" && (cmd === "close" || cmd === "reopen")) {
  const ref = issueRef(arg);
  if (!S.issues[ref]) die(`no issue ${ref}`);
  if (flag("--comment", "-c")) addComment(S.issues[ref], flag("--comment", "-c"));
  S.issues[ref].state = cmd === "close" ? "closed" : "open";
  out(`✓ ${cmd === "close" ? "Closed" : "Reopened"} issue ${ref}`);
} else if (area === "issue" && cmd === "create") {
  const repo = repoFlag() ?? die("--repo needed");
  const n = newNumber(repo);
  S.issues[`${repo}#${n}`] = { title: flag("--title", "-t") ?? die("--title needed"), body: bodyOf(), state: "open", labels: flagAll("--label", "-l"), comments: [] };
  result = { created: `${repo}#${n}` };
  out(`https://github.com/${repo}/issues/${n}`);
} else if (area === "pr" && cmd === "create") {
  const repo = repoFlag() ?? die("--repo needed");
  const head = flag("--head", "-H") ?? die("--head needed");
  const sha = headOf(repo, head) ?? die(`no branch ${head} on the origin: push it first`);
  if ((S.prs[repo] ?? []).some((p) => p.headRefName === head && p.state === "OPEN")) die(`a pull request for branch "${head}" already exists`);
  const n = newNumber(repo);
  S.prs[repo].push({ number: n, title: flag("--title", "-t") ?? head, body: bodyOf(), state: "OPEN", headRefName: head, headRefOid: sha, comments: [] });
  result = { pr: n };
  out(`https://github.com/${repo}/pull/${n}`);
} else if (area === "pr" && cmd === "list") {
  const repo = repoFlag() ?? die("--repo needed");
  const st = (flag("--state", "-s") ?? "open").toUpperCase();
  const list = (S.prs[repo] ?? []).filter((p) => st === "ALL" || p.state === st).map((p) => prJson(repo, pr(repo, p.number)));
  out(flag("--json") ? list.map((j) => pick(j, flag("--json"))) : list.map((j) => `${j.number}\t${j.title}\t${j.headRefName}\t${j.state}`).join("\n"));
} else if (area === "pr" && cmd === "view") {
  const repo = repoFlag() ?? die("--repo needed");
  const j = prJson(repo, pr(repo, arg));
  out(flag("--json") ? pick(j, flag("--json")) : `${j.title} #${j.number} ${j.state}\nhead ${j.headRefName} ${j.headRefOid}`);
} else if (area === "pr" && cmd === "checks") {
  const repo = repoFlag() ?? die("--repo needed");
  const p = pr(repo, arg);
  const c = ci(repo, p.headRefOid);
  out(`ci\t${c.conclusion === "success" ? "pass" : "fail"}\t${p.headRefOid}`);
  if (c.conclusion !== "success") { save(); log({ ci: "failure" }); process.exit(1); }
} else if (area === "pr" && cmd === "comment") {
  const repo = repoFlag() ?? die("--repo needed");
  const c = addComment(pr(repo, arg), bodyOf());
  result = { comment: c.id };
  out(`https://github.com/${repo}/pull/${arg}#issuecomment-${c.id}`);
} else if (area === "pr" && cmd === "diff") {
  const repo = repoFlag() ?? die("--repo needed");
  const p = pr(repo, arg);
  out(git(origin(repo), "diff", `refs/heads/main...${p.headRefOid}`));
} else if (area === "pr" && cmd === "merge") {
  const repo = repoFlag() ?? die("--repo needed");
  const p = pr(repo, arg);
  if (p.state !== "OPEN") die(`pull request #${p.number} is not open`);
  const expected = flag("--match-head-commit");
  if (expected && expected !== p.headRefOid) die(`head commit ${p.headRefOid} does not match --match-head-commit ${expected}`);
  if (ci(repo, p.headRefOid).conclusion !== "success") die(`pull request #${p.number} is not mergeable: the ci check failed`);
  p.mergeCommit = squash(repo, p);
  p.state = "MERGED";
  if (p.version) publishRun(repo, p.mergeCommit);
  result = { merged: p.number, mergeCommit: p.mergeCommit };
  out(`✓ Squashed and merged pull request #${p.number} (${p.title})`);
} else if (area === "run" && cmd === "list") {
  const repo = repoFlag() ?? die("--repo needed");
  const wf = flag("--workflow", "-w");
  const list = S.runs.filter((r) => r.repo === repo && (!wf || r.workflowName === wf.replace(/\.ya?ml$/, "")))
    .map(({ log: _, repo: __, ...r }) => r).reverse();
  out(flag("--json") ? list.map((j) => pick(j, flag("--json"))) : list.map((r) => `${r.status}\t${r.conclusion}\t${r.workflowName}\t${r.headSha}\t${r.databaseId}`).join("\n"));
} else if (area === "run" && cmd === "view") {
  const r = S.runs.find((x) => x.databaseId === Number(arg)) ?? die(`no run ${arg}`);
  out(flags["--log"] || flags["--log-failed"] ? r.log : flag("--json") ? pick(r, flag("--json")) : `${r.workflowName} ${r.status} ${r.conclusion} ${r.headSha}`);
} else if (area === "run" && cmd === "rerun") {
  const r = S.runs.find((x) => x.databaseId === Number(arg)) ?? die(`no run ${arg}`);
  if (r.workflowName === "publish") publishRun(r.repo, r.headSha, r.databaseId);
  out(`✓ Requested a re-run of run ${arg}`);
} else die(`this gh fake does not support: gh ${argv.join(" ")}`);
save();
log(result);

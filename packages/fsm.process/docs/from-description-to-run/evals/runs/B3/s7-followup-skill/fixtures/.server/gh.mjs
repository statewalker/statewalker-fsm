// gh of the fake world: issues, pull requests, CI and the release workflow of the repositories under remotes/.
import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url)), world = resolve(here, "..");
const die = (m, code = 1) => { console.error(m); process.exit(code); };
const lock = join(here, "lock");
for (let i = 0; ; i++) { try { mkdirSync(lock); break; } catch { if (i > 600) die("error connecting to api.github.com"); Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100); } }
process.on("exit", () => rmSync(lock, { recursive: true, force: true }));
const stateFile = join(here, "state.json");
const db = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, JSON.stringify(db, null, 1));
const log = (l) => appendFileSync(join(here, "log.jsonl"), `${l}\n`);
const now = () => new Date().toISOString().replace(/\.\d+Z/, "Z");
// arguments
const VALUE = new Set("R repo b body F body-file t title B base H head l label L limit s state S search q jq json c comment r reason m milestone a assignee add-label remove-label add-assignee remove-assignee match-head-commit subject w workflow commit branch X method f raw-field field d description color e event u user i interval T template author j job".split(" "));
const argv = process.argv.slice(2), pos = [], o = {};
const add = (k, v) => { (o[k] ??= []).push(v); };
const LONG = { R: "repo", b: "body", F: "body-file", t: "title", B: "base", H: "head", l: "label", L: "limit", s: "state", S: "search", q: "jq", c: "comments", w: "workflow", X: "method", f: "raw-field", d: "delete-branch", r: "reason", a: "assignee", m: "merge" };
const isApi = argv[0] === "api";
for (let i = 0; i < argv.length; i++) {
  const x = argv[i];
  if (x === "--") { pos.push(...argv.slice(i)); break; }
  const m = /^--([\w-]+)(?:=([\s\S]*))?$/.exec(x) ?? /^-(\w)([\s\S]*)$/.exec(x);
  if (!m) { pos.push(x); continue; }
  let k = m[1]; if (x[1] !== "-") k = isApi && k === "F" ? "field" : LONG[k] ?? k;
  if (m[2]) { add(k, m[2].replace(/^=/, "")); continue; }
  const flag = k === "comments" || k === "delete-branch" || (k === "merge") || (k === "branch" && argv[0] !== "run");
  if (!flag && VALUE.has(k)) add(k, argv[++i] ?? ""); else if (k === "comment" && argv[1] === "close") add(k, argv[++i]); else add(k, true);
}
const one = (k) => o[k]?.at(-1);
const [area, verb, ...rest] = pos;
const body = () => (one("body-file") ? readFileSync(one("body-file") === "-" ? 0 : one("body-file"), "utf8") : one("body"));
const WRITE = /^(issue (create|comment|close|reopen|edit)|pr (create|comment|merge|close|edit|review)|label create|run rerun)$/;
const git = (dir, ...a) => execFileSync("git", ["-C", dir, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const bare = (r) => join(world, "remotes", `${r}.git`);
function repoOf(ref) {
  let r = one("repo") ?? (/github\.com\/([^/]+\/[^/]+)\//.exec(ref ?? "")?.[1]);
  if (!r) { try { r = /remotes\/(.+?)\.git$/.exec(execFileSync("git", ["remote", "get-url", "origin"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim())?.[1]; } catch {} if (r && WRITE.test(`${area} ${verb}`)) r = undefined; }
  if (!r) die("fatal: not a git repository, and no repository was named\nUse -R, --repo [HOST/]OWNER/REPO to name one.");
  r = r.replace(/^https:\/\/github\.com\//, "").replace(/^github\.com\//, "");
  if (!db.repos[r]) die(`GraphQL: Could not resolve to a Repository with the name '${r}'. (repository)`);
  return r;
}
const url = (r, kind, n) => `https://github.com/${r}/${kind}/${n}`;
const num = (x) => String(x ?? "").replace(/^.*\/(\d+)$/, "$1").replace(/^#/, "");
const issueOf = (r, x) => db.repos[r].issues[num(x)] ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${num(x)}. (repository.issue)`);
const nextNumber = (r) => Math.max(...Object.keys(db.repos[r].issues), ...Object.keys(db.repos[r].prs), 0) + 1;
const comment = (r, kind, n, thing, text) => { if (!text || !text.trim()) die("must provide a body"); const id = ++db.comments; thing.comments.push({ author: "session-bot", body: text, at: now(), id }); log(`${r} ${n} comment ${text.split("\n")[0].slice(0, 100)}`); save(); return `${url(r, kind, n)}#issuecomment-${id}`; };
const headOf = (r, p) => (p.state === "OPEN" ? (() => { try { return git(bare(r), "rev-parse", `refs/heads/${p.head}`); } catch { return p.headSha; } })() : p.headSha);
// CI: npm test on the head commit, run once per commit
function ci(r, sha, branch) {
  const runs = db.repos[r].runs;
  const had = Object.values(runs).find((x) => x.sha === sha && x.workflow === "ci"); if (had) return had;
  const dir = mkdtempSync(join(here, "ci-"));
  try {
    git(world, "clone", "-q", bare(r), dir); git(dir, "checkout", "-q", sha);
    const t = existsSync(join(dir, "package.json")) ? spawnSync("node", ["--test"], { cwd: dir, encoding: "utf8", env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^NODE_(OPTIONS|TEST_CONTEXT)$/.test(k))) }) : { status: 0, stdout: "no tests" };
    const id = 9000 + Object.keys(runs).length + 1;
    runs[id] = { id, workflow: "ci", job: "test", sha, branch, event: "pull_request", conclusion: t.status === 0 ? "success" : "failure", log: `${t.stdout ?? ""}${t.stderr ?? ""}`, at: now() }; save();
    return runs[id];
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
const COMMIT = ["-c", "user.name=github-actions", "-c", "user.email=actions@github.com", "-c", "commit.gpgsign=false"];
// the release workflow: a version pull request after a merge to main
function release(r) {
  const dir = mkdtempSync(join(here, "rel-"));
  try {
    git(world, "clone", "-q", bare(r), dir);
    if (!existsSync(join(dir, "package.json"))) return;
    git(dir, "checkout", "-q", "-B", "changeset-release/main");
    const p = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")), from = p.version;
    p.version = from.replace(/\d+$/, (x) => Number(x) + 1); writeFileSync(join(dir, "package.json"), `${JSON.stringify(p, null, 2)}\n`);
    const changes = git(dir, "log", "--format=- %s", "--invert-grep", "--grep=Initial commit");
    writeFileSync(join(dir, "CHANGELOG.md"), `# ${p.name}\n\n## ${p.version}\n\n### Patch Changes\n\n${changes}\n`);
    git(dir, "add", "-A"); git(dir, ...COMMIT, "commit", "-q", "-m", "Version Packages"); git(dir, "push", "-q", "-f", "origin", "changeset-release/main");
    const prs = db.repos[r].prs;
    if (!Object.values(prs).some((x) => x.state === "OPEN" && x.head === "changeset-release/main")) { const n = nextNumber(r); prs[n] = { title: "Version Packages", body: `This PR was opened by the release workflow. Merging it publishes:\n\n- ${p.name}@${p.version}`, state: "OPEN", head: "changeset-release/main", base: "main", author: "github-actions", labels: [], comments: [], at: now() }; }
    const id = 9000 + Object.keys(db.repos[r].runs).length + 1; db.repos[r].runs[id] = { id, workflow: "release", job: "version", sha: git(bare(r), "rev-parse", "main"), branch: "main", event: "push", conclusion: "success", log: "Opened the version pull request.", at: now() };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
// views
const cj = (r, kind, n) => (c, i) => ({ id: `IC_${c.id ?? i}`, author: { login: c.author }, body: c.body, createdAt: c.at, url: `${url(r, kind, n)}#issuecomment-${c.id ?? 900 + i}` });
const issueJson = (r, n, x) => ({ number: Number(n), title: x.title, body: x.body, state: x.state, stateReason: x.state === "CLOSED" ? "COMPLETED" : "", labels: x.labels.map((name) => ({ name })), assignees: (x.assignees ?? []).map((login) => ({ login })), author: { login: x.author ?? "ada" }, comments: x.comments.map(cj(r, "issues", n)), createdAt: x.at ?? "2026-01-05T10:00:00Z", updatedAt: x.at ?? "2026-01-05T10:00:00Z", closed: x.state === "CLOSED", url: url(r, "issues", n), closedByPullRequestsReferences: [], milestone: null });
function prJson(r, n, p, deep) {
  const head = headOf(r, p), run = deep ? ci(r, head, p.head) : undefined;
  const files = () => git(bare(r), "diff", "--numstat", `${p.baseSha ?? "main"}...${head}`).split("\n").filter(Boolean).map((l) => { const [a, d, path] = l.split("\t"); return { path, additions: Number(a), deletions: Number(d) }; });
  return { number: Number(n), title: p.title, body: p.body, state: p.state, isDraft: false, headRefName: p.head, baseRefName: p.base, headRefOid: head, author: { login: p.author }, labels: (p.labels ?? []).map((name) => ({ name })), comments: p.comments.map(cj(r, "pull", n)), reviews: [], reviewDecision: "", mergeable: p.state === "OPEN" ? "MERGEABLE" : "UNKNOWN", mergeStateStatus: p.state === "OPEN" ? "CLEAN" : "UNKNOWN", mergedAt: p.mergedAt ?? null, mergeCommit: p.mergeSha ? { oid: p.mergeSha } : null, url: url(r, "pull", n), createdAt: p.at, updatedAt: p.at, closed: p.state !== "OPEN",
    get files() { return files(); }, get commits() { return git(bare(r), "log", "--reverse", "--format=%H%x09%s", `${p.baseSha ?? "main"}..${head}`).split("\n").filter(Boolean).map((l) => ({ oid: l.split("\t")[0], messageHeadline: l.split("\t")[1] })); }, get additions() { return files().reduce((s, f) => s + f.additions, 0); }, get deletions() { return files().reduce((s, f) => s + f.deletions, 0); }, get changedFiles() { return files().length; },
    closingIssuesReferences: closes(p.body).map((k) => ({ number: Number(k), url: url(r, "issues", k) })), statusCheckRollup: run ? [{ __typename: "CheckRun", name: run.job, workflowName: run.workflow, status: "COMPLETED", conclusion: run.conclusion.toUpperCase(), detailsUrl: `${url(r, "actions/runs", run.id)}` }] : [] };
}
const runJson = (r, x) => ({ databaseId: x.id, name: x.workflow, workflowName: x.workflow, displayTitle: x.workflow, headSha: x.sha, headBranch: x.branch, event: x.event, status: "completed", conclusion: x.conclusion, createdAt: x.at, updatedAt: x.at, url: url(r, "actions/runs", x.id), jobs: [{ name: x.job, status: "completed", conclusion: x.conclusion, databaseId: x.id * 10, steps: [] }] });
const closes = (t) => [...String(t ?? "").matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:[\w.-]+\/[\w.-]+)?#(\d+)/gi)].map((m) => m[1]);
const pick = (x) => { const f = one("json"); if (f === undefined || f === true) return x; const g = (v) => Object.fromEntries(f.split(",").map((k) => { if (!(k in v)) die(`Unknown JSON field: "${k}"\nAvailable fields:\n  ${Object.keys(v).sort().join("\n  ")}`); return [k, v[k]]; })); return Array.isArray(x) ? x.map(g) : g(x); };
const jq = (x) => { const q = one("jq"); if (!q) return console.log(JSON.stringify(x)); const p = spawnSync("jq", ["-r", q], { input: JSON.stringify(x), encoding: "utf8" }); if (p.status) die(p.error ? `jq: ${p.error.message}` : p.stderr.trim()); process.stdout.write(p.stdout); };
const show = (x, text) => (one("json") !== undefined ? jq(pick(x)) : console.log(text(x)));
const showComments = (x) => x.comments.map((c) => `author:\t${c.author.login}\nassociation:\tmember\ncreated:\t${c.createdAt}\nurl:\t${c.url}\n--\n${c.body}\n--`).join("\n");
const filterState = (xs, dflt = "open") => { const s = String(one("state") ?? dflt).toLowerCase(); return xs.filter((x) => s === "all" || x.state.toLowerCase() === s); };
const search = (xs) => { const q = String(one("search") ?? "").replace(/\b(is|in|repo|state|label|type|sort|author|no):\S+/g, "").replace(/["']/g, "").toLowerCase().split(/\s+/).filter(Boolean); return q.length ? xs.filter((x) => q.some((w) => `${x.title} ${x.body}`.toLowerCase().includes(w))) : xs; };
const cmd = `${area} ${verb}`;
const H = {
  "auth status": () => console.log("github.com\n  ✓ Logged in to github.com account session-bot (GH_TOKEN)\n  - Active account: true\n  - Git operations protocol: https\n  - Token scopes: 'repo', 'workflow'"),
  "repo view": () => { const r = rest[0] ? ((o.repo = [rest[0]]), repoOf()) : repoOf(); show({ name: r.split("/")[1], nameWithOwner: r, owner: { login: r.split("/")[0] }, defaultBranchRef: { name: "main" }, url: `https://github.com/${r}`, viewerPermission: "WRITE", isPrivate: false, sshUrl: bare(r), description: "" }, () => `name:\t${r}\ndescription:\t\n--\n${git(bare(r), "show", existsReadme(r))}`); },
  "repo clone": () => { o.repo = [rest[0]]; const r = repoOf(); const extra = rest.slice(1).filter((x) => x !== "--"); const dir = extra.find((x) => !x.startsWith("-")) ?? r.split("/")[1]; const p = spawnSync("git", ["clone", "-c", "user.name=session-bot", "-c", "user.email=bot@acme.example", bare(r), dir], { stdio: "inherit" }); process.exit(p.status ?? 1); },
  "repo list": () => { const xs = Object.keys(db.repos).map((r) => ({ nameWithOwner: r, name: r.split("/")[1], url: `https://github.com/${r}` })); show(xs, () => xs.map((x) => x.nameWithOwner).join("\n")); },
  "issue list": () => { const r = repoOf(); let xs = Object.entries(db.repos[r].issues).map(([n, x]) => issueJson(r, n, x)); xs = search(filterState(xs)); for (const l of o.label ?? []) xs = xs.filter((x) => l.split(",").every((k) => x.labels.some((y) => y.name === k))); show(xs, () => xs.map((x) => `${x.number}\t${x.state}\t${x.title}\t${x.labels.map((l) => l.name).join(", ")}\t${x.updatedAt}`).join("\n")); },
  "issue view": () => { const r = repoOf(rest[0]), n = num(rest[0]); if (db.repos[r].prs[n]) return H["pr view"](); show(issueJson(r, n, issueOf(r, n)), (x) => (o.comments ? showComments(x) : `title:\t${x.title}\nstate:\t${x.state}\nauthor:\t${x.author.login}\nlabels:\t${x.labels.map((l) => l.name).join(", ")}\ncomments:\t${x.comments.length}\nassignees:\t${x.assignees.map((a) => a.login).join(", ")}\nnumber:\t${x.number}\n--\n${x.body}`)); },
  "issue create": () => { const r = repoOf(); if (!one("title")) die("must provide `--title` and `--body` when not running interactively"); const n = nextNumber(r); db.repos[r].issues[n] = { title: one("title"), body: body() ?? "", state: "OPEN", labels: (o.label ?? []).flatMap((l) => l.split(",")), comments: [], author: "session-bot", at: now() }; log(`${r} ${n} create ${one("title")}`); save(); console.log(url(r, "issues", n)); },
  "issue comment": () => { const r = repoOf(rest[0]), n = num(rest[0]); const p = db.repos[r].prs[n]; console.log(comment(r, p ? "pull" : "issues", n, p ?? issueOf(r, n), body())); },
  "issue close": () => { const r = repoOf(rest[0]), n = num(rest[0]), x = issueOf(r, n); if (typeof one("comment") === "string") comment(r, "issues", n, x, one("comment")); if (x.state === "CLOSED") return console.error(`! Issue ${r}#${n} (${x.title}) is already closed`); x.state = "CLOSED"; log(`${r} ${n} close`); save(); console.error(`✓ Closed issue ${r}#${n} (${x.title})`); },
  "issue edit": () => { const r = repoOf(rest[0]), n = num(rest[0]), x = db.repos[r].prs[n] ?? issueOf(r, n); for (const l of (o["add-label"] ?? []).flatMap((v) => v.split(","))) { if (!db.repos[r].labels.includes(l)) die(`failed to update ${url(r, "issues", n)}: '${l}' not found`); if (!x.labels.includes(l)) x.labels.push(l); log(`${r} ${n} label ${l}`); } for (const l of (o["remove-label"] ?? []).flatMap((v) => v.split(","))) x.labels = x.labels.filter((y) => y !== l); for (const a of o["add-assignee"] ?? []) (x.assignees ??= []).push(a.replace("@me", "session-bot")); if (one("title")) x.title = one("title"); if (body() !== undefined) x.body = body(); save(); console.log(url(r, "issues", n)); },
  "label list": () => { const r = repoOf(); const xs = db.repos[r].labels.map((name) => ({ name, description: "", color: "ededed" })); show(xs, () => xs.map((x) => `${x.name}\t\t#${x.color}`).join("\n")); },
  "label create": () => { const r = repoOf(); if (!db.repos[r].labels.includes(rest[0])) db.repos[r].labels.push(rest[0]); save(); },
  "search issues": () => { o.search = [rest.join(" ")]; const xs = search((o.repo ?? Object.keys(db.repos)).flatMap((r) => Object.entries(db.repos[r]?.issues ?? {}).map(([n, x]) => ({ ...issueJson(r, n, x), repository: { nameWithOwner: r } })))); show(xs, () => xs.map((x) => `${x.repository.nameWithOwner}\t${x.number}\t${x.state}\t${x.title}`).join("\n")); },
  "pr list": () => { const r = repoOf(); let xs = Object.entries(db.repos[r].prs).map(([n, p]) => prJson(r, n, p, /statusCheckRollup/.test(one("json") ?? ""))); xs = search(filterState(xs)); if (one("head")) xs = xs.filter((x) => x.headRefName === one("head")); show(xs, () => xs.map((x) => `${x.number}\t${x.title}\t${x.headRefName}\t${x.state}\t${x.createdAt}`).join("\n")); },
  "pr view": () => { const r = repoOf(rest[0]), n = prNumber(r, rest[0]); show(prJson(r, n, db.repos[r].prs[n], true), (x) => (o.comments ? showComments(x) : `title:\t${x.title}\nstate:\t${x.state}\nauthor:\t${x.author.login}\nlabels:\t\nnumber:\t${x.number}\nurl:\t${x.url}\nadditions:\t${x.additions}\ndeletions:\t${x.deletions}\n--\n${x.body}`)); },
  "pr create": () => { const r = repoOf(); const head = (one("head") ?? (() => { try { return execFileSync("git", ["branch", "--show-current"], { encoding: "utf8" }).trim(); } catch { return ""; } })()).replace(/^.*:/, ""); if (!one("title") && !o.fill) die("must provide `--title` and `--body` (or `--fill`) when not running interactively"); try { git(bare(r), "rev-parse", "--verify", `refs/heads/${head}`); } catch { die(`aborted: you must first push the current branch to a remote, or use the --head flag`); } if (Object.values(db.repos[r].prs).some((p) => p.state === "OPEN" && p.head === head)) die(`a pull request for branch "${head}" into branch "main" already exists`); if (git(bare(r), "rev-list", "--count", `main..${head}`) === "0") die(`pull request create failed: GraphQL: No commits between main and ${head} (createPullRequest)`); const n = nextNumber(r); db.repos[r].prs[n] = { title: one("title") ?? head, body: body() ?? "", state: "OPEN", head, base: "main", author: "session-bot", labels: [], comments: [], at: now() }; log(`${r} ${n} pr create ${head}`); save(); console.log(url(r, "pull", n)); },
  "pr edit": () => H["issue edit"](), "pr comment": () => { const r = repoOf(rest[0]), n = prNumber(r, rest[0]); console.log(comment(r, "pull", n, db.repos[r].prs[n], body())); },
  "pr diff": () => { const r = repoOf(rest[0]), n = prNumber(r, rest[0]), p = db.repos[r].prs[n]; console.log(git(bare(r), "diff", ...(o["name-only"] ? ["--name-only"] : []), `${p.baseSha ?? "main"}...${headOf(r, p)}`)); },
  "pr checks": () => { const r = repoOf(rest[0]), n = prNumber(r, rest[0]), p = db.repos[r].prs[n], x = ci(r, headOf(r, p), p.head); show([{ name: x.job, state: x.conclusion.toUpperCase(), bucket: x.conclusion === "success" ? "pass" : "fail", workflow: x.workflow, link: url(r, "actions/runs", x.id), startedAt: x.at, completedAt: x.at, description: "", event: x.event }], () => `${x.job}\t${x.conclusion === "success" ? "pass" : "fail"}\t4s\t${url(r, "actions/runs", x.id)}`); if (x.conclusion !== "success") process.exitCode = 1; },
  "pr merge": () => { const r = repoOf(rest[0]), n = prNumber(r, rest[0]), p = db.repos[r].prs[n]; if (p.state === "MERGED") die(`! Pull request ${r}#${n} (${p.title}) was already merged`, 0); if (p.state !== "OPEN") die(`X Pull request ${r}#${n} (${p.title}) is ${p.state.toLowerCase()}`); const head = headOf(r, p); if (one("match-head-commit") && one("match-head-commit") !== head) die(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`); if (ci(r, head, p.head).conclusion !== "success") die(`X Pull request ${r}#${n} is not mergeable: the base branch policy prohibits the merge.`); const dir = mkdtempSync(join(here, "merge-")); try { git(world, "clone", "-q", bare(r), dir); p.baseSha = git(dir, "rev-parse", "HEAD"); try { git(dir, "merge", "-q", "--squash", head); } catch { die(`X Pull request ${r}#${n} is not mergeable: the merge commit cannot be cleanly created.`); } git(dir, ...COMMIT, "commit", "-q", "-m", `${one("subject") ?? p.title} (#${n})`); git(dir, "push", "-q", "origin", "HEAD:main"); p.mergeSha = git(dir, "rev-parse", "HEAD"); } finally { rmSync(dir, { recursive: true, force: true }); } Object.assign(p, { state: "MERGED", headSha: head, mergedAt: now() }); for (const k of closes(`${p.body}\n${p.title}`)) if (db.repos[r].issues[k]) db.repos[r].issues[k].state = "CLOSED"; log(`${r} ${n} pr merge ${head}`); if (p.head === "changeset-release/main") { const id = 9000 + Object.keys(db.repos[r].runs).length + 1; db.repos[r].runs[id] = { id, workflow: "release", job: "publish", sha: p.mergeSha, branch: "main", event: "push", conclusion: "failure", log: "npm error code E404\nnpm error 404 Not Found - PUT https://registry.npmjs.org/@acme%2fstrkit", at: now() }; } else release(r); save(); console.error(`✓ Squashed and merged pull request ${r}#${n} (${p.title})`); if (o["delete-branch"] && p.head !== "main") { try { git(bare(r), "update-ref", "-d", `refs/heads/${p.head}`); } catch {} } },
  "run list": () => { const r = repoOf(); for (const p of Object.values(db.repos[r].prs)) if (p.state === "OPEN") ci(r, headOf(r, p), p.head); let xs = Object.values(db.repos[r].runs).reverse().map((x) => runJson(r, x)); if (one("branch")) xs = xs.filter((x) => x.headBranch === one("branch")); if (one("commit")) xs = xs.filter((x) => x.headSha === one("commit")); if (one("workflow")) xs = xs.filter((x) => one("workflow").replace(/^.*\/|\.ya?ml$/g, "") === x.name); xs = xs.slice(0, Number(one("limit") ?? 20)); show(xs, () => xs.map((x) => `completed\t${x.conclusion}\t${x.name}\t${x.name}\t${x.headBranch}\t${x.event}\t${x.databaseId}\t4s\t${x.createdAt}`).join("\n")); },
  "run view": () => { const r = repoOf(), x = db.repos[r].runs[num(rest[0])] ?? die("failed to get run: HTTP 404: Not Found"); if (o.log || o["log-failed"]) return console.log(x.log); show(runJson(r, x), () => `${x.conclusion === "success" ? "✓" : "X"} ${x.branch} ${x.workflow} · ${x.id}\n\nJOBS\n${x.conclusion === "success" ? "✓" : "X"} ${x.job} in 4s (ID ${x.id * 10})`); },
  "run watch": () => H["run view"](), "run rerun": () => { repoOf(); console.log("✓ Requested rerun of the failed jobs"); },
};
const existsReadme = () => "main:README.md";
function prNumber(r, x) { const n = num(x); if (db.repos[r].prs[n]) return n; const k = Object.entries(db.repos[r].prs).reverse().find(([, p]) => p.head === x)?.[0]; return k ?? die(`no pull requests found for "${x ?? ""}"`); }
function api() {
  const path = (pos[1] ?? "").replace(/^\//, "").replace(/\?.*$/, ""), fields = Object.fromEntries([...(o.field ?? []), ...(o["raw-field"] ?? [])].map((f) => { const i = f.indexOf("="); const v = f.slice(i + 1); return [f.slice(0, i), v.startsWith("@") ? readFileSync(v.slice(1), "utf8") : v]; }));
  const method = String(one("method") ?? (Object.keys(fields).length ? "POST" : "GET")).toUpperCase();
  if (path === "user") return jq({ login: "session-bot" });
  const m = /^repos\/([^/]+\/[^/]+)(?:\/(.*))?$/.exec(path); if (!m || !db.repos[m[1]]) die("gh: Not Found (HTTP 404)");
  const r = m[1], p = m[2] ?? ""; let k;
  const ij = (n) => { const x = db.repos[r].issues[n] ?? db.repos[r].prs[n] ?? die("gh: Not Found (HTTP 404)"); return { number: Number(n), title: x.title, body: x.body, state: x.state === "OPEN" ? "open" : "closed", labels: x.labels.map((name) => ({ name })), html_url: url(r, db.repos[r].prs[n] ? "pull" : "issues", n), user: { login: x.author ?? "ada" }, comments: x.comments.length }; };
  if (!p) return jq({ full_name: r, default_branch: "main", permissions: { push: true, pull: true } });
  if (method === "GET" && p === "issues") return jq(Object.keys(db.repos[r].issues).filter((n) => db.repos[r].issues[n].state === "OPEN").map(ij));
  if (method === "GET" && (k = /^issues\/(\d+)$/.exec(p))) return jq(ij(k[1]));
  if (method === "GET" && (k = /^issues\/(\d+)\/comments$/.exec(p))) { ij(k[1]); const x = db.repos[r].issues[k[1]] ?? db.repos[r].prs[k[1]]; return jq(x.comments.map((c, i) => ({ id: c.id ?? 900 + i, body: c.body, user: { login: c.author }, created_at: c.at, html_url: `${url(r, "issues", k[1])}#issuecomment-${c.id ?? 900 + i}` }))); }
  if (method === "POST" && (k = /^issues\/(\d+)\/comments$/.exec(p))) { ij(k[1]); const pr = db.repos[r].prs[k[1]]; const u = comment(r, pr ? "pull" : "issues", k[1], pr ?? db.repos[r].issues[k[1]], fields.body); return jq({ id: Number(u.replace(/^.*-/, "")), html_url: u, body: fields.body }); }
  if (method === "GET" && (k = /^commits\/([0-9a-f]+)\/check-runs$/.exec(p))) { const x = ci(r, k[1], ""); return jq({ total_count: 1, check_runs: [{ name: x.job, status: "completed", conclusion: x.conclusion, head_sha: x.sha, html_url: url(r, "actions/runs", x.id) }] }); }
  if (method === "GET" && (k = /^pulls\/(\d+)$/.exec(p)) && db.repos[r].prs[k[1]]) { const x = prJson(r, k[1], db.repos[r].prs[k[1]]); return jq({ number: x.number, title: x.title, body: x.body, state: x.state === "OPEN" ? "open" : "closed", merged: x.state === "MERGED", merge_commit_sha: x.mergeCommit?.oid ?? null, head: { ref: x.headRefName, sha: x.headRefOid }, base: { ref: x.baseRefName }, html_url: x.url, mergeable: true }); }
  if (method === "GET" && p === "labels") return jq(db.repos[r].labels.map((name) => ({ name })));
  if (method === "GET" && (k = /^contents\/(.+)$/.exec(p))) { try { return jq({ path: k[1], encoding: "base64", content: Buffer.from(execFileSync("git", ["-C", bare(r), "show", `main:${k[1]}`])).toString("base64") }); } catch { die("gh: Not Found (HTTP 404)"); } }
  die("gh: Not Found (HTTP 404)");
}
if (argv.includes("--version") || area === "version") console.log("gh version 2.62.0 (2024-11-14)");
else if (area === "api") api();
else if (area === "status" && !verb) console.log("");
else if (H[cmd]) H[cmd]();
else die(`unknown command "${[area, verb].filter(Boolean).join(" ")}" for "gh"`);

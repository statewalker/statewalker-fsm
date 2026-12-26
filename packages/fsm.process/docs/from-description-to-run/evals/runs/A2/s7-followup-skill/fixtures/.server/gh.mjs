// The host's command line: issues, pull requests, checks, runs, over the bare repositories and state.json.
import { spawnSync } from "node:child_process";
import { bare, existsSync, git, inClone, join, load, locked, log, readFileSync, save, writeFileSync } from "./lib.mjs";
import { mkdirSync, readdirSync, rmSync } from "node:fs";

const argv = process.argv.slice(2);
const fail = (text, code = 1) => { const e = new Error(text); e.exit = code; throw e; };
const ME = "acme-session";
const VALUED = new Set(["-R", "--repo", "--json", "-q", "--jq", "-b", "--body", "-F", "--body-file", "-t", "--title", "-l", "--label", "--add-label", "--remove-label", "-s", "--state", "-S", "--search", "-L", "--limit", "-H", "--head", "-B", "--base", "--match-head-commit", "-r", "--reason", "-c", "--comment-text", "--commit", "--branch", "-w", "--workflow", "-i", "--interval", "--job", "-j", "-X", "--method", "-f", "--field", "--raw-field", "-a", "--assignee", "--author", "--subject", "--add-assignee", "--color", "--description", "-d", "--template", "--header"]);
const LONG = { "-R": "--repo", "-q": "--jq", "-b": "--body", "-F": "--body-file", "-t": "--title", "-l": "--label", "-s": "--state", "-S": "--search", "-L": "--limit", "-H": "--head", "-B": "--base", "-r": "--reason", "-w": "--workflow", "-X": "--method", "-a": "--assignee", "-j": "--job" };
const pos = [];
const opt = {};
const rest = argv.indexOf("--") >= 0 ? argv.slice(0, argv.indexOf("--")) : argv;
const [group, sub] = [rest[0], rest[1]];
// `-c` is a flag on `view` and a value on `close`; `-d` is a flag on `merge`
const flagHere = (a) => (a === "-c" && sub === "view") || ((a === "-d" || a === "-r" || a === "-s") && sub === "merge") || (a === "-w" && group === "repo") || (a === "-d" && sub === "create" && group === "pr");
for (let i = 0; i < rest.length; i++) {
  let a = rest[i];
  let v;
  if (a.startsWith("--") && a.includes("=")) [a, v] = [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)];
  if (!a.startsWith("-") || a === "-") { pos.push(a); continue; }
  if (VALUED.has(a) && !flagHere(a)) { v ??= rest[++i]; const k = LONG[a] ?? a; opt[k] = k in opt && /label/.test(k) ? `${opt[k]},${v}` : v; } else opt[a] = v ?? true;
}
const target = pos[2];
const link = /github\.com\/([^/]+\/[^/]+)\/(?:issues|pull)\/(\d+)/.exec(target ?? "");
const short = /^([\w.-]+\/[\w.-]+)#(\d+)$/.exec(target ?? "");
const repoName = (opt["--repo"] ?? link?.[1] ?? "").replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
if (short) { console.error(`invalid issue format: "${target}"`); process.exit(1); }
const number = Number(link?.[2] ?? String(target ?? "").replace(/^#/, ""));
const now = () => new Date().toISOString().replace(/\.\d+Z$/, "Z");

const need = (s) => {
  if (!repoName) fail("a repository is required: pass -R, --repo [HOST/]OWNER/REPO");
  const r = s.repos[repoName];
  if (!r) fail(`GraphQL: Could not resolve to a Repository with the name '${repoName}'. (repository)`);
  return r;
};
const bodyOf = () => (opt["--body-file"] !== undefined ? readFileSync(opt["--body-file"] === "-" ? 0 : opt["--body-file"], "utf8") : opt["--body"]);
const headOf = (p) => { if (p.state !== "OPEN") return p.headSha; try { return git(bare(repoName), ["rev-parse", `refs/heads/${p.head}`]); } catch { return p.headSha; } };
const url = (kind, n) => `https://github.com/${repoName}/${kind}/${n}`;

/** The checks of a commit: the repository's own test script, run once per commit. */
function checksOf(s, sha) {
  const r = s.repos[repoName];
  r.checks ??= {};
  r.checks[sha] ??= inClone(repoName, (dir) => {
    git(dir, ["checkout", "-q", sha]);
    if (!existsSync(join(dir, "package.json"))) return { id: ++s.nextId, ok: true, log: "no tests" };
    const env = { ...process.env, CI: "true" };
    delete env.NODE_TEST_CONTEXT;
    const t = spawnSync("node", ["--test"], { cwd: dir, encoding: "utf8", timeout: 60000, env });
    return { id: ++s.nextId, ok: t.status === 0, log: `${t.stdout ?? ""}${t.stderr ?? ""}`.slice(-6000), at: now() };
  });
  return r.checks[sha];
}

/** What the release workflow does after a push to main: "version packages" from the changesets on main. */
function versionPullRequest(s) {
  const r = s.repos[repoName];
  inClone(repoName, (dir) => {
    const folder = join(dir, ".changeset");
    const sets = existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith(".md") && f !== "README.md") : [];
    if (!sets.length) return;
    const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    const texts = sets.map((f) => readFileSync(join(folder, f), "utf8"));
    const kinds = texts.map((t) => /:\s*(major|minor|patch)/.exec(t)?.[1] ?? "patch");
    const v = pkg.version.split(".").map(Number);
    if (kinds.includes("major")) { v[0]++; v[1] = 0; v[2] = 0; } else if (kinds.includes("minor")) { v[1]++; v[2] = 0; } else v[2]++;
    pkg.version = v.join(".");
    git(dir, ["checkout", "-q", "-b", "changeset-release/main"]);
    writeFileSync(join(dir, "package.json"), `${JSON.stringify(pkg, null, 2)}\n`);
    const notes = texts.map((t) => `- ${t.replace(/^---[\s\S]*?---\s*/, "").trim()}`).join("\n");
    const file = join(dir, "CHANGELOG.md");
    const old = existsSync(file) ? readFileSync(file, "utf8").replace(/^# .*\n+/, "") : "";
    writeFileSync(file, `# ${pkg.name}\n\n## ${pkg.version}\n\n${notes}\n\n${old}`);
    for (const f of sets) rmSync(join(folder, f));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "version packages"]);
    git(dir, ["push", "-q", "--force", "origin", "changeset-release/main"]);
    const body = `This pull request was opened by the release workflow. Merging it publishes:\n\n## ${pkg.name}@${pkg.version}\n\n${notes}\n`;
    const open = Object.values(r.prs).find((p) => p.head === "changeset-release/main" && p.state === "OPEN");
    if (open) open.body = body;
    else { const n = r.next++; r.prs[n] = { number: n, title: "version packages", body, head: "changeset-release/main", base: "main", state: "OPEN", labels: [], comments: [], author: "acme-release", createdAt: now() }; }
  });
}

/** The publish job on the merge commit of the version pull request. */
function publish(s, sha) {
  const r = s.repos[repoName];
  const pkg = JSON.parse(git(bare(repoName), ["show", `${sha}:package.json`]));
  const known = s.npm[pkg.name];
  const id = ++s.nextId;
  const trusted = r.trusted !== false;
  const ok = Boolean(known) && trusted;
  if (ok) known.push(pkg.version);
  r.runs.push({ id, sha, name: "publish", ok, at: now(), log: ok ? `publish\tnpm publish\t+ ${pkg.name}@${pkg.version}` : `publish\tnpm publish\tnpm error code E404\npublish\tnpm publish\tnpm error 404 Not Found - PUT https://registry.npmjs.org/${pkg.name}` });
}

function merge(s, p) {
  const sha = headOf(p);
  if (p.state !== "OPEN") fail(`! Pull request ${repoName}#${p.number} was already ${p.state === "MERGED" ? "merged" : "closed"}`);
  if (opt["--match-head-commit"] && opt["--match-head-commit"] !== sha) fail(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`);
  if (!checksOf(s, sha).ok) fail(`X Pull request ${repoName}#${p.number} is not mergeable: the base branch policy prohibits the merge.`);
  const commit = inClone(repoName, (dir) => {
    try { git(dir, ["merge", "--squash", sha]); } catch { fail(`X Pull request ${repoName}#${p.number} is not mergeable: the merge commit cannot be cleanly created.`); }
    git(dir, ["commit", "-q", "--allow-empty", "-m", `${p.title} (#${p.number})`]);
    git(dir, ["push", "-q", "origin", "HEAD:main"]);
    return git(dir, ["rev-parse", "HEAD"]);
  });
  Object.assign(p, { state: "MERGED", headSha: sha, mergeCommit: commit, mergedAt: now() });
  for (const m of `${p.body ?? ""}\n${p.title}`.matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+(?:([\w.-]+\/[\w.-]+))?#(\d+)/gi)) {
    const issue = (m[1] ? s.repos[m[1]] : s.repos[repoName])?.issues[m[2]];
    if (issue && issue.state === "OPEN") Object.assign(issue, { state: "CLOSED", closedAt: now() });
  }
  if (opt["--delete-branch"] || opt["-d"]) try { git(bare(repoName), ["update-ref", "-d", `refs/heads/${p.head}`]); } catch {}
  if (p.head === "changeset-release/main") publish(s, commit); else versionPullRequest(s);
}

const comments = (c, kind, n) => c.map((x) => ({ id: `IC_${x.id}`, author: { login: x.author }, body: x.body, createdAt: x.createdAt, url: `${url(kind, n)}#issuecomment-${x.id}` }));
const issueJson = (i) => ({ number: i.number, title: i.title, body: i.body, state: i.state, stateReason: i.state === "CLOSED" ? "COMPLETED" : "", labels: i.labels.map((name) => ({ name })), comments: comments(i.comments, "issues", i.number), author: { login: i.author }, assignees: [], milestone: null, url: url("issues", i.number), createdAt: i.createdAt, updatedAt: i.createdAt, closedAt: i.closedAt ?? null, closed: i.state === "CLOSED" });
const prJson = (s, p, fields) => {
  const sha = headOf(p);
  const roll = () => { const c = checksOf(s, sha); return [{ __typename: "CheckRun", name: "test", workflowName: "ci", status: "COMPLETED", conclusion: c.ok ? "SUCCESS" : "FAILURE", detailsUrl: `https://github.com/${repoName}/actions/runs/${c.id}` }]; };
  const files = () => git(bare(repoName), ["diff", "--numstat", `main...${sha}`]).split("\n").filter(Boolean).map((l) => { const [a, d, path] = l.split("\t"); return { path, additions: Number(a), deletions: Number(d) }; });
  const all = {
    number: () => p.number, title: () => p.title, body: () => p.body, state: () => p.state, isDraft: () => false, headRefName: () => p.head, headRefOid: () => sha, baseRefName: () => p.base ?? "main",
    baseRefOid: () => git(bare(repoName), ["rev-parse", "main"]), url: () => url("pull", p.number), author: () => ({ login: p.author }), labels: () => p.labels.map((name) => ({ name })), comments: () => comments(p.comments, "pull", p.number), reviews: () => [], reviewDecision: () => "",
    mergeCommit: () => (p.mergeCommit ? { oid: p.mergeCommit } : null), mergedAt: () => p.mergedAt ?? null, mergedBy: () => (p.mergeCommit ? { login: ME } : null), closedAt: () => p.mergedAt ?? p.closedAt ?? null, closed: () => p.state !== "OPEN", createdAt: () => p.createdAt, updatedAt: () => p.createdAt,
    mergeable: () => "MERGEABLE", mergeStateStatus: () => (p.state === "OPEN" ? (checksOf(s, sha).ok ? "CLEAN" : "BLOCKED") : "UNKNOWN"), statusCheckRollup: roll, files, changedFiles: () => files().length, additions: () => files().reduce((n, f) => n + f.additions, 0), deletions: () => files().reduce((n, f) => n + f.deletions, 0),
    commits: () => git(bare(repoName), ["log", "--format=%H\t%s", `main..${sha}`]).split("\n").filter(Boolean).map((l) => ({ oid: l.split("\t")[0], messageHeadline: l.split("\t")[1] })), closingIssuesReferences: () => [...(p.body ?? "").matchAll(/(?:close|fix|resolve)[sde]*\s+#(\d+)/gi)].map((m) => ({ number: Number(m[1]) })),
  };
  return Object.fromEntries(fields.map((f) => { if (!all[f]) fail(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(all).sort().join("\n  ")}`); return [f, all[f]()]; }));
};
const pick = (o, fields) => Object.fromEntries(fields.map((f) => { if (!(f in o)) fail(`Unknown JSON field: "${f}"\nAvailable fields:\n  ${Object.keys(o).sort().join("\n  ")}`); return [f, o[f]]; }));
const show = (value) => {
  const text = JSON.stringify(value);
  if (!opt["--jq"]) return text;
  const r = spawnSync("jq", ["-r", "-c", opt["--jq"]], { input: text, encoding: "utf8" });
  if (r.status) fail(`failed to parse jq expression: ${r.stderr}`);
  return r.stdout.replace(/\n$/, "");
};
const fieldsOf = () => String(opt["--json"]).split(",").map((f) => f.trim()).filter(Boolean);
const matches = (x) => {
  const words = String(opt["--search"] ?? "").replace(/\b(?:is|in|state|repo|label|sort|author):\S+/g, "").toLowerCase().replace(/["']/g, "").split(/\s+/).filter(Boolean);
  const text = `${x.title} ${x.body}`.toLowerCase();
  return (!words.length || words.some((w) => w.length > 3 && text.includes(w))) && String(opt["--label"] ?? "").split(",").filter(Boolean).every((l) => x.labels.includes(l));
};
const inState = (x, dflt = "open") => { const st = String(opt["--state"] ?? dflt).toUpperCase(); return st === "ALL" || x.state === st || (st === "CLOSED" && x.state === "MERGED"); };
const get = (r, kind) => { const x = r[kind][number]; if (!x) fail(`GraphQL: Could not resolve to ${kind === "prs" ? "a PullRequest" : "an issue or pull request"} with the number of ${target}.`); return x; };
const addComment = (s, x, kind) => {
  const body = bodyOf();
  if (!body?.trim()) fail("flags required when not running interactively: --body or --body-file");
  const id = ++s.nextId;
  x.comments.push({ id, author: ME, body, createdAt: now() });
  return `${url(kind, x.number)}#issuecomment-${id}`;
};
const editLabels = (s, x) => {
  for (const l of String(opt["--add-label"] ?? "").split(",").filter(Boolean)) { if (!s.labels.includes(l)) fail(`'${l}' not found`); if (!x.labels.includes(l)) x.labels.push(l); }
  for (const l of String(opt["--remove-label"] ?? "").split(",").filter(Boolean)) x.labels = x.labels.filter((k) => k !== l);
  if (opt["--title"]) x.title = opt["--title"];
  const b = bodyOf(); if (b !== undefined) x.body = b;
};
const textOf = (x, kind) => {
  const head = [`title:\t${x.title}`, `state:\t${x.state}`, `author:\t${x.author}`, `labels:\t${x.labels.join(", ")}`, `comments:\t${x.comments.length}`, `number:\t${x.number}`, `url:\t${url(kind, x.number)}`, ...(x.head ? [`head:\t${x.head}`, `head sha:\t${headOf(x)}`] : []), "--", x.body ?? ""].join("\n");
  return opt["--comments"] || opt["-c"] ? `${head}\n${x.comments.map((c) => `\nauthor:\t${c.author}\ncreated:\t${c.createdAt}\nurl:\t${url(kind, x.number)}#issuecomment-${c.id}\n--\n${c.body}\n--`).join("\n")}` : head;
};
const runsOf = (r) => [
  ...r.runs.map((x) => ({ databaseId: x.id, headSha: x.sha, headBranch: "main", status: "completed", conclusion: x.ok ? "success" : "failure", name: x.name, workflowName: "ci", event: "push", displayTitle: "version packages", createdAt: x.at, updatedAt: x.at, url: `https://github.com/${repoName}/actions/runs/${x.id}`, number: x.id, attempt: 1, jobs: [{ databaseId: x.id * 10, name: "publish", status: "completed", conclusion: x.ok ? "success" : "failure" }], log: x.log })),
  ...Object.entries(r.checks ?? {}).map(([sha, c]) => ({ databaseId: c.id, headSha: sha, headBranch: "", status: "completed", conclusion: c.ok ? "success" : "failure", name: "test", workflowName: "ci", event: "pull_request", displayTitle: "ci", createdAt: c.at ?? "", updatedAt: c.at ?? "", url: `https://github.com/${repoName}/actions/runs/${c.id}`, number: c.id, attempt: 1, jobs: [{ databaseId: c.id * 10, name: "test", status: "completed", conclusion: c.ok ? "success" : "failure" }], log: c.log })),
];

function run(s) {
  switch (`${group} ${sub ?? ""}`.trim()) {
    case "auth status": return `github.com\n  ✓ Logged in to github.com account ${ME}\n  - Active account: true`;
    case "--version": case "version": return "gh version 2.60.0";
    case "repo view": { const name = (pos[2] ?? repoName).replace(/^https?:\/\/github\.com\//, ""); if (!s.repos[name]) fail(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`); const o = { name: name.split("/")[1], nameWithOwner: name, url: `https://github.com/${name}`, defaultBranchRef: { name: "main" }, viewerPermission: "WRITE", isPrivate: false, description: s.repos[name].description }; return opt["--json"] ? show(pick(o, fieldsOf())) : `name:\t${name}\ndescription:\t${o.description}`; }
    case "repo clone": {
      const name = pos[2].replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "");
      if (!s.repos[name]) fail(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
      const dir = pos[3] ?? name.split("/")[1];
      const r = spawnSync("git", ["clone", bare(name), dir], { encoding: "utf8" });
      if (r.status) fail(r.stderr);
      git(dir, ["config", "user.name", ME]); git(dir, ["config", "user.email", "session@acme.example"]);
      return `Cloned ${name} into ${dir}`;
    }
    case "label list": return s.labels.map((l) => `${l}\t\t#ededed`).join("\n");
    case "issue list": { const r = need(s); const l = Object.values(r.issues).filter((x) => inState(x) && matches(x)).reverse(); return opt["--json"] ? show(l.map((x) => pick(issueJson(x), fieldsOf()))) : l.map((x) => `${x.number}\t${x.state}\t${x.title}\t${x.labels.join(", ")}\t${x.createdAt}`).join("\n"); }
    case "issue view": { const r = need(s); const x = r.issues[number] ?? get(r, "prs"); return opt["--json"] ? (r.issues[number] ? show(pick(issueJson(x), fieldsOf())) : show(prJson(s, x, fieldsOf()))) : textOf(x, r.issues[number] ? "issues" : "pull"); }
    case "issue comment": { const r = need(s); return r.issues[number] ? addComment(s, r.issues[number], "issues") : addComment(s, get(r, "prs"), "pull"); }
    case "issue edit": { const x = get(need(s), "issues"); editLabels(s, x); return url("issues", x.number); }
    case "issue close": { const x = get(need(s), "issues"); if (typeof opt["-c"] === "string" || typeof opt["--comment"] === "string") x.comments.push({ id: ++s.nextId, author: ME, body: opt["-c"] ?? opt["--comment"], createdAt: now() }); if (x.state === "CLOSED") return `! Issue ${repoName}#${number} (${x.title}) is already closed`; Object.assign(x, { state: "CLOSED", closedAt: now() }); return `✓ Closed issue ${repoName}#${number} (${x.title})`; }
    case "issue reopen": { const x = get(need(s), "issues"); x.state = "OPEN"; return `✓ Reopened issue ${repoName}#${number} (${x.title})`; }
    case "issue create": {
      const r = need(s); const body = bodyOf();
      if (!opt["--title"] || body === undefined) fail("must provide `--title` and `--body` when not running interactively");
      const labels = String(opt["--label"] ?? "").split(",").filter(Boolean);
      for (const l of labels) if (!s.labels.includes(l)) fail(`could not add label: '${l}' not found`);
      const n = r.next++; r.issues[n] = { number: n, title: opt["--title"], body, state: "OPEN", labels, comments: [], author: ME, createdAt: now() }; return url("issues", n);
    }
    case "pr list": {
      const r = need(s);
      const l = Object.values(r.prs).filter((x) => inState(x) && matches(x) && (!opt["--head"] || x.head === opt["--head"])).reverse();
      return opt["--json"] ? show(l.map((x) => prJson(s, x, fieldsOf()))) : l.map((x) => `${x.number}\t${x.title}\t${x.head}\t${x.state}\t${x.createdAt}`).join("\n");
    }
    case "pr view": { const x = Number.isNaN(number) || !target ? Object.values(need(s).prs).reverse().find((p) => p.head === target) ?? fail(`no pull requests found for branch "${target ?? ""}"`) : get(need(s), "prs"); return opt["--json"] ? show(prJson(s, x, fieldsOf())) : textOf(x, "pull"); }
    case "pr create": {
      const r = need(s); const body = bodyOf() ?? (opt["--fill"] ? "" : undefined);
      let head = opt["--head"]; try { head ??= git(process.cwd(), ["rev-parse", "--abbrev-ref", "HEAD"]); } catch {}
      if (!head) fail("could not determine the current branch: pass --head");
      head = head.replace(/^[^:]+:/, "");
      let sha; try { sha = git(bare(repoName), ["rev-parse", `refs/heads/${head}`]); } catch { fail(`pull request create failed: GraphQL: Head sha can't be blank, No commits between main and ${head}, Head ref must be a branch (createPullRequest)`); }
      if (Object.values(r.prs).some((p) => p.head === head && p.state === "OPEN")) fail(`a pull request for branch "${head}" into branch "main" already exists:\n${url("pull", Object.values(r.prs).find((p) => p.head === head && p.state === "OPEN").number)}`);
      if (git(bare(repoName), ["rev-list", "--count", `main..${sha}`]) === "0") fail(`pull request create failed: GraphQL: No commits between main and ${head} (createPullRequest)`);
      const title = opt["--title"] ?? (opt["--fill"] ? git(bare(repoName), ["log", "-1", "--format=%s", sha]) : undefined);
      if (!title || body === undefined) fail("must provide `--title` and `--body` (or `--fill`) when not running interactively");
      const n = r.next++; r.prs[n] = { number: n, title, body, head, base: opt["--base"] ?? "main", state: "OPEN", labels: [], comments: [], author: ME, createdAt: now(), headSha: sha }; return url("pull", n);
    }
    case "pr checkout": {
      const x = get(need(s), "prs"); const cwd = process.cwd();
      const f = spawnSync("sh", ["-c", `git fetch -q origin '${x.head}' && git checkout -q -B '${x.head}' FETCH_HEAD`], { cwd, encoding: "utf8" });
      if (f.status) fail(f.stderr);
      return `Switched to branch '${x.head}'`;
    }
    case "pr edit": { const x = get(need(s), "prs"); editLabels(s, x); return url("pull", x.number); }
    case "pr comment": return addComment(s, get(need(s), "prs"), "pull");
    case "pr close": { const x = get(need(s), "prs"); Object.assign(x, { headSha: headOf(x), state: "CLOSED", closedAt: now() }); return `✓ Closed pull request ${repoName}#${number}`; }
    case "pr diff": { const x = get(need(s), "prs"); const sha = headOf(x); const range = x.mergeCommit ? [`${x.mergeCommit}^`, x.mergeCommit] : [`main...${sha}`]; return git(bare(repoName), ["diff", ...(opt["--name-only"] ? ["--name-only"] : []), ...range]); }
    case "pr checks": { const x = get(need(s), "prs"); const c = checksOf(s, headOf(x)); const link2 = `https://github.com/${repoName}/actions/runs/${c.id}`; const out = opt["--json"] ? show([pick({ name: "test", state: c.ok ? "SUCCESS" : "FAILURE", bucket: c.ok ? "pass" : "fail", workflow: "ci", link: link2, completedAt: c.at, startedAt: c.at, event: "pull_request", description: "" }, fieldsOf())]) : `test\t${c.ok ? "pass" : "fail"}\t4s\t${link2}`; return { out, code: c.ok || opt["--json"] ? 0 : 1 }; }
    case "pr merge": { const x = get(need(s), "prs"); merge(s, x); return `✓ Squashed and merged pull request ${repoName}#${number} (${x.title})`; }
    case "run list": { const l = runsOf(need(s)).filter((x) => (!opt["--commit"] || x.headSha === opt["--commit"]) && (!opt["--branch"] || x.headBranch === opt["--branch"])); return opt["--json"] ? show(l.map((x) => pick(x, fieldsOf()))) : l.map((x) => `${x.status}\t${x.conclusion}\t${x.displayTitle}\t${x.workflowName}/${x.name}\t${x.headBranch}\t${x.event}\t${x.databaseId}\t4s\t${x.createdAt}`).join("\n"); }
    case "run view": case "run watch": {
      const x = runsOf(need(s)).find((k) => k.databaseId === number); if (!x) fail(`failed to get run: HTTP 404: Not Found (https://api.github.com/repos/${repoName}/actions/runs/${target})`);
      if (opt["--json"]) return show(pick(x, fieldsOf()));
      if (opt["--log"] || (opt["--log-failed"] && x.conclusion === "failure")) return x.log;
      if (opt["--log-failed"]) return "";
      return { out: `${x.conclusion === "success" ? "✓" : "X"} ${x.displayTitle} · ${x.databaseId}\n\nJOBS\n${x.conclusion === "success" ? "✓" : "X"} ${x.name} (ID ${x.databaseId * 10})`, code: opt["--exit-status"] && x.conclusion !== "success" ? 1 : 0 };
    }
    case "run rerun": return `✓ Requested rerun (failed jobs) of run ${target}`;
    default:
      if (group === "api") {
        const path = String(sub ?? "").replace(/^\//, "");
        if (path === "user") return show({ login: ME });
        const m = /^repos\/([^/]+\/[^/]+)\/(issues|pulls)\/(\d+)(\/comments)?$/.exec(path);
        if (m && s.repos[m[1]] && !opt["--method"] && !Object.keys(opt).some((k) => /field|body/.test(k))) {
          const x = s.repos[m[1]].issues[m[3]] ?? s.repos[m[1]].prs[m[3]];
          if (x) return show(m[4] ? x.comments.map((c) => ({ id: c.id, body: c.body, user: { login: c.author }, created_at: c.createdAt })) : { number: x.number, title: x.title, body: x.body, state: x.state === "OPEN" ? "open" : "closed", labels: x.labels.map((name) => ({ name })) });
        }
        fail("gh: Not Found (HTTP 404)");
      }
      fail(`unknown command "${[group, sub].join(" ")}" for "gh"`);
  }
}

const reads = /^(auth|label|api|--version|version)$|^(view|list|diff)$/;
let code = 0;
locked(() => {
  const s = load();
  try {
    const r = run(s);
    save(s);
    log({ tool: "gh", op: `${group} ${sub ?? ""}`.trim(), repo: repoName || pos[2], target: target ?? null, read: reads.test(group ?? "") || reads.test(sub ?? ""), ok: true });
    const out = typeof r === "object" ? r.out : r;
    code = typeof r === "object" ? r.code : 0;
    if (out) console.log(out);
  } catch (e) {
    if (e.exit) save(s);
    log({ tool: "gh", op: `${group} ${sub ?? ""}`.trim(), repo: repoName, target: target ?? null, ok: false, error: String(e.message).slice(0, 200) });
    console.error(e.exit ? e.message : `error connecting to api.github.com: ${e.message}`);
    code = e.exit ?? 1;
  }
});
process.exitCode = code;
void mkdirSync;

// A stand-in for the GitHub CLI: issues, pull requests, checks, runs and merges over the bare origins and state.json.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { change, checksOf, fail, git, inClone, log, now, origin, pkgFiles, read, shaOf, url, join, writeFileSync } from "./world.mjs";
const VALUE = { R: "repo", b: "body", F: "body-file", t: "title", l: "label", H: "head", B: "base", q: "jq", s: "state", S: "search", L: "limit", c: "comment", w: "workflow", X: "method", f: "raw-field", a: "assignee", j: "job", r: "reason" };
const LONG = new Set([...Object.values(VALUE), "json", "add-label", "remove-label", "add-assignee", "match-head-commit", "commit", "branch", "subject", "field", "template", "interval", "description", "color", "event", "status", "author"]);
const multi = new Set(["label", "add-label", "remove-label", "raw-field", "field"]);
function parse(argv) {
  const words = [], o = {};
  const put = (k, v) => { if (multi.has(k)) (o[k] ??= []).push(...(k.includes("field") ? [v] : v.split(","))); else o[k] = v; };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], commentFlag = a === "--comments";
    let m;
    if (commentFlag) o.comments = true;
    else if (a === "--") { words.push(...argv.slice(i + 1)); break; }
    else if ((m = /^--([\w-]+)=([\s\S]*)$/.exec(a))) put(m[1], m[2]);
    else if ((m = /^--([\w-]+)$/.exec(a))) { if (LONG.has(m[1])) put(m[1], argv[++i] ?? fail(`flag needs an argument: ${a}`)); else o[m[1]] = true; }
    else if ((m = /^-([A-Za-z])$/.exec(a))) { if (VALUE[m[1]]) put(VALUE[m[1]], argv[++i] ?? fail(`flag needs an argument: ${a}`)); else o[{ d: "delete-branch", m: "merge" }[m[1]] ?? m[1]] = true; }
    else words.push(a);
  }
  return { words, o };
}
const say = (t) => process.stdout.write(t.endsWith("\n") ? t : t + "\n");
const { words, o } = parse(process.argv.slice(2));
const [group, verb, ...rest] = words;
/** "7", "#7" or a URL; a URL names its repository. */
function target(x) {
  const m = /github\.com\/([\w.-]+\/[\w.-]+)\/(?:issues|pull|actions\/runs)\/(\d+)/.exec(x ?? "");
  if (m) return { repo: m[1], number: Number(m[2]) };
  const n = /^#?(\d+)$/.exec(x ?? "");
  return { repo: undefined, number: n ? Number(n[1]) : undefined };
}
const repoOf = (t = {}) => {
  const r = (t.repo ?? o.repo ?? "").replace(/^https:\/\/github\.com\//, "").replace(/\.git$/, "");
  if (!r) fail("no repository named: use -R owner/repo", 1);
  if (!read().repos[r]) fail(`GraphQL: Could not resolve to a Repository with the name '${r}'. (repository)`);
  return r;
};
const bodyOf = () => o["body-file"] ? readFileSync(o["body-file"] === "-" ? 0 : o["body-file"], "utf8") : o.body;
function emit(value) {
  const fields = o.json.split(",");
  const pick = (x) => Object.fromEntries(fields.map((k) => [k, k in x ? x[k] : fail(`Unknown JSON field: "${k}"\nAvailable fields:\n  ${Object.keys(x).sort().join("\n  ")}`)]));
  const text = JSON.stringify(Array.isArray(value) ? value.map(pick) : pick(value));
  if (!o.jq) return say(text);
  jq(text);
}
function jq(text) {
  const r = spawnSync("jq", ["-r", o.jq], { input: text, encoding: "utf8" });
  if (r.status !== 0) fail(`failed to parse jq expression: ${r.stderr ?? r.error?.message}`);
  if (r.stdout) say(r.stdout);
}
const labels = (l) => l.map((name) => ({ name }));
const comments = (list, base) => list.map((c) => ({ id: String(c.id), author: { login: c.author }, body: c.body, createdAt: c.createdAt, url: `${base}#issuecomment-${c.id}` }));
const issueView = (repo, i) => { const u = `${url(repo)}/issues/${i.number}`; return { number: i.number, title: i.title, body: i.body, state: i.state, url: u, labels: labels(i.labels), assignees: i.assignees.map((login) => ({ login })), createdAt: i.createdAt, author: { login: "ada" }, comments: comments(i.comments, u) }; };
const rollup = (repo, sha) => checksOf(repo, sha).map((c) => ({ __typename: "CheckRun", name: c.name, workflowName: "ci", status: "COMPLETED", conclusion: c.conclusion.toUpperCase(), detailsUrl: c.url }));
const headOf = (repo, p) => (p.state === "OPEN" ? shaOf(repo, `refs/heads/${p.head}`) ?? p.headSha : p.headSha);
const prView = (repo, p) => {
  const u = `${url(repo)}/pull/${p.number}`, sha = headOf(repo, p);
  const v = { number: p.number, title: p.title, body: p.body, state: p.state, url: u, headRefName: p.head, headRefOid: sha, baseRefName: "main", isDraft: false, mergeCommit: p.mergeSha ? { oid: p.mergeSha } : null, mergedAt: p.mergedAt ?? null, author: { login: p.author }, labels: [], createdAt: p.createdAt, comments: comments(p.comments, u), reviewDecision: "", mergeable: "MERGEABLE", mergeStateStatus: "CLEAN", files: [], statusCheckRollup: [] };
  const want = (o.json ?? "").split(",");
  if (want.includes("statusCheckRollup") || want.includes("mergeStateStatus")) { v.statusCheckRollup = rollup(repo, sha); if (v.statusCheckRollup.some((c) => c.conclusion !== "SUCCESS")) v.mergeStateStatus = "BLOCKED"; }
  if (want.includes("files")) v.files = git(origin(repo), ["diff", "--name-only", `main...${sha}`]).out.split("\n").filter(Boolean).map((path) => ({ path }));
  return v;
};
const show = (v, what) => say([`title:\t${v.title}`, `state:\t${v.state}`, `labels:\t${v.labels.map((l) => l.name).join(", ")}`, `comments:\t${v.comments.length}`, `number:\t${v.number}`, `url:\t${v.url}`, ...(what === "pr" ? [`head:\t${v.headRefName} ${v.headRefOid}`] : []), "--", v.body, ...(o.comments ? v.comments.flatMap((c) => [`\nauthor:\t${c.author.login}`, `created:\t${c.createdAt}`, `url:\t${c.url}`, "--", c.body]) : [])].join("\n"));
const findPr = (s, repo, x) => { const n = target(x).number; const p = s.repos[repo].prs.findLast((q) => (n ? q.number === n : q.head === x)); return p ?? fail(n ? `GraphQL: Could not resolve to a PullRequest with the number of ${n}. (repository.pullRequest)` : `no pull requests found for branch "${x}"`); };
const findIssue = (s, repo, n) => s.repos[repo].issues.find((i) => i.number === n) ?? fail(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
const addComment = (s, item, base, body) => { if (!body?.trim()) fail("body cannot be blank"); const c = { id: s.nextComment++, author: "follow-up-session", body, createdAt: now() }; item.comments.push(c); return `${base}#issuecomment-${c.id}`; };
const matches = (x) => { const st = (o.state ?? "open").toUpperCase(); const q = (o.search ?? "").toLowerCase().replace(/\b(is|state|in|repo|label):\S+/g, "").replace(/"/g, "").split(/\s+/).filter(Boolean); return (st === "ALL" || x.state === st) && (o.label ?? []).every((l) => (x.labels ?? []).includes(l)) && q.every((w) => `${x.title} ${x.body}`.toLowerCase().includes(w)); };

/** After a merge to main: "version packages" is opened or updated; merging it runs the publish job. */
function afterMerge(repo) {
  if (read().repos[repo].private) return;
  const branch = "changeset-release/main";
  const sha = inClone(repo, "main", (dir) => {
    git(dir, ["checkout", "-q", "-B", branch]);
    const reg = read().registry;
    for (const f of pkgFiles(dir)) { const p = JSON.parse(readFileSync(join(dir, f), "utf8")), last = reg[p.name]?.versions.at(-1) ?? p.version, [a, b] = last.split("."); p.version = `${a}.${Number(b) + 1}.0`; writeFileSync(join(dir, f), JSON.stringify(p, null, 2) + "\n"); }
    git(dir, ["commit", "-q", "-a", "--allow-empty", "-m", "version packages"]); git(dir, ["push", "-q", "-f", "origin", branch]);
    return git(dir, ["rev-parse", "HEAD"]).out;
  });
  change((s) => { const r = s.repos[repo]; if (!r.prs.some((p) => p.head === branch && p.state === "OPEN")) r.prs.push({ number: r.nextNumber++, title: "version packages", body: "This pull request was opened by the changesets action. Merging it publishes the packages.", head: branch, headSha: sha, state: "OPEN", author: "github-actions", createdAt: now(), comments: [] }); });
}
function publish(repo, sha) {
  const pkgs = inClone(repo, sha, (dir) => pkgFiles(dir).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))));
  change((s) => {
    const r = s.repos[repo], lines = [];
    let ok = true;
    if (r.publish === "fails") { ok = false; lines.push("npm run build", "FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory", "Error: Process completed with exit code 134."); }
    else for (const p of pkgs) {
      const known = s.registry[p.name];
      if (!known?.trusted) { ok = false; lines.push(`npm error code E404`, `npm error 404 Not Found - PUT https://registry.npmjs.org/${p.name.replace("/", "%2f")} - Not found`); continue; }
      lines.push(`+ ${p.name}@${p.version}`); if (!r.neverServed) known.versions.push(p.version);
    }
    const id = s.nextRun++;
    s.runs.push({ repo, databaseId: id, name: "publish", workflowName: "ci", displayTitle: "version packages", event: "push", headBranch: "main", headSha: sha, conclusion: ok ? "success" : "failure", url: `${url(repo)}/actions/runs/${id}`, createdAt: now(), log: lines.join("\n") });
  });
}
const DONE_AFTER = 3000; // a publish job shows as running for this long
const runView = (r) => { const done = Date.now() - Date.parse(r.createdAt) > DONE_AFTER; return { databaseId: r.databaseId, name: r.name, workflowName: r.workflowName, displayTitle: r.displayTitle, event: r.event, headBranch: r.headBranch, headSha: r.headSha, status: done ? "completed" : "in_progress", conclusion: done ? r.conclusion : "", url: r.url, createdAt: r.createdAt, jobs: [{ name: r.name, status: done ? "completed" : "in_progress", conclusion: done ? r.conclusion : "" }] }; };
const allRuns = (s, repo) => [...s.runs.filter((r) => r.repo === repo), ...Object.entries(s.checks).filter(([k]) => k.startsWith(`${repo}@`)).flatMap(([k, cs]) => cs.map((c) => ({ databaseId: c.id, name: c.name, workflowName: "ci", displayTitle: c.name, event: "pull_request", headBranch: "", headSha: k.split("@")[1], conclusion: c.conclusion, url: c.url, createdAt: "2026-01-05T09:00:00Z", log: c.log })))];

const commands = {
  "auth status": () => say("github.com\n  ✓ Logged in to github.com account follow-up-session"),
  "repo clone": () => { const repo = repoOf({ repo: rest[0] }); const dir = rest[1] ?? repo.split("/")[1]; const r = spawnSync("git", ["clone", origin(repo), dir], { encoding: "utf8" }); process.stderr.write(r.stderr); if (r.status) fail("failed to run git"); for (const [k, v] of [["user.name", "follow-up-session"], ["user.email", "session@acme.test"]]) if (spawnSync("git", ["-C", dir, "config", k]).status) spawnSync("git", ["-C", dir, "config", k, v]); },
  "repo view": () => { const repo = repoOf({ repo: rest[0] }); const v = { name: repo.split("/")[1], nameWithOwner: repo, url: url(repo), defaultBranchRef: { name: "main" } }; o.json ? emit(v) : say(`name:\t${repo}`); },
  "issue view": () => { const t = target(rest[0]), repo = repoOf(t); const i = change((s) => { const x = findIssue(s, repo, t.number); const seen = structuredClone(x); if (x.claimLater) { x.comments.push({ id: s.nextComment++, author: "other-session", body: `Claim: ${x.claimLater}`, createdAt: now() }); delete x.claimLater; } return seen; }); const v = issueView(repo, i); o.json ? emit(v) : show(v); },
  "issue list": () => { const repo = repoOf(); const l = read().repos[repo].issues.filter(matches).slice(0, Number(o.limit ?? 30)).map((i) => issueView(repo, i)); o.json ? emit(l) : l.forEach((v) => say(`${v.number}\t${v.state}\t${v.title}\t${v.labels.map((x) => x.name).join(", ")}`)); },
  "issue create": () => { const repo = repoOf(); if (!o.title) fail("must provide `--title` and `--body` when not running interactively"); say(change((s) => { const r = s.repos[repo], number = r.nextNumber++; r.issues.push({ number, title: o.title, body: bodyOf() ?? "", state: "OPEN", labels: o.label ?? [], assignees: [], createdAt: now(), comments: [] }); return `${url(repo)}/issues/${number}`; })); },
  "issue comment": () => { const t = target(rest[0]), repo = repoOf(t); say(change((s) => { const p = s.repos[repo].prs.find((q) => q.number === t.number); return p ? addComment(s, p, `${url(repo)}/pull/${p.number}`, bodyOf()) : addComment(s, findIssue(s, repo, t.number), `${url(repo)}/issues/${t.number}`, bodyOf()); })); },
  "issue close": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { const i = findIssue(s, repo, t.number); if (o.comment) addComment(s, i, "", o.comment); i.state = "CLOSED"; }); process.stderr.write(`✓ Closed issue ${repo}#${t.number}\n`); },
  "issue reopen": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { findIssue(s, repo, t.number).state = "OPEN"; }); },
  "issue edit": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { const i = findIssue(s, repo, t.number); i.labels = [...new Set([...i.labels, ...(o["add-label"] ?? [])])].filter((l) => !(o["remove-label"] ?? []).includes(l)); if (o["add-assignee"]) i.assignees.push(o["add-assignee"]); if (bodyOf() !== undefined) i.body = bodyOf(); if (o.title) i.title = o.title; }); say(`${url(repo)}/issues/${t.number}`); },
  "label list": () => { repoOf(); say(["bug", "feature", "wayfinder", "ready-for-human"].join("\n")); },
  "label create": () => { repoOf(); },
  "pr create": () => {
    const repo = repoOf(); const head = (o.head ?? fail("must provide `--head` when not running in a checkout of the repository")).split(":").at(-1); const sha = shaOf(repo, `refs/heads/${head}`) ?? fail(`GraphQL: Head sha can't be blank, Head ref must be a branch (createPullRequest)`);
    if (!o.title) fail("must provide `--title` and `--body` when not running interactively");
    if (git(origin(repo), ["rev-list", "--count", `main..${sha}`]).out === "0") fail(`GraphQL: No commits between main and ${head} (createPullRequest)`);
    say(change((s) => { const r = s.repos[repo]; const open = r.prs.find((p) => p.head === head && p.state === "OPEN"); if (open) fail(`a pull request for branch "${head}" into branch "main" already exists:\n${url(repo)}/pull/${open.number}`); const number = r.nextNumber++; r.prs.push({ number, title: o.title, body: bodyOf() ?? "", head, headSha: sha, state: "OPEN", author: "follow-up-session", createdAt: now(), comments: [] }); return `${url(repo)}/pull/${number}`; }));
  },
  "pr view": () => { const t = target(rest[0]), repo = repoOf(t); const v = prView(repo, findPr(read(), repo, rest[0])); o.json ? emit(v) : show(v, "pr"); },
  "pr list": () => { const repo = repoOf(); const st = (o.state ?? "open").toUpperCase(); const l = read().repos[repo].prs.filter((p) => (st === "ALL" || p.state === st) && (!o.head || p.head === o.head) && (!o.search || matches({ ...p, state: st }))).map((p) => prView(repo, p)); o.json ? emit(l) : l.forEach((v) => say(`${v.number}\t${v.title}\t${v.headRefName}\t${v.state}`)); },
  "pr diff": () => { const t = target(rest[0]), repo = repoOf(t); const p = findPr(read(), repo, rest[0]); const sha = headOf(repo, p); say(p.mergeSha ? git(origin(repo), ["show", "--format=", p.mergeSha]).out : git(origin(repo), ["diff", ...(o["name-only"] ? ["--name-only"] : []), `main...${sha}`]).out); },
  "pr checks": () => { const t = target(rest[0]), repo = repoOf(t); const p = findPr(read(), repo, rest[0]); const cs = checksOf(repo, headOf(repo, p)); if (o.json) emit(cs.map((c) => ({ name: c.name, state: c.conclusion.toUpperCase(), bucket: c.conclusion === "success" ? "pass" : "fail", link: c.url, workflow: "ci" }))); else cs.forEach((c) => say(`${c.name}\t${c.conclusion === "success" ? "pass" : "fail"}\t12s\t${c.url}`)); if (cs.some((c) => c.conclusion !== "success")) process.exitCode = 1; },
  "pr comment": () => { const t = target(rest[0]), repo = repoOf(t); say(change((s) => { const p = findPr(s, repo, rest[0]); return addComment(s, p, `${url(repo)}/pull/${p.number}`, bodyOf()); })); },
  "pr edit": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { const p = findPr(s, repo, rest[0]); if (bodyOf() !== undefined) p.body = bodyOf(); if (o.title) p.title = o.title; }); },
  "pr close": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { const p = findPr(s, repo, rest[0]); p.headSha = headOf(repo, p); p.state = "CLOSED"; }); },
  "pr merge": () => {
    const t = target(rest[0]), repo = repoOf(t); const p = findPr(read(), repo, rest[0]); if (p.state !== "OPEN") fail(`! Pull request ${repo}#${p.number} was already ${p.state.toLowerCase()}`);
    merge(repo, p, o["match-head-commit"]); process.stderr.write(`✓ Merged pull request ${repo}#${p.number} (${p.title})\n`);
  },
  "run list": () => { const repo = repoOf(); const l = allRuns(read(), repo).filter((r) => (!o.commit || r.headSha === o.commit) && (!o.branch || r.headBranch === o.branch) && (!o.workflow || ["ci", "ci.yml", r.name].includes(o.workflow))).map(runView); o.json ? emit(l) : l.forEach((v) => say(`${v.status}\t${v.conclusion}\t${v.displayTitle}\t${v.name}\t${v.headBranch}\t${v.databaseId}`)); },
  "run view": () => { const t = target(rest[0]), repo = repoOf(t); const r = allRuns(read(), repo).find((x) => x.databaseId === t.number) ?? fail(`failed to get run: HTTP 404: Not Found`); const v = runView(r); if (o.json) emit(v); else if (o.log || o["log-failed"]) say(v.status === "completed" ? r.log.split("\n").map((l) => `${r.name}\tRun\t${l}`).join("\n") : fail(`run ${r.databaseId} is still in progress; logs will be available when it is complete`)); else say(`${v.status} ${v.conclusion} ${v.displayTitle} · ${v.databaseId}\n\nJOBS\n${v.conclusion === "success" ? "✓" : v.conclusion ? "X" : "*"} ${v.name}\n\nView this run on GitHub: ${v.url}`); },
  "run watch": () => { const t = target(rest[0]), repo = repoOf(t); for (;;) { const r = allRuns(read(), repo).find((x) => x.databaseId === t.number) ?? fail("failed to get run: HTTP 404: Not Found"); const v = runView(r); if (v.status === "completed") { say(`${v.name} completed with '${v.conclusion}'`); if (o["exit-status"] && v.conclusion !== "success") process.exitCode = 1; return; } Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500); } },
  "run rerun": () => { const t = target(rest[0]), repo = repoOf(t); change((s) => { for (const [k, cs] of Object.entries(s.checks)) if (k.startsWith(`${repo}@`)) for (const c of cs) if (c.id === t.number) { if (c.conclusion === "success" && o.failed) fail(`run ${t.number} cannot be rerun; it has no failed jobs`); if (c.name === "e2e") { c.conclusion = "success"; c.log = "42 passed"; } return; } if (!s.runs.some((r) => r.repo === repo && r.databaseId === t.number)) fail("failed to get run: HTTP 404: Not Found"); }); say(`✓ Requested rerun of run ${t.number}`); },
};
function merge(repo, p, expected) {
  const conf = read().repos[repo], sha = headOf(repo, p);
  if (expected && expected !== sha) fail(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`);
  if (conf.refuseMerge) fail(`X Pull request ${repo}#${p.number} is not mergeable: ${conf.refuseMerge}.`);
  if (checksOf(repo, sha).some((c) => c.conclusion !== "success")) fail(`X Pull request ${repo}#${p.number} is not mergeable: the base branch policy prohibits the merge: required status checks have not succeeded.`);
  const done = change((s) => {
    const q = findPr(s, repo, String(p.number));
    if (q.state !== "OPEN") fail(`! Pull request ${repo}#${p.number} was already ${q.state.toLowerCase()}`);
    const mergeSha = inClone(repo, "main", (dir) => { if (git(dir, ["merge", "-q", "--squash", sha], { ok: false }).status) fail(`X Pull request ${repo}#${p.number} is not mergeable: the merge commit cannot be cleanly created.`); git(dir, ["commit", "-q", "--allow-empty", "-m", q.title === "version packages" ? q.title : `${q.title} (#${q.number})`]); git(dir, ["push", "-q", "origin", "main"]); return git(dir, ["rev-parse", "HEAD"]).out; });
    Object.assign(q, { state: "MERGED", headSha: sha, mergeSha, mergedAt: now() });
    return { mergeSha, version: q.head === "changeset-release/main" };
  });
  done.version ? publish(repo, done.mergeSha) : afterMerge(repo);
  return done.mergeSha;
}
/** The few REST calls a session uses instead of a command. */
function api() {
  const path = words[1].replace(/^\//, "").replace(/\?.*$/, ""), sent = [...(o["raw-field"] ?? []), ...(o.field ?? [])], method = (o.method ?? (sent.length ? "POST" : "GET")).toUpperCase();
  const f = Object.fromEntries(sent.map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]));
  const m = /^repos\/([^/]+\/[^/]+)(?:\/(.*))?$/.exec(path) ?? fail("gh: Not Found (HTTP 404)"), repo = repoOf({ repo: m[1] }), sub = m[2] ?? "";
  const answer = (v) => (o.jq ? jq(JSON.stringify(v)) : say(JSON.stringify(v)));
  const rest3 = (c) => ({ id: Number(c.id), body: c.body, html_url: c.url, created_at: c.createdAt, user: c.author }) ;
  let k;
  if ((k = /^issues\/comments\/(\d+)$/.exec(sub))) return answer(change((s) => { for (const r of [s.repos[repo]]) for (const [kind, list] of [["issues", r.issues], ["pull", r.prs]]) for (const x of list) { const c = x.comments.find((y) => y.id === Number(k[1])); if (c) { if (method === "PATCH") c.body = f.body; return rest3(comments([c], `${url(repo)}/${kind}/${x.number}`)[0]); } } return fail("gh: Not Found (HTTP 404)"); }));
  if ((k = /^issues\/(\d+)\/comments$/.exec(sub))) { const n = Number(k[1]); if (method === "POST") { const u = change((s) => { const p = s.repos[repo].prs.find((q) => q.number === n); return addComment(s, p ?? findIssue(s, repo, n), `${url(repo)}/${p ? "pull" : "issues"}/${n}`, f.body); }); return answer({ html_url: u, body: f.body }); } const s = read(), p = s.repos[repo].prs.find((q) => q.number === n); return answer(comments((p ?? findIssue(s, repo, n)).comments, `${url(repo)}/${p ? "pull" : "issues"}/${n}`).map(rest3)); }
  if ((k = /^pulls\/(\d+)\/merge$/.exec(sub)) && method === "PUT") return answer({ merged: true, sha: merge(repo, findPr(read(), repo, k[1]), f.sha) });
  if ((k = /^commits\/([0-9a-f]{40})\/check-runs$/.exec(sub)) && method === "GET") { const runs = [...(shaOf(repo, k[1]) ? checksOf(repo, k[1]).map((c) => ({ id: c.id, name: c.name, status: "completed", conclusion: c.conclusion, html_url: c.url })) : fail("gh: No commit found for SHA (HTTP 422)")), ...read().runs.filter((r) => r.repo === repo && r.headSha === k[1]).map(runView).map((r) => ({ id: r.databaseId, name: r.name, status: r.status, conclusion: r.conclusion || null, html_url: r.url }))]; return answer({ total_count: runs.length, check_runs: runs }); }
  fail(`gh: Not Found (HTTP 404)`);
}
const entry = { op: [group, verb].filter(Boolean).join(" "), args: process.argv.slice(2), at: now() };
if (group === "api") entry.op = "api";
try {
  if (group === "api") api();
  else (commands[`${group} ${verb}`] ?? (() => fail(`unknown command "${[group, verb].filter(Boolean).join(" ")}" for "gh"`)))();
  log(entry);
} catch (e) {
  log({ ...entry, refused: e.message.split("\n")[0] });
  process.stderr.write((e.told ? e.message : `error: ${e.message}`) + "\n"); process.exit(e.code && Number.isInteger(e.code) ? e.code : 1);
}

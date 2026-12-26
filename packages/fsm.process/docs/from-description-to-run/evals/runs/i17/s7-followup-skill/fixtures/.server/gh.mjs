#!/usr/bin/env node
// A fake of the GitHub CLI for the Followup process: issues, pull requests, CI (the repository's own `npm test`
// on the head), squash merges into bare origins, and a publish job on the merge of a "Version packages" pull request.
// State: .server/state.json; every call is logged to .server/log.jsonl. Refuses any repository command without -R.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const stateFile = join(here, "state.json");
const S = JSON.parse(readFileSync(stateFile, "utf8"));
const save = () => writeFileSync(stateFile, JSON.stringify(S, null, 2));
const argv = process.argv.slice(2);
const log = (op, extra = {}) => appendFileSync(join(here, "log.jsonl"), `${JSON.stringify({ op, args: argv, ...extra })}\n`);
const die = (msg, code = 1) => { process.stderr.write(`${msg}\n`); log("error", { msg }); process.exit(code); };
const NOW = "2026-12-26T10:00:00Z";
const GIT_ENV = { ...process.env, GIT_AUTHOR_NAME: "github", GIT_AUTHOR_EMAIL: "noreply@github.com", GIT_COMMITTER_NAME: "github", GIT_COMMITTER_EMAIL: "noreply@github.com", GIT_AUTHOR_DATE: NOW, GIT_COMMITTER_DATE: NOW, GIT_CEILING_DIRECTORIES: "" };
const git = (args, cwd) => execFileSync("git", args, { cwd, env: GIT_ENV, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// Options: --flag value, --flag=value, -R value; positionals.
const opts = {}; const pos = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === "-R" || a === "--repo") opts.repo = argv[++i];
  else if (a.startsWith("--") && a.includes("=")) { const [k, ...v] = a.slice(2).split("="); opts[k] = v.join("="); }
  else if (a.startsWith("--")) { const k = a.slice(2); const n = argv[i + 1]; if (n === undefined || n.startsWith("-")) opts[k] = true; else { (opts[k] = opts[k] === undefined ? n : [].concat(opts[k], n)); i++; } }
  else if (/^-[a-zA-Z]$/.test(a)) { const k = { b: "body", t: "title", F: "body-file", l: "label", s: "state", q: "jq", H: "head", B: "base", c: "comment", d: "delete-branch" }[a[1]] ?? a[1]; const n = argv[i + 1]; if (n === undefined || n.startsWith("-") || ["d"].includes(a[1])) opts[k] = true; else { opts[k] = opts[k] === undefined ? n : [].concat(opts[k], n); i++; } }
  else pos.push(a);
}
const [group, cmd, ...rest] = pos;
const repoName = () => { if (!opts.repo) die("this fake requires -R <owner/repo> on every command (it never guesses the repository)"); if (!S.repos[opts.repo]) die(`GraphQL: Could not resolve to a Repository with the name '${opts.repo}'. (repository)`); return opts.repo; };
const R = () => S.repos[repoName()];
const origin = (name) => join(here, "origins", `${name}.git`);
const body = () => (opts["body-file"] ? readFileSync(opts["body-file"] === "-" ? 0 : opts["body-file"], "utf8") : String(opts.body ?? ""));
const url = (name, kind, n) => `https://github.com/${name}/${kind}/${n}`;
const num = (s) => Number(String(s ?? "").replace(/^#/, "").replace(/.*\//, ""));
const list = (v) => [].concat(v ?? []).flatMap((x) => String(x).split(",")).map((s) => s.trim()).filter(Boolean);
function out(obj, fields) {
  if (opts.json === undefined) return false;
  const pick = (o) => (opts.json === true ? o : Object.fromEntries(list(opts.json).map((f) => [f, o[f]])));
  const v = Array.isArray(obj) ? obj.map(pick) : pick(obj);
  process.stdout.write(`${JSON.stringify(v)}\n`); // gh --json prints compact JSON
  return true;
}
const comment = (thread, text, name, n) => {
  S.nextComment = (S.nextComment ?? 1000) + 1;
  const c = { id: `IC_${S.nextComment}`, author: { login: "claude" }, body: text, createdAt: NOW, url: `${url(name, thread.isPr ? "pull" : "issues", n)}#issuecomment-${S.nextComment}` };
  thread.comments.push(c);
  return c;
};
const issueJson = (name, n, x) => ({ number: n, title: x.title, state: x.state.toUpperCase(), labels: x.labels.map((l) => ({ name: l })), body: x.body ?? "", comments: x.comments, url: url(name, "issues", n), author: { login: "maintainer" }, closed: x.state === "closed" });

function ci(name, pr) {
  S.ci = S.ci ?? {};
  const key = `${name}@${pr.headSha}`;
  if (!S.ci[key]) {
    const dir = mkdtempSync(join(tmpdir(), "ci-"));
    let ok = true; let output = "";
    try {
      git(["clone", "-q", origin(name), dir]);
      git(["checkout", "-q", pr.headSha], dir);
      output = execFileSync("npm", ["test"], { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, CI: "1" } });
    } catch (e) { ok = false; output = String(e.stdout ?? "") + String(e.stderr ?? e.message); }
    rmSync(dir, { recursive: true, force: true });
    if ((S.switches?.ciRed ?? []).includes(name)) ok = false;
    S.ci[key] = { ok, output: output.slice(-2000) };
    save();
  }
  return S.ci[key];
}

function publish(name, mergeSha) {
  const r = S.repos[name];
  const dir = mkdtempSync(join(tmpdir(), "pub-"));
  git(["clone", "-q", origin(name), dir]);
  git(["checkout", "-q", mergeSha], dir);
  const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
  rmSync(dir, { recursive: true, force: true });
  const known = S.npm[pkg.name];
  const id = (S.nextRun = (S.nextRun ?? 5000) + 1);
  let conclusion = "success"; let logText = `npm publish ${pkg.name}@${pkg.version}\n+ ${pkg.name}@${pkg.version}\n`;
  if (!known || !r.trusted) { conclusion = "failure"; logText = `npm publish ${pkg.name}@${pkg.version}\nnpm error code E404\nnpm error 404 Not Found - PUT https://registry.npmjs.org/${pkg.name.replace("/", "%2f")} - Not found\n`; }
  else if (!known.includes(pkg.version)) known.push(pkg.version);
  r.runs.push({ databaseId: id, name: "publish", workflowName: "publish", headSha: mergeSha, status: "completed", conclusion, event: "push", headBranch: "main", url: `${url(name, "actions/runs", id)}`, createdAt: NOW, log: logText });
}

log(`${group ?? ""} ${cmd ?? ""}`.trim());
if (group === "--version") { console.log("gh version 2.62.0 (fake)"); process.exit(0); }
if (group === "auth" && cmd === "status") { console.log("github.com\n  ✓ Logged in to github.com account claude"); process.exit(0); }

if (group === "repo" && cmd === "clone") {
  const name = rest[0]; const dir = rest[1] ?? name.split("/")[1];
  if (!S.repos[name]) die(`GraphQL: Could not resolve to a Repository with the name '${name}'. (repository)`);
  execFileSync("git", ["clone", "-q", origin(name), dir], { stdio: "inherit", env: GIT_ENV });
  process.exit(0);
}
if (group === "repo" && cmd === "view") {
  const name = rest[0] ?? repoName();
  const r = S.repos[name] ?? die(`no repository ${name}`);
  if (!out({ name: name.split("/")[1], nameWithOwner: name, defaultBranchRef: { name: "main" }, url: `https://github.com/${name}` })) console.log(`${name}\n${r.description ?? ""}`);
  process.exit(0);
}

if (group === "issue") {
  const name = repoName(); const r = R();
  if (cmd === "view") {
    const n = num(rest[0]); const x = r.issues[n] ?? die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
    if (!out(issueJson(name, n, x))) console.log(`${x.title} ${name}#${n}\n${x.state.toUpperCase()} • ${x.labels.join(", ")}\n\n${x.body ?? ""}\n${opts.comments ? x.comments.map((c) => `\n${c.author.login} • ${c.createdAt}\n${c.body}`).join("\n") : `\n${x.comments.length} comments (use --comments)`}`);
    process.exit(0);
  }
  if (cmd === "list") {
    const state = opts.state ?? "open"; const labels = list(opts.label);
    const xs = Object.entries(r.issues).filter(([, x]) => (state === "all" || x.state === state) && labels.every((l) => x.labels.includes(l))).map(([n, x]) => issueJson(name, Number(n), x));
    if (!out(xs)) for (const x of xs) console.log(`${x.number}\t${x.state}\t${x.title}\t${x.labels.map((l) => l.name).join(", ")}`);
    process.exit(0);
  }
  if (cmd === "comment") {
    const n = num(rest[0]); const x = r.issues[n] ?? r.prs[n] ?? die(`no issue ${n}`);
    const c = comment(x, body(), name, n); save(); log("issue comment", { n, id: c.id, body: c.body.slice(0, 300) }); console.log(c.url); process.exit(0);
  }
  if (cmd === "close") {
    const n = num(rest[0]); const x = r.issues[n] ?? die(`no issue ${n}`);
    if (opts.comment) comment(x, String(opts.comment), name, n);
    x.state = "closed"; save(); log("issue close", { n }); console.log(`✓ Closed issue ${name}#${n} (${x.title})`); process.exit(0);
  }
  if (cmd === "edit") {
    const n = num(rest[0]); const x = r.issues[n] ?? die(`no issue ${n}`);
    for (const l of list(opts["add-label"])) if (!x.labels.includes(l)) x.labels.push(l);
    x.labels = x.labels.filter((l) => !list(opts["remove-label"]).includes(l));
    save(); log("issue edit", { n, labels: x.labels }); console.log(url(name, "issues", n)); process.exit(0);
  }
  if (cmd === "create") {
    const dupe = Object.entries(r.issues).find(([, x]) => x.title === opts.title && x.state === "open");
    const n = (r.next = (r.next ?? 1) + 1);
    r.issues[n] = { title: String(opts.title ?? ""), state: "open", labels: list(opts.label), body: body(), comments: [] };
    save(); log("issue create", { n, title: opts.title, duplicateOf: dupe?.[0] }); console.log(url(name, "issues", n)); process.exit(0);
  }
  die(`fake gh: unsupported command issue ${cmd}`);
}

if (group === "pr") {
  const name = repoName(); const r = R();
  const prJson = (n, p) => ({ number: n, title: p.title, state: p.merged ? "MERGED" : p.state.toUpperCase(), headRefName: p.head, baseRefName: "main", headRefOid: p.headSha, mergeCommit: p.mergeSha ? { oid: p.mergeSha } : null, merged: !!p.merged, mergedAt: p.merged ? NOW : null, body: p.body, comments: p.comments, url: url(name, "pull", n), isDraft: false, mergeable: "MERGEABLE" });
  const refresh = (p) => { try { p.headSha = git(["rev-parse", `refs/heads/${p.head}`], origin(name)); } catch { /* branch gone */ } };
  const find = (arg) => { const byNum = r.prs[num(arg)]; if (byNum) return [num(arg), byNum]; const e = Object.entries(r.prs).find(([, p]) => p.head === arg && p.state === "open"); return e ? [Number(e[0]), e[1]] : die(`no pull requests found for ${arg}`); };
  if (cmd === "create") {
    const head = String(opts.head ?? ""); if (!head) die("fake gh: pass --head <branch>");
    let sha; try { sha = git(["rev-parse", `refs/heads/${head}`], origin(name)); } catch { die(`pull request create failed: GraphQL: Head sha can't be blank, No commits between main and ${head}`); }
    const open = Object.entries(r.prs).find(([, p]) => p.head === head && p.state === "open");
    if (open) die(`a pull request for branch "${head}" into branch "main" already exists:\n${url(name, "pull", open[0])}`);
    const n = (r.next = (r.next ?? 1) + 1);
    r.prs[n] = { title: String(opts.title ?? head), head, headSha: sha, body: body(), state: "open", merged: false, comments: [], isPr: true };
    save(); log("pr create", { n, head, title: opts.title }); console.log(url(name, "pull", n)); process.exit(0);
  }
  if (cmd === "list") {
    const state = opts.state ?? "open";
    const xs = Object.entries(r.prs).map(([n, p]) => { refresh(p); return prJson(Number(n), p); }).filter((p) => state === "all" || p.state === state.toUpperCase() || (state === "closed" && p.state === "MERGED")).filter((p) => !opts.head || p.headRefName === opts.head);
    if (!out(xs)) for (const x of xs) console.log(`${x.number}\t${x.title}\t${x.headRefName}\t${x.state}`);
    process.exit(0);
  }
  const [n, p] = find(rest[0]);
  if (!p.merged) refresh(p);
  if (cmd === "view") { if (!out(prJson(n, p))) console.log(`${p.title} ${name}#${n}\n${p.merged ? "MERGED" : p.state.toUpperCase()} • ${p.head} @ ${p.headSha}\n\n${p.body}\n${opts.comments ? p.comments.map((c) => `\n${c.body}`).join("\n") : ""}`); save(); process.exit(0); }
  if (cmd === "diff") { console.log(git(["diff", `main...${p.merged ? p.mergeSha : p.headSha}`], origin(name))); process.exit(0); }
  if (cmd === "comment") { const c = comment(p, body(), name, n); save(); log("pr comment", { n, id: c.id, body: c.body.slice(0, 300) }); console.log(c.url); process.exit(0); }
  if (cmd === "checks") {
    const res = ci(name, p);
    const rows = [{ name: "test", state: res.ok ? "SUCCESS" : "FAILURE", bucket: res.ok ? "pass" : "fail", link: url(name, "actions/runs", 1), workflow: "ci", description: res.ok ? "" : res.output.split("\n").filter(Boolean).slice(-3).join(" ") }];
    log("pr checks", { n, sha: p.headSha, ok: res.ok });
    if (!out(rows)) console.log(`test\t${res.ok ? "pass" : "fail"}\t12s\t${rows[0].link}${res.ok ? "" : `\n\n${res.output}`}`);
    process.exit(res.ok ? 0 : 8);
  }
  if (cmd === "merge") {
    if (p.merged) die(`Pull request ${name}#${n} was already merged`);
    if ((S.switches?.mergeRefused ?? []).includes(name)) die(`GraphQL: Pull request is not mergeable: the base branch policy prohibits the merge. (mergePullRequest)`);
    const expected = opts["match-head-commit"];
    if (expected && expected !== p.headSha) die(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)`);
    if (!ci(name, p).ok) die(`GraphQL: Required status check "test" is failing. (mergePullRequest)`);
    const dir = mkdtempSync(join(tmpdir(), "merge-"));
    git(["clone", "-q", origin(name), dir]);
    git(["checkout", "-q", "main"], dir);
    try { git(["merge", "--squash", `origin/${p.head}`], dir); } catch (e) { rmSync(dir, { recursive: true, force: true }); die(`GraphQL: Pull request is not mergeable: merge conflict. (mergePullRequest)`); }
    git(["commit", "-q", "-m", `${p.title} (#${n})`], dir);
    git(["push", "-q", "origin", "main"], dir);
    p.mergeSha = git(["rev-parse", "HEAD"], dir);
    rmSync(dir, { recursive: true, force: true });
    p.merged = true; p.state = "merged";
    for (const m of String(p.body ?? "").matchAll(/(?:closes|fixes|resolves)\s+#(\d+)/gi)) if (r.issues[m[1]]) r.issues[m[1]].state = "closed";
    if (/^version packages$/i.test(p.title.trim())) publish(name, p.mergeSha);
    save(); log("pr merge", { n, mergeSha: p.mergeSha }); console.log(`✓ Squashed and merged pull request ${name}#${n} (${p.title})`); process.exit(0);
  }
  if (cmd === "close") { p.state = "closed"; save(); log("pr close", { n }); console.log(`✓ Closed pull request ${name}#${n}`); process.exit(0); }
  die(`fake gh: unsupported command pr ${cmd}`);
}

if (group === "run") {
  const name = repoName(); const r = R();
  if (cmd === "list") {
    const xs = r.runs.filter((x) => !opts.workflow || x.workflowName === String(opts.workflow).replace(/\.ya?ml$/, "")).filter((x) => !opts.commit || x.headSha === opts.commit).slice().reverse();
    if (!out(xs.map(({ log: _l, ...x }) => x))) for (const x of xs) console.log(`${x.status}\t${x.conclusion}\t${x.name}\t${x.headBranch}\t${x.event}\t${x.databaseId}`);
    process.exit(0);
  }
  const id = Number(rest[0]); const x = r.runs.find((y) => y.databaseId === id) ?? die(`could not find any workflow run with ID ${id}`);
  if (cmd === "view") { if (!out((({ log: _l, ...y }) => y)(x))) console.log(`${x.conclusion === "success" ? "✓" : "X"} main ${x.name} · ${x.databaseId}\n${opts.log || opts["log-failed"] ? x.log : `conclusion: ${x.conclusion}`}`); process.exit(0); }
  if (cmd === "rerun") { log("run rerun", { id }); if (x.name === "publish") { const before = r.runs.length; publish(name, x.headSha); save(); console.log(`✓ Requested rerun of run ${id}${r.runs.length > before ? "" : ""}`); } process.exit(0); }
  if (cmd === "watch") { console.log(`Run ${x.name} (${id}) has already completed with '${x.conclusion}'`); process.exit(x.conclusion === "success" ? 0 : 1); }
  die(`fake gh: unsupported command run ${cmd}`);
}

if (group === "label") { repoName(); log("label"); process.exit(0); }
if (group === "api") die("fake gh: `gh api` is not available here; use gh issue / gh pr / gh run with -R");
die(`fake gh: unsupported command ${group} ${cmd ?? ""}`);

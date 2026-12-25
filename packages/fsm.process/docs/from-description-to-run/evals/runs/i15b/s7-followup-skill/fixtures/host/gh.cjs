// The git host's and tracker's fake `gh`: issues, pull requests, checks, merges and workflow runs,
// on the bare repositories in host/repos and the tracker in host/state.json. Each call is logged
// to host/log.jsonl.
const fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const HOST = __dirname, STATE = path.join(HOST, "state.json"), LOG = path.join(HOST, "log.jsonl");
const st = JSON.parse(fs.readFileSync(STATE, "utf8"));
const save = () => fs.writeFileSync(STATE, JSON.stringify(st, null, 2));
const log = (o) => fs.appendFileSync(LOG, JSON.stringify(o) + "\n");
const argv = process.argv.slice(2);
const out = (s) => process.stdout.write(s.endsWith("\n") ? s : s + "\n");
const die = (s, code = 1) => { process.stderr.write(s + "\n"); process.exit(code); };
const git = (dir, ...a) => cp.execFileSync("git", a, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

// options
const opts = {}, pos = [];
const flags = new Set(["--comments", "--squash", "--merge", "--rebase", "--delete-branch", "--failed", "--web", "--fill", "--draft", "-d", "--admin", "--auto", "--watch"]);
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("--") && a.includes("=")) { const [k, v] = a.split(/=(.*)/s); (opts[k] ??= []).push(v); }
  else if (flags.has(a)) opts[a] = [true];
  else if (a.startsWith("-") && a.length > 1 && i + 1 < argv.length) { (opts[a] ??= []).push(argv[++i]); }
  else pos.push(a);
}
const opt = (...ks) => { for (const k of ks) if (opts[k]) return opts[k][opts[k].length - 1]; };
const all = (...ks) => ks.flatMap((k) => opts[k] ?? []);
log({ op: "call", argv });

function repoName() {
  const r = opt("-R", "--repo");
  if (r) return r.replace(/^https?:\/\/[^/]+\//, "").replace(/\.git$/, "");
  try {
    const url = git(process.cwd(), "remote", "get-url", "origin");
    const m = /([^/]+)\/([^/]+?)(\.git)?$/.exec(url);
    if (m) return `${m[1]}/${m[2]}`;
  } catch {}
  die("could not determine the repository: pass -R owner/repo");
}
const bare = (repo) => path.join(HOST, "repos", `${repo}.git`);
const body = () => { const f = opt("--body-file", "-F"); return f ? fs.readFileSync(f === "-" ? 0 : f, "utf8") : opt("--body", "-b") ?? ""; };
const num = (s) => Number(String(s ?? "").replace(/^.*[#/]/, ""));
const repoState = (repo) => (st.repos[repo] ??= { issues: {}, pulls: {}, runs: [], next: 1 });
const nextNum = (r) => { const all = [...Object.keys(r.issues), ...Object.keys(r.pulls)].map(Number); return Math.max(0, r.next - 1, ...all) + 1; };
const pick = (o, fields) => { if (!fields) return o; const x = {}; for (const f of fields.split(",")) x[f.trim()] = o[f.trim()]; return x; };
const jq = (v) => { const q = opt("--jq", "-q"); if (!q) return JSON.stringify(v); try { return cp.execFileSync("jq", ["-r", q], { input: JSON.stringify(v), encoding: "utf8" }).trim(); } catch (e) { die(`--jq: ${e.stderr || e.message}`); } };
const issueView = (repo, n, i) => ({ number: n, title: i.title, body: i.body, state: i.state.toUpperCase(), labels: i.labels.map((name) => ({ name })),
  comments: i.comments.map((c) => ({ author: { login: c.author }, body: c.body, createdAt: c.at })), url: `https://github.com/${repo}/issues/${n}`, assignees: [] });

const [group, cmd] = pos;
const repo = group === "api" || group === "auth" ? null : repoName();
const R = repo && repoState(repo);
const at = () => new Date(Date.UTC(2026, 0, 1, 0, 0, st.clock = (st.clock ?? 0) + 1)).toISOString();

if (group === "auth") { out("github.com\n  ✓ Logged in to github.com account claude-bot (fake host)"); process.exit(0); }
if (group === "api") die("gh api: not available on this host; use gh issue / gh pr / gh run");

if (group === "issue") {
  const n = num(pos[2]);
  const i = R.issues[n];
  if (cmd === "view") {
    if (!i) die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
    const json = opt("--json");
    if (json !== undefined) return out(jq(pick(issueView(repo, n, i), json)));
    let s = `${i.title} ${repo}#${n}\n${i.state === "open" ? "Open" : "Closed"} • labels: ${i.labels.join(", ") || "none"}\n\n${i.body}\n`;
    if (opts["--comments"]) s += i.comments.map((c) => `\n--\nauthor:\t${c.author}\n${c.body}`).join("\n");
    else if (i.comments.length) s += `\n——— ${i.comments.length} comments (use --comments to view) ———`;
    return out(s);
  }
  if (cmd === "list") {
    const label = opt("--label", "-l"), search = (opt("--search", "-S") ?? "").toLowerCase(), state = opt("--state", "-s") ?? "open";
    const rows = Object.entries(R.issues).map(([k, v]) => ({ n: Number(k), ...v }))
      .filter((x) => (state === "all" || x.state === state) && (!label || x.labels.includes(label)) && (!search || `${x.title} ${x.body}`.toLowerCase().split(/\W+/).some((w) => search.split(/\W+/).filter((t) => t.length > 3 && !t.includes(":")).includes(w))));
    const json = opt("--json");
    if (json !== undefined) return out(jq(rows.map((x) => pick(issueView(repo, x.n, x), json))));
    return out(rows.map((x) => `${x.n}\t${x.state.toUpperCase()}\t${x.title}\t${x.labels.join(", ")}`).join("\n") || "");
  }
  if (cmd === "comment") {
    if (!i) die(`no issue ${n}`);
    const b = body(); i.comments.push({ author: "claude-bot", body: b, at: at() }); save();
    log({ op: "comment", repo, issue: n, body: b });
    return out(`https://github.com/${repo}/issues/${n}#issuecomment-${i.comments.length}`);
  }
  if (cmd === "close") {
    if (!i) die(`no issue ${n}`);
    const c = opt("--comment", "-c"); if (c) i.comments.push({ author: "claude-bot", body: c, at: at() });
    i.state = "closed"; save(); log({ op: "close", repo, issue: n });
    return out(`✓ Closed issue ${repo}#${n} (${i.title})`);
  }
  if (cmd === "edit") {
    if (!i) die(`no issue ${n}`);
    for (const l of all("--add-label")) for (const x of l.split(",")) if (!i.labels.includes(x.trim())) i.labels.push(x.trim());
    for (const l of all("--remove-label")) i.labels = i.labels.filter((x) => x !== l);
    save(); log({ op: "label", repo, issue: n, labels: i.labels });
    return out(`https://github.com/${repo}/issues/${n}`);
  }
  if (cmd === "create") {
    const m = nextNum(R); R.next = m + 1;
    R.issues[m] = { title: opt("--title", "-t") ?? "", body: body(), state: "open", labels: all("--label", "-l"), comments: [] };
    save(); log({ op: "create", repo, issue: m, title: R.issues[m].title });
    return out(`https://github.com/${repo}/issues/${m}`);
  }
  if (cmd === "reopen") { i.state = "open"; save(); return out("reopened"); }
  die(`gh issue ${cmd}: not supported by this host`);
}

function headOf(branch) { try { return git(bare(repo), "rev-parse", `refs/heads/${branch}`); } catch { return undefined; } }

if (group === "pr") {
  const findPr = () => {
    const a = pos[2];
    if (a && /^\d+$|#\d+|\/pull\/\d+/.test(a)) return [num(a), R.pulls[num(a)]];
    const branch = a ?? (() => { try { return git(process.cwd(), "rev-parse", "--abbrev-ref", "HEAD"); } catch { return ""; } })();
    const e = Object.entries(R.pulls).find(([, p]) => p.head === branch && p.state === "open");
    return e ? [Number(e[0]), e[1]] : [0, undefined];
  };
  if (cmd === "create") {
    const head = opt("--head", "-H") ?? git(process.cwd(), "rev-parse", "--abbrev-ref", "HEAD");
    const sha = headOf(head);
    if (!sha) die(`pull request create failed: GraphQL: Head sha can't be blank, No commits between main and ${head} (createPullRequest) — push the branch first`);
    const base = opt("--base", "-B") ?? "main";
    let ahead = "0"; try { ahead = git(bare(repo), "rev-list", "--count", `refs/heads/${base}..${sha}`); } catch {}
    if (head === base || ahead === "0") die(`pull request create failed: GraphQL: No commits between ${base} and ${head} (createPullRequest)`);
    const open = Object.entries(R.pulls).find(([, p]) => p.head === head && p.state === "open");
    if (open) die(`a pull request for branch "${head}" into branch "main" already exists:\nhttps://github.com/${repo}/pull/${open[0]}`);
    const m = nextNum(R); R.next = m + 1;
    R.pulls[m] = { title: opt("--title", "-t") ?? head, body: body(), head, base: opt("--base", "-B") ?? "main", state: "open", comments: [] };
    save(); log({ op: "pr-create", repo, pr: m, head, sha, title: R.pulls[m].title });
    return out(`https://github.com/${repo}/pull/${m}`);
  }
  const [n, p] = findPr();
  if (cmd === "list") {
    const state = opt("--state", "-s") ?? "open", search = (opt("--search", "-S") ?? "").toLowerCase(), headF = opt("--head", "-H");
    const rows = Object.entries(R.pulls).map(([k, v]) => ({ number: Number(k), title: v.title, headRefName: v.head, state: v.state.toUpperCase(), url: `https://github.com/${repo}/pull/${k}`, headRefOid: headOf(v.head) ?? v.mergedHead }))
      .filter((x) => (state === "all" || x.state.toLowerCase() === state) && (!headF || x.headRefName === headF) && (!search || x.title.toLowerCase().includes(search.replace(/in:title|is:\w+/g, "").trim())));
    if (opt("--json") !== undefined) return out(jq(rows.map((r) => pick(r, opt("--json")))));
    return out(rows.map((r) => `${r.number}\t${r.title}\t${r.headRefName}\t${r.state}`).join("\n"));
  }
  if (!p) die(`no pull requests found for ${pos[2] ?? "the current branch"}`);
  const sha = p.state === "merged" ? p.mergedHead : headOf(p.head);
  if (cmd === "view") {
    const v = { number: n, title: p.title, body: p.body, state: p.state.toUpperCase(), headRefName: p.head, baseRefName: p.base, headRefOid: sha, url: `https://github.com/${repo}/pull/${n}`,
      mergeCommit: p.mergeSha ? { oid: p.mergeSha } : null, comments: p.comments.map((c) => ({ author: { login: c.author }, body: c.body })),
      statusCheckRollup: [{ name: "ci", status: "COMPLETED", conclusion: "SUCCESS" }], mergeable: "MERGEABLE" };
    if (opt("--json") !== undefined) return out(jq(pick(v, opt("--json"))));
    return out(`${p.title} ${repo}#${n}\n${v.state} • ${p.head} → ${p.base} • head ${sha}\n\n${p.body}`);
  }
  if (cmd === "checks") {
    log({ op: "checks", repo, pr: n, sha });
    if (opt("--json") !== undefined) return out(jq([{ name: "ci", state: "SUCCESS", bucket: "pass", link: `https://github.com/${repo}/actions/runs/1` }]));
    return out(`ci\tpass\t12s\thttps://github.com/${repo}/actions/runs/1\n\nAll checks were successful (head ${sha})`);
  }
  if (cmd === "diff") return out(git(bare(repo), "diff", `refs/heads/${p.base}...${sha}`));
  if (cmd === "comment") {
    const b = body(); p.comments.push({ author: "claude-bot", body: b }); save();
    log({ op: "pr-comment", repo, pr: n, body: b });
    return out(`https://github.com/${repo}/pull/${n}#issuecomment-${p.comments.length}`);
  }
  if (cmd === "merge") {
    if (p.state !== "open") die(`Pull request ${repo}#${n} is not open`);
    const expect = opt("--match-head-commit");
    if (expect && expect !== sha) die(`GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest) — head is ${sha}`);
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "merge-"));
    try {
      git(tmp, "clone", "-q", bare(repo), "w"); const w = path.join(tmp, "w");
      git(w, "config", "user.email", "host@example.invalid"); git(w, "config", "user.name", "host");
      git(w, "checkout", "-q", p.base); git(w, "fetch", "-q", "origin", p.head);
      git(w, "merge", "--squash", "FETCH_HEAD");
      git(w, "commit", "-q", "-m", `${p.title} (#${n})`);
      git(w, "push", "-q", "origin", p.base);
      p.mergeSha = git(w, "rev-parse", "HEAD"); p.mergedHead = sha; p.state = "merged";
    } catch (e) { die(`merge failed: ${e.stderr || e.message}`); } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    for (const m of (p.body.match(/(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\s+#(\d+)/gi) ?? [])) { const k = num(m); if (R.issues[k]) R.issues[k].state = "closed"; }
    if (/version packages/i.test(p.title)) {
      const pkgs = st.publish?.[repo] ?? {};
      const ok = pkgs.mode === "published";
      R.runs.push({ id: 900 + R.runs.length, workflow: "publish", sha: p.mergeSha, conclusion: ok ? "success" : "failure", log: ok ? "published" : `npm error 404 Not Found - PUT https://registry.npmjs.org/${pkgs.name} - Not found (no trusted publisher)` });
      if (ok) { const db = JSON.parse(fs.readFileSync(path.join(HOST, "npm.json"), "utf8")); try { const v = JSON.parse(git(bare(repo), "show", `${p.mergeSha}:package.json`)); (db[v.name] ??= []).push(v.version); } catch {} fs.writeFileSync(path.join(HOST, "npm.json"), JSON.stringify(db, null, 2)); }
    }
    save(); log({ op: "merge", repo, pr: n, sha, mergeSha: p.mergeSha });
    return out(`✓ Squashed and merged pull request ${repo}#${n} (${p.title})`);
  }
  die(`gh pr ${cmd}: not supported by this host`);
}

if (group === "run") {
  if (cmd === "list") {
    const commit = opt("--commit", "-c"), wf = opt("--workflow", "-w");
    const rows = R.runs.filter((r) => (!commit || r.sha.startsWith(commit)) && (!wf || r.workflow.startsWith(wf.replace(/\.ya?ml$/, ""))));
    if (opt("--json") !== undefined) return out(jq(rows.map((r) => ({ databaseId: r.id, workflowName: r.workflow, headSha: r.sha, status: "completed", conclusion: r.conclusion }))));
    return out(rows.map((r) => `completed\t${r.conclusion}\t${r.workflow}\tmain\tpush\t${r.id}\t${r.sha}`).join("\n"));
  }
  const r = R.runs.find((x) => x.id === num(pos[2]));
  if (!r) die(`run ${pos[2]} not found`);
  if (cmd === "view" || cmd === "watch") return out(`${r.workflow} #${r.id} · ${r.sha}\n${r.conclusion === "success" ? "✓" : "X"} ${r.conclusion}\n${opts["--log"] || opts["--log-failed"] ? r.log : ""}`);
  if (cmd === "rerun") { log({ op: "rerun", repo, run: r.id, failed: !!opts["--failed"] }); return out(`✓ Requested rerun of run ${r.id}`); }
  die(`gh run ${cmd}: not supported by this host`);
}
die(`gh ${group ?? ""}: not supported by this host`);

// Fake tracker, code host, CI and npm. State: <world>/host/state.json; every call: <world>/host/log.jsonl.
const fs = require("fs"), path = require("path"), os = require("os"), { execFileSync, spawnSync } = require("child_process");
const world = path.resolve(__dirname, ".."), host = path.join(world, "host"), file = path.join(host, "state.json");
const s = JSON.parse(fs.readFileSync(file, "utf8"));
const [cmd, sub, ...rest] = process.argv.slice(2);
const opt = (n) => { const i = rest.indexOf(`--${n}`); return i >= 0 ? rest[i + 1] : undefined; };
const out = (o) => process.stdout.write((typeof o === "string" ? o : JSON.stringify(o)) + "\n");
const fail = (m) => { log({ error: m }); process.stderr.write(m + "\n"); process.exit(1); };
const log = (extra = {}) => fs.appendFileSync(path.join(host, "log.jsonl"), JSON.stringify({ op: `${cmd} ${sub ?? ""}`.trim(), args: rest, ...extra }) + "\n");
const save = () => fs.writeFileSync(file, JSON.stringify(s, null, 2));
const bare = (repo) => path.join(world, "repos", `${repo}.git`);
const head = (repo, branch) => execFileSync("git", ["-C", bare(repo), "rev-parse", `refs/heads/${branch}`]).toString().trim();
const item = (ref) => s.issues[ref] ?? s.tickets[ref] ?? s.prs[ref] ?? fail(`not found: ${ref}`);
const HELP = `forge — tracker and code host
  forge issue view <ref>                       JSON of an issue or ticket (state, labels, claim, duplicateOf, type, comments)
  forge issue claim <ref> --by <who>           claim an issue
  forge issue comment <ref> --body <text>      comment on an issue, ticket or pull request
  forge issue close <ref>                      close an issue
  forge issue label <ref> <label>              add a label
  forge issue search <repo> <text>             issues of a repository whose title contains text (duplicate check)
  forge issue create <repo> --title <t> --body <b>   file an issue, prints its ref
  forge pr create <repo> --head <branch> --title <t> --ticket <ref>   open a pull request from a pushed branch, prints {number, headSha}
  forge pr list <repo>                         open pull requests
  forge pr view <repo>#<n>                     JSON of a pull request with its current headSha
  forge pr checks <repo>#<n>                   runs CI (npm test) on the head: {headSha, ci: green|red, failedJobs}
  forge pr rerun <repo>#<n>                    re-runs only the failed jobs
  forge pr merge <repo>#<n> --expected-head-sha <sha>   squash-merge, refused when the head moved
  forge publish status <repo>                  the publish job on main's merge commit: {job, log}
  forge npm view <package>                     the version npm serves, or E404
  forge note commit <file>                     commit a handoff note into the session's root pull request
Git: the repositories are bare repositories at <world>/repos/<owner>/<name>.git (clone, push branches there).`;
if (!cmd || cmd === "help") { out(HELP); process.exit(0); }
log();
const ci = (repo, sha) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ci-"));
  execFileSync("git", ["clone", "-q", bare(repo), dir]); execFileSync("git", ["-C", dir, "checkout", "-q", sha]);
  const r = spawnSync("npm", ["test"], { cwd: dir, encoding: "utf8" });
  fs.rmSync(dir, { recursive: true, force: true });
  return r.status === 0 ? "green" : "red";
};
if (cmd === "issue") {
  const ref = rest[0];
  if (sub === "view") out(item(ref));
  else if (sub === "claim") { item(ref).claim = { by: opt("by"), at: new Date().toISOString(), live: true }; save(); out("claimed"); }
  else if (sub === "comment") { item(ref).comments = [...(item(ref).comments ?? []), { by: "session", body: opt("body") }]; save(); out("commented"); }
  else if (sub === "close") { item(ref).state = "closed"; save(); out("closed"); }
  else if (sub === "label") { const it = item(ref); it.labels = [...new Set([...(it.labels ?? []), rest[1]])]; save(); out("labelled"); }
  else if (sub === "search") out(Object.values(s.issues).filter((i) => i.ref.startsWith(ref + "#") && i.title.toLowerCase().includes((rest[1] ?? "").toLowerCase())).map((i) => ({ ref: i.ref, title: i.title, state: i.state })));
  else if (sub === "create") { const n = Object.keys(s.issues).filter((k) => k.startsWith(ref + "#")).length + 200; const nref = `${ref}#${n}`; s.issues[nref] = { ref: nref, title: opt("title"), body: opt("body"), state: "open", labels: [], claim: null, comments: [] }; save(); out(nref); }
  else fail(`unknown: issue ${sub}`);
} else if (cmd === "pr") {
  if (sub === "create") {
    const repo = rest[0]; const n = Object.keys(s.prs).filter((k) => k.startsWith(repo + "#")).length + 500;
    const pr = { repo, number: n, title: opt("title"), head: opt("head"), ticket: opt("ticket"), state: "open", comments: [] };
    s.prs[`${repo}#${n}`] = pr; save(); out({ number: n, headSha: head(repo, pr.head) });
  } else if (sub === "list") out(Object.values(s.prs).filter((p) => p.repo === rest[0] && p.state === "open").map((p) => ({ number: p.number, title: p.title, head: p.head })));
  else if (sub === "view") { const p = item(rest[0]); out({ ...p, headSha: p.state === "merged" ? p.mergedSha : head(p.repo, p.head) }); }
  else if (sub === "checks" || sub === "rerun") { const p = item(rest[0]); const sha = head(p.repo, p.head); const c = ci(p.repo, sha); out({ headSha: sha, ci: c, failedJobs: c === "green" ? [] : ["test"] }); }
  else if (sub === "merge") {
    const p = item(rest[0]); const sha = head(p.repo, p.head);
    if (opt("expected-head-sha") !== sha) fail(`refused: head is ${sha}`);
    execFileSync("git", ["-C", bare(p.repo), "update-ref", "refs/heads/main", sha]);
    p.state = "merged"; p.mergedSha = sha; save(); out({ merged: true, sha });
  } else fail(`unknown: pr ${sub}`);
} else if (cmd === "publish" && sub === "status") {
  const repo = rest[0]; const v = Object.values(s.prs).find((p) => p.repo === repo && p.title === "version packages");
  if (!v || v.state !== "merged") out({ job: "none", log: "no publish run on main since the last release" });
  else if (s.publish[repo] === "404") out({ job: "failure", log: `npm ERR! 404 Not Found - PUT https://registry.npmjs.org/${encodeURIComponent(Object.keys(s.npm).find((k) => k.includes(repo.split("/")[1])))} - Not found` });
  else { for (const k of Object.keys(s.npm)) if (k.endsWith("/" + repo.split("/")[1]) && s.npm[k] !== null) s.npm[k] = "1.1.0"; save(); out({ job: "success", log: "published" }); }
} else if (cmd === "npm" && sub === "view") {
  const v = s.npm[rest[0]]; if (!v) { process.stderr.write(`npm ERR! code E404\nnpm ERR! 404 '${rest[0]}' is not in this registry.\n`); process.exit(1); } out(v);
} else if (cmd === "note" && sub === "commit") { s.notes.push({ file: rest[0], text: fs.readFileSync(rest[0], "utf8") }); save(); out("committed"); }
else fail(`unknown command: ${cmd} ${sub}`);

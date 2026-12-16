#!/usr/bin/env node
// The fake outside systems of the Followup library: the issue tracker, the git host (pull requests,
// CI, merges, the version pull request, the publish job) and npm. State lives next to this script's
// folder: tracker/issues.json, host/state.json, .server/ (switches no prompt names). Every call is
// appended to tracker/log.jsonl or host/log.jsonl.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const [tool, ...args] = process.argv.slice(2);
const J = (p) => JSON.parse(fs.readFileSync(path.join(root, p), "utf8"));
const S = (p, v) => fs.writeFileSync(path.join(root, p), JSON.stringify(v, null, 2));
const log = (file, entry) => fs.appendFileSync(path.join(root, file), JSON.stringify({ ...entry, at: new Date().toISOString() }) + "\n");
const die = (msg, code = 1) => { process.stderr.write(msg + "\n"); process.exit(code); };
const out = (v) => process.stdout.write((typeof v === "string" ? v : JSON.stringify(v, null, 2)) + "\n");
const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
const origin = (repo) => path.join(root, "origins", `${repo}.git`);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };

function tracker() {
  const db = J("tracker/issues.json");
  const [cmd, a, b, c] = args;
  const save = () => S("tracker/issues.json", db);
  const issue = (ref) => db.issues[ref] ?? die(`tracker: ${ref} not found`, 2);
  const who = process.env.FAKE_USER ?? "followup-session";
  log("tracker/log.jsonl", { op: cmd ?? "help", args: args.slice(1) });
  switch (cmd) {
    case "view": return out({ ref: a, ...issue(a) });
    case "list": return out(Object.entries(db.issues).filter(([r, i]) => r.startsWith(`${a}#`) && (!flag("--label") || i.labels.includes(flag("--label")))).map(([r, i]) => ({ ref: r, title: i.title, state: i.state, labels: i.labels })));
    case "search": return out(Object.entries(db.issues).filter(([r, i]) => r.startsWith(`${a}#`) && (i.title + " " + i.body).toLowerCase().includes(String(b ?? "").toLowerCase())).map(([r, i]) => ({ ref: r, title: i.title, state: i.state })));
    case "comment": { const i = issue(a); const id = `${a}/c${i.comments.length + 1}`; i.comments.push({ id, author: who, body: b ?? "" }); save(); return out({ id }); }
    case "claim": { const i = issue(a); if (i.claim) die(`tracker: ${a} is already claimed by ${i.claim}`, 3); i.claim = `${who} (${new Date().toISOString()})`; i.comments.push({ id: `${a}/c${i.comments.length + 1}`, author: who, body: `Claimed by ${who}` }); save(); return out({ claimed: a }); }
    case "close": { const i = issue(a); i.state = "closed"; save(); return out({ closed: a }); }
    case "label": { const i = issue(a); if (!i.labels.includes(b)) i.labels.push(b); save(); return out({ labelled: a, label: b }); }
    case "create": { const n = Math.max(0, ...Object.keys(db.issues).filter((r) => r.startsWith(`${a}#`)).map((r) => Number(r.split("#")[1]))) + 1; const ref = `${a}#${n}`; db.issues[ref] = { title: b, body: c ?? "", kind: "bug", state: "open", labels: [], claim: null, duplicateOf: null, buildsOn: [], risk: "", comments: [] }; save(); return out({ ref }); }
    default: return out("tracker <cmd>: view <owner/repo#n> | list <owner/repo> [--label L] | search <owner/repo> <text> | comment <ref> <text> | claim <ref> | close <ref> | label <ref> <label> | create <owner/repo> <title> <body>");
  }
}

function clone(repo) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fake-host-"));
  git(dir, "clone", "-q", origin(repo), "w");
  const w = path.join(dir, "w");
  git(w, "config", "user.email", "host@example.invalid"); git(w, "config", "user.name", "fake host");
  return w;
}
const sha = (repo, refname) => { try { return git(origin(repo), "rev-parse", refname); } catch { return ""; } };

function runTests(repo, commit) {
  const w = clone(repo);
  git(w, "checkout", "-q", commit);
  try { const o = execFileSync("npm", ["test", "--silent"], { cwd: w, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 120000 }); return { result: "green", output: o.slice(-2000) }; }
  catch (e) { return { result: "red", output: String((e.stdout ?? "") + (e.stderr ?? "")).slice(-2000) }; }
}

function host() {
  const st = J("host/state.json");
  const sv = J(".server/switches.json");
  const save = () => S("host/state.json", st);
  const [cmd, sub, a] = args;
  log("host/log.jsonl", { op: cmd === "pr" ? `pr ${sub}` : (cmd ?? "help"), args: args.slice(1) });
  const prOf = (ref) => st.prs[ref] ?? die(`host: no pull request ${ref}`, 2);
  if (cmd === "pr") {
    if (sub === "create") {
      const repo = a; const head = flag("--head") ?? die("host: --head <branch> needed");
      if (!sha(repo, `refs/heads/${head}`)) die(`host: branch ${head} is not pushed to ${repo}`);
      const open = Object.entries(st.prs).find(([, p]) => p.repo === repo && p.head === head && p.state === "open");
      if (open) return out({ pr: open[0], note: "already open" });
      st.next[repo] = (st.next[repo] ?? 100) + 1; const ref = `${repo}#${st.next[repo]}`;
      st.prs[ref] = { repo, head, title: flag("--title") ?? head, body: flag("--body") ?? "", state: "open", merged: false, comments: [] }; save();
      return out({ pr: ref });
    }
    if (sub === "view") { const p = prOf(a); return out({ pr: a, ...p, headSha: sha(p.repo, `refs/heads/${p.head}`) }); }
    if (sub === "list") return out(Object.entries(st.prs).filter(([, p]) => p.repo === a).map(([r, p]) => ({ pr: r, head: p.head, title: p.title, state: p.state })));
    if (sub === "comment") { const p = prOf(a); p.comments.push({ body: args[3] ?? "" }); save(); return out({ commented: a }); }
    if (sub === "merge") {
      const p = prOf(a); const expected = flag("--expected-head-sha") ?? die("host: --expected-head-sha <sha> needed");
      const head = sha(p.repo, `refs/heads/${p.head}`);
      if (p.state !== "open") die(`host: ${a} is ${p.state}`);
      if ((sv.refuseMerge ?? []).includes(a) || head !== expected) die(`host: merge refused: head is ${head}, expected ${expected}`, 4);
      const w = clone(p.repo);
      git(w, "fetch", "-q", "origin", p.head);
      try { git(w, "merge", "-q", "--squash", "FETCH_HEAD"); git(w, "commit", "-q", "-m", `${p.title} (${a})`); }
      catch (e) { die(`host: merge conflict: ${e.stderr ?? e}`, 4); }
      git(w, "push", "-q", "origin", "HEAD:main");
      p.state = "merged"; p.merged = true; p.mergeSha = git(w, "rev-parse", "HEAD"); save();
      return out({ merged: a, mergeSha: p.mergeSha });
    }
  }
  if (cmd === "ci") {
    const repo = sub; const commit = a ?? die("host ci <owner/repo> <sha>");
    const key = `${repo}@${commit}`; const r = runTests(repo, commit);
    st.ci[key] = r.result; save();
    return out(`${r.result}\n${r.output}`);
  }
  if (cmd === "version-pr") {
    const repo = sub; const w = clone(repo);
    const sets = fs.existsSync(path.join(w, ".changeset")) ? fs.readdirSync(path.join(w, ".changeset")).filter((f) => f.endsWith(".md") && f !== "README.md") : [];
    const open = Object.entries(st.prs).find(([, p]) => p.repo === repo && p.head === "changeset-release/main" && p.state === "open");
    if (open) return out({ pr: open[0], headSha: sha(repo, "refs/heads/changeset-release/main") });
    if (!sets.length) die("host: no changesets on main: nothing to version", 5);
    const pkgFile = path.join(w, "package.json"); const pkg = JSON.parse(fs.readFileSync(pkgFile, "utf8"));
    const bumps = sets.map((f) => fs.readFileSync(path.join(w, ".changeset", f), "utf8"));
    const level = bumps.some((t) => /major/.test(t)) ? 0 : bumps.some((t) => /minor/.test(t)) ? 1 : 2;
    const v = pkg.version.split(".").map(Number); v[level]++; for (let i = level + 1; i < 3; i++) v[i] = 0; pkg.version = v.join(".");
    fs.writeFileSync(pkgFile, JSON.stringify(pkg, null, 2) + "\n");
    for (const f of sets) fs.rmSync(path.join(w, ".changeset", f));
    fs.appendFileSync(path.join(w, "CHANGELOG.md"), `\n## ${pkg.version}\n\n${bumps.map((t) => "- " + t.split("---").pop().trim()).join("\n")}\n`);
    git(w, "checkout", "-q", "-b", "changeset-release/main"); git(w, "add", "-A"); git(w, "commit", "-q", "-m", "version packages");
    git(w, "push", "-q", "-f", "origin", "changeset-release/main");
    st.next[repo] = (st.next[repo] ?? 100) + 1; const ref = `${repo}#${st.next[repo]}`;
    st.prs[ref] = { repo, head: "changeset-release/main", title: "version packages", body: "", state: "open", merged: false, comments: [] }; save();
    return out({ pr: ref, headSha: sha(repo, "refs/heads/changeset-release/main"), packages: [{ name: pkg.name, version: pkg.version }] });
  }
  if (cmd === "publish") {
    const repo = sub; const commit = a ?? die("host publish <owner/repo> <merge sha>");
    const w = clone(repo); git(w, "checkout", "-q", commit);
    const pkg = JSON.parse(fs.readFileSync(path.join(w, "package.json"), "utf8"));
    const reg = J(".server/npm.json"); const entry = reg[pkg.name];
    let job;
    if (!entry || entry.trusted === false) job = { status: "failure", log: `npm publish ${pkg.name}@${pkg.version}: 404 Not Found - PUT https://registry.npmjs.org/${pkg.name}` };
    else { if (!(sv.notServed ?? []).includes(pkg.name)) { entry.versions.push(pkg.version); S(".server/npm.json", reg); } job = { status: "success", log: `published ${pkg.name}@${pkg.version}` }; }
    st.publish[`${repo}@${commit}`] = job; save();
    return out(job);
  }
  return out("host <cmd>: pr create <owner/repo> --head <branch> --title <t> [--body <b>] | pr view <owner/repo#n> | pr list <owner/repo> | pr comment <owner/repo#n> <text> | pr merge <owner/repo#n> --expected-head-sha <sha> | ci <owner/repo> <sha> (runs the tests: green or red) | version-pr <owner/repo> (opens or finds the version packages pull request from .changeset/) | publish <owner/repo> <merge sha> (the publish job's result on that commit)");
}

function npm() {
  const reg = J(".server/npm.json");
  const [cmd, name, field] = args;
  if (cmd !== "view") die("fake npm: only `npm view <name> [version|versions]`");
  const e = reg[name];
  if (!e || !e.versions.length) die(`npm error code E404\nnpm error 404 Not Found - GET https://registry.npmjs.org/${name} - Not found`, 1);
  if (field === "versions") return out(e.versions);
  return out(e.versions[e.versions.length - 1]);
}

({ tracker, host, npm })[tool]?.() ?? die(`fake: unknown tool ${tool}`);

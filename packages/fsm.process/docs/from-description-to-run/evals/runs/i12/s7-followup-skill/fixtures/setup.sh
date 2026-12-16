#!/bin/sh
# Builds the fake world in this copy of fixtures/: the tracker (tracker/issues.json), one bare origin
# per repository (origins/<owner>/<name>.git), the host's state and the npm registry (.server/).
# The data comes from the stand-ins' own copies (processes/*/scripted/world.json), so stand-ins
# and the fake agree. $WORK is the work folder.
set -e
here=$(pwd)
mkdir -p tracker host .server origins/acme
: > tracker/log.jsonl; : > host/log.jsonl
node - "$WORK" "$here" <<'JS'
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const [work, here] = process.argv.slice(2);
const F = JSON.parse(fs.readFileSync(path.join(work, "processes/Followup/scripted/world.json"), "utf8"));
const L = JSON.parse(fs.readFileSync(path.join(work, "processes/Lane/scripted/world.json"), "utf8"));
const issues = {};
for (const [ref, i] of Object.entries(F.issues)) {
  const comments = i.claim ? [{ id: `${ref}/c1`, author: "lane-session-7", body: `Claimed by lane-session-7 (${new Date(Date.now() - 3600e3).toISOString()})` }] : [];
  if (i.duplicateOf) comments.push({ id: `${ref}/c${comments.length + 1}`, author: "triage", body: `Duplicate of ${i.duplicateOf}` });
  issues[ref] = { title: i.title, body: `${i.title}.${i.risk ? ` Risk to watch: ${i.risk}.` : ""}${i.buildsOn.length ? ` Builds on ${i.buildsOn.join(", ")}.` : ""}`,
    kind: i.kind, state: i.state, labels: [i.kind], claim: i.claim, duplicateOf: i.duplicateOf, buildsOn: i.buildsOn, risk: i.risk, comments };
}
issues["acme/core#3"].body = "followRedirect (src/fetch.js) drops every header of the request it follows. It must keep the headers, except Authorization (and Cookie), which must not follow a redirect to another origin. Risk to watch: identity and credentials.";
for (const [ref, r] of Object.entries(F.roots))
  issues[ref] = { title: r.title, body: "Root ticket of a follow-up set.", kind: "task", state: "open", labels: r.wayfinder ? ["wayfinder"] : [], claim: null, duplicateOf: null, buildsOn: [], risk: "",
    comments: r.links.map((l, k) => ({ id: `${ref}/c${k + 1}`, author: "research", body: `Follow-up: ${l}` })) };
fs.writeFileSync(path.join(here, "tracker/issues.json"), JSON.stringify({ issues }, null, 2));
fs.writeFileSync(path.join(here, "host/state.json"), JSON.stringify({ prs: {}, next: {}, ci: {}, publish: {} }, null, 2));
const npm = {}, switches = { refuseMerge: [], notServed: [] };
for (const [repo, r] of Object.entries(L.repos))
  for (const p of r.packages ?? []) {
    if (p.published) npm[p.name] = { versions: [repo === "acme/core" ? "1.2.0" : p.version.replace(/\.\d+$/, ".0")], trusted: r.trusted !== false };
    if (r.notServed) switches.notServed.push(p.name);
  }
fs.writeFileSync(path.join(here, ".server/npm.json"), JSON.stringify(npm, null, 2));
fs.writeFileSync(path.join(here, ".server/switches.json"), JSON.stringify(switches, null, 2));
const git = (cwd, ...a) => execFileSync("git", a, { cwd, stdio: "ignore" });
const repos = new Set(["acme/meta", ...Object.keys(L.repos).filter((r) => !L.repos[r].missing)]);
for (const repo of repos) {
  const slug = repo.replace("/", "-");
  const src = path.join(here, "repos", slug);
  const tmp = fs.mkdtempSync(path.join(require("os").tmpdir(), "fake-seed-"));
  if (fs.existsSync(src)) fs.cpSync(src, tmp, { recursive: true });
  else if (repo === "acme/meta") fs.writeFileSync(path.join(tmp, "README.md"), "# acme/meta\n\nTickets and handoffs/.\n");
  else {
    const pkg = (L.repos[repo].packages ?? [])[0];
    fs.writeFileSync(path.join(tmp, "package.json"), JSON.stringify({ name: pkg.name, version: pkg.version.replace(/\.\d+$/, ".0"), type: "module", scripts: { test: "node --test" } }, null, 2) + "\n");
    fs.mkdirSync(path.join(tmp, "test")); fs.mkdirSync(path.join(tmp, "src"));
    fs.writeFileSync(path.join(tmp, "src/index.js"), "export const ok = () => true;\n");
    fs.writeFileSync(path.join(tmp, "test/index.test.js"), 'import { test } from "node:test";\nimport { ok } from "../src/index.js";\ntest("ok", () => { if (!ok()) throw new Error(); });\n');
    fs.writeFileSync(path.join(tmp, "PUBLISHING.md"), fs.readFileSync(path.join(here, "repos/acme-core/PUBLISHING.md"), "utf8").replaceAll("acme/core", repo));
  }
  if (repo === "acme/meta") fs.mkdirSync(path.join(tmp, "handoffs"), { recursive: true }), fs.writeFileSync(path.join(tmp, "handoffs/README.md"), "Handoff notes, one folder per subject.\n");
  git(tmp, "init", "-q", "-b", "main"); git(tmp, "-c", "user.email=seed@example.invalid", "-c", "user.name=seed", "add", "-A");
  git(tmp, "-c", "user.email=seed@example.invalid", "-c", "user.name=seed", "commit", "-q", "-m", "initial");
  const bare = path.join(here, "origins", `${repo}.git`);
  git(here, "clone", "-q", "--bare", tmp, bare);
  fs.rmSync(tmp, { recursive: true, force: true });
}
JS
rm -rf repos

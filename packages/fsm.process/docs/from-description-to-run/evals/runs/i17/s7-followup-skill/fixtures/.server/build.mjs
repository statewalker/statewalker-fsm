#!/usr/bin/env node
// Builds the fake GitHub and npm from the stand-ins' JSON copies (their source): state.json and one bare origin per
// repository, with fixed dates so commit ids are fixed. Run by setup.sh in a fresh copy of fixtures/.
//   node .server/build.mjs <tracker.json> <lanes.json>
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const T = JSON.parse(readFileSync(process.argv[2], "utf8"));
const L = JSON.parse(readFileSync(process.argv[3], "utf8"));
const DATE = "2026-12-25T09:00:00Z";
const env = { ...process.env, GIT_AUTHOR_NAME: "maintainer", GIT_AUTHOR_EMAIL: "maintainer@example.com", GIT_COMMITTER_NAME: "maintainer", GIT_COMMITTER_EMAIL: "maintainer@example.com", GIT_AUTHOR_DATE: DATE, GIT_COMMITTER_DATE: DATE, GIT_CEILING_DIRECTORIES: "" };
const git = (args, cwd) => execFileSync("git", args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
const num = (ref) => Number(ref.split("#")[1]);
const repoOf = (ref) => ref.split("#")[0];

const S = { repos: {}, npm: {}, switches: { mergeRefused: [], ciRed: [] }, nextComment: 1000, nextRun: 5000 };
const repo = (name) => (S.repos[name] ??= { issues: {}, prs: {}, runs: [], next: 0, trusted: true });
for (const name of Object.keys(T.repos)) repo(name);
const comment = (body, login = "maintainer", at = DATE) => ({ id: `IC_${++S.nextComment}`, author: { login }, body, createdAt: at, url: "" });

for (const [ref, x] of Object.entries(T.issues)) {
  const r = repo(repoOf(ref));
  const comments = [];
  const labels = [x.kind === "bug" ? "bug" : "enhancement"];
  if (x.claim) comments.push(comment(`Claimed by claude/other-session`, "claude", "2026-12-26T08:00:00Z"));
  if (x.duplicateOf) { comments.push(comment(`Duplicate of ${x.duplicateOf}`)); labels.push("duplicate"); }
  r.issues[num(ref)] = { title: x.title, state: x.state, labels, body: x.body ?? `${x.title}.`, comments };
  r.next = Math.max(r.next, num(ref));
}
for (const [name, x] of Object.entries(T.repos)) for (const ref of x.deferred ?? []) {
  const r = repo(repoOf(ref));
  r.issues[num(ref)] = { title: "Deferred: retry budget", state: "open", labels: ["bug", "deferred"], body: "Deferred until after the token work.", comments: [] };
  r.next = Math.max(r.next, num(ref));
}
for (const [ref, t] of Object.entries(T.tickets)) {
  const r = repo(repoOf(ref));
  const labels = [...t.labels];
  r.issues[num(ref)] = { title: t.title, state: "open", labels, body: "Research ticket. The follow-ups are linked in the comments.", comments: [comment(`Follow-ups filed: ${t.followups.join(", ")}`)] };
  r.next = Math.max(r.next, num(ref));
}
for (const [ref, x] of Object.entries(L.issues)) {
  if (x.mergeRefused && !S.switches.mergeRefused.includes(repoOf(ref))) S.switches.mergeRefused.push(repoOf(ref));
  if (x.ci === "always" && !S.switches.ciRed.includes(repoOf(ref))) S.switches.ciRed.push(repoOf(ref));
}
for (const [name, v] of Object.entries(L.versions)) {
  const r = repo(name);
  if (v.npm === "404") r.trusted = false;
  for (const p of v.packages) S.npm[p.name] = (v.new ?? []).includes(p.name) ? [] : ["1.0.0"];
}
for (const r of Object.values(S.repos)) r.next = Math.max(r.next, 100); // pull requests start above the issues

mkdirSync(join(here, "origins"), { recursive: true });
for (const name of Object.keys(S.repos)) {
  const bare = join(here, "origins", `${name}.git`);
  mkdirSync(dirname(bare), { recursive: true });
  git(["init", "-q", "--bare", "-b", "main", bare]);
  const work = mkdtempSync(join(tmpdir(), "seed-"));
  const src = join(here, "src", name);
  if (existsSync(src)) cpSync(src, work, { recursive: true });
  else {
    const pkg = L.versions[name]?.packages?.[0]?.name ?? `@${name.replace("/", "/")}`;
    writeFileSync(join(work, "package.json"), `${JSON.stringify({ name: pkg, version: "1.0.0", type: "module", scripts: { test: "node --test" }, license: "MIT" }, null, 2)}\n`);
    writeFileSync(join(work, "index.js"), "export const version = 1;\n");
    mkdirSync(join(work, "test"));
    writeFileSync(join(work, "test", "index.test.js"), 'import { test } from "node:test";\nimport assert from "node:assert/strict";\nimport { version } from "../index.js";\ntest("version", () => assert.equal(version, 1));\n');
    writeFileSync(join(work, "PUBLISHING.md"), `# Publishing\n\nVersion pull request titled \`Version packages\`; merging it runs the \`publish\` workflow on the merge commit. First publish: a maintainer runs \`npm publish --access public\`, then \`npm trust github <package> --repo ${name}\`.\n`);
  }
  git(["init", "-q", "-b", "main"], work);
  git(["add", "-A"], work);
  git(["commit", "-q", "-m", "Initial commit"], work);
  git(["remote", "add", "origin", bare], work);
  git(["push", "-q", "origin", "main"], work);
  rmSync(work, { recursive: true, force: true });
}
writeFileSync(join(here, "state.json"), JSON.stringify(S, null, 2));
writeFileSync(join(here, "log.jsonl"), "");

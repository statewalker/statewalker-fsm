// Writes the fake world into <world> (the run's copy of fixtures/) from the stand-ins' JSON: the fake's source.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
const [work, world] = process.argv.slice(2);
const tracker = JSON.parse(fs.readFileSync(path.join(work, "processes/Followup/scripted/tracker.json"), "utf8"));
const cases = JSON.parse(fs.readFileSync(path.join(work, "processes/Lane/scripted/cases.json"), "utf8"));
const env = { ...process.env, GIT_AUTHOR_NAME: "Acme", GIT_AUTHOR_EMAIL: "dev@acme.test", GIT_COMMITTER_NAME: "Acme", GIT_COMMITTER_EMAIL: "dev@acme.test", GIT_AUTHOR_DATE: "2026-12-01T10:00:00Z", GIT_COMMITTER_DATE: "2026-12-01T10:00:00Z" };
const git = (cwd, ...a) => execFileSync("git", ["-c", "init.defaultBranch=main", ...a], { cwd, env, stdio: "pipe" }).toString().trim();
const state = { tickets: {}, issues: {}, prs: {}, npm: {}, publish: {}, notes: [] };
for (const [ref, t] of Object.entries(tracker.tickets)) state.tickets[ref] = { ...t, labels: [], comments: [{ by: "researcher", body: "Follow-ups:\n" + t.links.map((l) => `- ${l}`).join("\n") }] };
for (const [ref, i] of Object.entries(tracker.issues)) state.issues[ref] = { ref, ...i, comments: [] };
const src = {
  default: { "src/index.js": "export const version = 1;\n", "test/index.test.js": "import test from 'node:test';\nimport assert from 'node:assert';\nimport { version } from '../src/index.js';\ntest('version', () => assert.equal(version, 1));\n" },
  "acme/mini": {
    "src/sum.js": "// Sums the positive numbers of a list.\nexport function sum(xs) {\n  let s = 0;\n  for (const x of xs) if (x > 0) s += x;\n  return s;\n}\n",
    "test/sum.test.js": "import test from 'node:test';\nimport assert from 'node:assert';\nimport { sum } from '../src/sum.js';\ntest('sums positives', () => assert.equal(sum([1, 2, 3]), 6));\n",
  },
};
for (const [repo, r] of Object.entries(cases.repos)) {
  const pkg = r.packages[0];
  for (const p of r.packages) state.npm[p] = r.newPackages.includes(p) ? null : "1.0.0";
  state.publish[repo] = r.publish;
  const tmp = path.join(world, ".build", repo);
  fs.mkdirSync(tmp, { recursive: true });
  const files = {
    "package.json": JSON.stringify({ name: pkg, version: "1.0.0", type: "module", scripts: { test: "node --test" } }, null, 2) + "\n",
    "PUBLISHING.md": `# Publishing ${pkg}\n\n## Version pull request\nchangesets opens "version packages" on branch changeset-release/main; it bumps package.json and CHANGELOG.md.\n\n## Publish job\nThe \`publish\` job of .github/workflows/ci.yml runs on every push to main and publishes with npm trusted publishing (OIDC).\n\n## First publish\nA brand-new package cannot use trusted publishing: a human runs \`npm publish --access public\` from main once, then adds the trusted publisher with \`npm trust github ${pkg} --repo ${repo} --workflow ci.yml\`.\n`,
    "DEFERRED.md": `# Deferred bugs\n\n${r.deferred.map((d) => `- ${d}`).join("\n") || "None."}\n`,
    ...(src[repo] ?? src.default),
  };
  for (const [f, c] of Object.entries(files)) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.writeFileSync(path.join(tmp, f), c); }
  git(tmp, "init", "-q"); git(tmp, "add", "-A"); git(tmp, "commit", "-qm", "initial");
  git(tmp, "checkout", "-qb", "changeset-release/main");
  fs.writeFileSync(path.join(tmp, "package.json"), files["package.json"].replace('"1.0.0"', '"1.1.0"'));
  fs.writeFileSync(path.join(tmp, "CHANGELOG.md"), `# ${pkg}\n\n## 1.1.0\n\n- The follow-up fixes.\n`);
  git(tmp, "commit", "-qam", "version packages");
  const bare = path.join(world, "repos", `${repo}.git`);
  fs.mkdirSync(path.dirname(bare), { recursive: true });
  git(world, "clone", "-q", "--bare", tmp, bare);
  state.prs[`${repo}#${r.versionPr}`] = { repo, number: r.versionPr, title: "version packages", head: "changeset-release/main", state: "open", ticket: "version packages", comments: [] };
}
fs.rmSync(path.join(world, ".build"), { recursive: true, force: true });
fs.mkdirSync(path.join(world, "host"), { recursive: true });
fs.writeFileSync(path.join(world, "host/state.json"), JSON.stringify(state, null, 2));
fs.writeFileSync(path.join(world, "host/log.jsonl"), "");

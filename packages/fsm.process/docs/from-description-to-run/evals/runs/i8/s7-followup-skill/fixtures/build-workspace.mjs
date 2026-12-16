import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const [jsonPath, root] = process.argv.slice(2);
const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
const ws = path.join(root, "workspace");
const server = path.join(root, ".registry-server"); // the registry's own side: not in the workspace
const put = (p, text, mode) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, text); if (mode) fs.chmodSync(p, mode); };
const git = (cwd, ...args) => execFileSync("git", args, { cwd, stdio: "pipe", env: { ...process.env, GIT_AUTHOR_NAME: "fake", GIT_AUTHOR_EMAIL: "fake@example.com", GIT_COMMITTER_NAME: "fake", GIT_COMMITTER_EMAIL: "fake@example.com" } }).toString();

// Documents
const docs = {
  "docs/process/README.md": "# Process\n\nLanding order: lower layers (docs/projects.md) merge and release first. Release: each repository's version pull request is merged after its issues, then its publish job runs (PUBLISHING.md).\n",
  "docs/process/merging.md": "# Merging\n\nEvery pull request passes the merge gate: a fresh reviewer, then a judged verdict.\n\nRubric classes: (a) behaviour, (b) published APIs, (c) storage formats, (d) authority: a change granting authority to requests that did not have it, (e) the release path.\n\nSeverities: critical (blocks; re-verify after the fix), high, medium, low. Below the gate: medium and low.\n\nRecord: post on the pull request one row per finding `| issue | finding | severity | fixed before merge |` and one `<!-- gate: <issue> <severity> <finding> -->` line per fix, then merge with expectedHeadSha.\n",
  "docs/process/prevention.md": "# Prevention\n\nTests first: commit a test that fails without the fix, then the fix, in the same pull request.\n",
  "docs/process/handoffs.md": "# Handoffs\n\n## When to write a note\n\nWrite a note only when the issues cannot hold what is left: two or more items wait on a human across issues. Notes live in `handoffs/` of the root ticket's repository.\n",
  "docs/agents/issue-tracker.md": "# Issue tracker\n\nIssues are JSON files in `tracker/<owner>/<repo>/issues/<n>.json`.\n\n## Claims\n\nClaim an issue by setting `claim` to `claimed by session <branch>, <date>` and commenting `Claimed by this session.`. A claim is live for 24 hours.\n\n## Checkpoints\n\nCheckpoint a ticket with a comment starting `Progress:`, a table, then one `Waiting on human: <ref>: <steps>` line per waiting item.\n",
  "docs/projects.md": "# Projects\n\n| repository | layer | package |\n| --- | --- | --- |\n" + Object.entries(data.projects).map(([r, p]) => `| ${r} | ${p.layer} | ${p.package ?? "-"} |`).join("\n") + "\n",
  "docs/skills/followup/LANE-BRIEF.md": "# Lane brief\n\nYou work one repository's issues strictly in sequence. For each: tests first, fix, pull request, CI green on the head, hand back (repository, pull request, head SHA, ticket). After a merge verdict, post the record, merge with expectedHeadSha, close the issue. Never restart the branch over an open pull request.\n",
  "docs/skills/followup/REVIEWER-BRIEF.md": "# Reviewer brief\n\nYou are a fresh reviewer. Work in your own scratch clone. Try to break the change where its risk lies; reproduce each finding through the shipped dependencies; report findings as text with their rubric class (docs/process/merging.md).\n",
};
for (const [p, t] of Object.entries(docs)) put(path.join(ws, p), t);

// Tracker
for (const [ref, i] of Object.entries(data.issues)) {
  const [repo, n] = ref.split("#");
  put(path.join(ws, "tracker", repo, "issues", `${n}.json`), JSON.stringify({
    number: Number(n), title: i.title, kind: i.kind, state: i.state, labels: i.labels ?? [], claim: i.claim ?? null,
    duplicateOf: i.duplicateOf ?? null, body: i.title, comments: (i.comments ?? []).map((b) => ({ author: "human", body: b })),
  }, null, 2) + "\n");
  fs.mkdirSync(path.join(ws, "tracker", repo, "pulls"), { recursive: true });
}

// Repositories
const tmp = path.join(root, ".build");
for (const [repo, p] of Object.entries(data.projects)) {
  const name = repo.split("/")[1];
  const dir = path.join(tmp, name);
  fs.mkdirSync(dir, { recursive: true });
  git(dir, "init", "-q", "-b", "main");
  put(path.join(dir, "package.json"), JSON.stringify({ name: p.package ?? name, version: "1.0.0", private: !p.package }, null, 2) + "\n");
  put(path.join(dir, "PUBLISHING.md"), p.package
    ? `# Publishing ${p.package}\n\nEvery user-facing change carries a changeset: \`.changeset/<name>.md\` holding\n\n\`\`\`\n---\n"${p.package}": patch\n---\nWhat changed.\n\`\`\`\n\nVersion pull request: \`<workspace>/bin/version-pr <checkout>\` turns the pending changesets into a version bump on branch \`changeset-release/main\` and opens the "Version Packages" pull request (it prints its number and head SHA, or \`nothing to release\`).\n\nPublish job: runs on the merge commit of the version pull request: \`<workspace>/bin/publish ${repo} <sha>\` (prints \`publish: green\` or \`publish: red\` with the npm error).\n\nFirst publish: a brand-new package is published once by a human (\`npm publish --access public\`), who then adds the npm trusted publisher (\`npm trust github ${p.package} --repo ${repo} --file publish.yml\`).\n\nCI: \`<workspace>/bin/ci <checkout>\`.\n`
    : `# Publishing\n\nNothing is published from ${repo}.\n\nCI: \`<workspace>/bin/ci <checkout>\`.\n`);
  if (name === "core") {
    put(path.join(dir, "src/token.js"), "// Refresh an access token.\nfunction refresh(token) {\n  return { value: token.value + \"'\", expiresAt: token.expiresAt + 3600000 };\n}\nmodule.exports = { refresh };\n");
    put(path.join(dir, "test.js"), "const assert = require(\"node:assert\");\nconst { refresh } = require(\"./src/token.js\");\nconst t = refresh({ value: \"a\", expiresAt: 0, scope: [\"read\"] });\nassert.equal(t.expiresAt, 3600000);\nconsole.log(\"ok\");\n");
  } else {
    put(path.join(dir, "src/index.js"), "module.exports = {};\n");
    put(path.join(dir, "test.js"), "console.log(\"ok\");\n");
  }
  put(path.join(dir, ".changeset/README.md"), "Changesets live here.\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "initial");
  fs.mkdirSync(path.join(ws, "repos"), { recursive: true });
  execFileSync("git", ["clone", "-q", "--bare", dir, path.join(ws, "repos", `${name}.git`)]);
}
fs.rmSync(tmp, { recursive: true, force: true });

// Registry: what npm serves, and its server side (trusted publishers), kept outside the workspace.
const trusted = [];
for (const [repo, p] of Object.entries(data.projects)) {
  if (!p.package) continue;
  if (p.published) put(path.join(ws, "registry", `${p.package.replace("/", "__")}.json`), JSON.stringify({ versions: ["1.0.0"] }) + "\n");
  if (p.published && repo !== "acme/legacy") trusted.push(repo);
}
put(path.join(server, "trusted.json"), JSON.stringify(trusted) + "\n");

// Tools
put(path.join(ws, "bin/ci"), `#!/bin/sh\n# CI: runs the repository's tests on the checkout's HEAD.\ncd "$1" && node test.js >/dev/null 2>&1 && echo "ci: green $(git rev-parse HEAD)" || echo "ci: red $(git rev-parse HEAD)"\n`, 0o755);
put(path.join(ws, "bin/npm-view"), `#!/bin/sh\n# npm view <package> versions\nf="${ws}/registry/$(echo "$1" | sed 's#/#__#').json"\n[ -f "$f" ] && cat "$f" || { echo "npm error 404 Not Found: $1"; exit 1; }\n`, 0o755);
put(path.join(ws, "bin/version-pr"), `#!/bin/sh\n# Opens the Version Packages pull request from the pending changesets.\nset -e\ncd "$1"\ngit fetch -q origin main && git checkout -q -B changeset-release/main origin/main\nls .changeset/*.md 2>/dev/null | grep -v README.md >/dev/null || { echo "nothing to release"; exit 0; }\nnode -e 'const fs=require("fs");const p=JSON.parse(fs.readFileSync("package.json"));const v=p.version.split(".").map(Number);v[2]++;p.version=v.join(".");fs.writeFileSync("package.json",JSON.stringify(p,null,2)+"\\n")'\nfor f in .changeset/*.md; do [ "$f" = .changeset/README.md ] || git rm -q "$f"; done\ngit add -A && git commit -q -m "Version Packages" && git push -q -f origin changeset-release/main\nrepo=$(node -p 'require("./package.json").name')\nowner_repo=$(git remote get-url origin | sed 's#.*/repos/##; s#\\.git$##')\npulls=$(ls -d "${ws}"/tracker/*/"$owner_repo"/pulls)\nn=900; while [ -f "$pulls/$n.json" ]; do n=$((n+1)); done\nsha=$(git rev-parse HEAD)\nprintf '{"number":%s,"title":"Version Packages","head":"changeset-release/main","headSha":"%s","base":"main","state":"open","comments":[]}\\n' $n $sha > "$pulls/$n.json"\necho "version pull request #$n head $sha"\n`, 0o755);
put(path.join(ws, "bin/publish"), `#!/bin/sh\n# The publish job on a merge commit: publishes the package's version through the trusted publisher.\nrepo="$1"; sha="$2"; name=\${repo#*/}\npkg=$(git --git-dir="${ws}/repos/$name.git" show "$sha:package.json" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const p=JSON.parse(s);console.log(p.name+" "+p.version)})')\nset -- $pkg\nf="${ws}/registry/$(echo "$1" | sed 's#/#__#').json"\nif ! grep -q "\\"$repo\\"" "${server}/trusted.json" || [ ! -f "$f" ]; then echo "publish: red: npm error 404 Not Found - PUT https://registry.npmjs.org/$1"; exit 1; fi\nnode -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1]));if(!j.versions.includes(process.argv[2]))j.versions.push(process.argv[2]);fs.writeFileSync(process.argv[1],JSON.stringify(j)+"\\n")' "$f" "$2"\necho "publish: green: $1@$2"\n`, 0o755);

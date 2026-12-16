# Builds the fake tracker (GitHub + npm) from processes/Followup/scripted/tracker.json, in this fresh copy.
set -e
node - "$WORK/processes/Followup/scripted/tracker.json" "$(pwd)/tracker" <<'JS'
const fs = require("fs"), path = require("path"), { execSync } = require("child_process");
const [src, out] = process.argv.slice(2);
const t = JSON.parse(fs.readFileSync(src, "utf8"));
const w = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
const sh = (cmd, cwd) => execSync(cmd, { cwd, stdio: "ignore" });
w(`${out}/README.md`, `# Fake tracker (stands for GitHub and npm)

- \`<owner>/<repo>/repo.json\`: layer and packages ({ name, version, published, trustedPublisher }).
- \`<owner>/<repo>/issues/<n>.json\`: { number, title, kind, state ("open" | "closed"), labels, duplicateOf?, body, comments: [{ author, at, body }] }.
  Comment: append to \`comments\`. Label: append to \`labels\`. Close: set \`state\` to "closed".
- \`<owner>/<repo>/remote\`: the repository (git, branch main). Clone it, push branches to it (\`git push origin <branch>\`).
- \`<owner>/<repo>/pulls/<n>.json\`: a pull request: { number, title, issue, branch, headSha, state ("open" | "merged"), ci ("green" | "red"), comments, mergeSha? }.
  Open one by writing this file (number: 100 + the issue number; a version pull request: 900).
  CI: run \`sh ci.sh\` in a checkout of the head; record "green" when it exits 0.
  Merge with expectedHeadSha: check \`headSha\` equals the branch head in the remote, then in \`remote\`: \`git merge --squash <branch> && git commit -m "<title> (#<n>)"\`; set \`state\` "merged" and \`mergeSha\`.
- The \`publish\` job: \`sh publish.sh <owner/repo>\` (after merging the version pull request). It publishes each package of the repository's package.json to \`npm/\`, or prints \`404\` when npm has no trusted publisher for it.
- \`npm view <package>\`: \`cat npm/<package with / as __>.json\`.
`);
for (const [repo, r] of Object.entries(t.repos)) {
  w(`${out}/${repo}/repo.json`, JSON.stringify(r, null, 2));
  const rem = `${out}/${repo}/remote`;
  const pkg = r.packages[0];
  w(`${rem}/package.json`, JSON.stringify({ name: pkg?.name ?? repo, version: pkg?.version ?? "0.0.0", private: !pkg }, null, 2) + "\n");
  w(`${rem}/src/index.js`, "module.exports.ok = () => true;\n");
  w(`${rem}/test/index.test.js`, "const assert = require('assert'); assert.ok(require('../src/index.js').ok()); console.log('ok');\n");
  w(`${rem}/ci.sh`, "set -e\nfor f in test/*.test.js; do node \"$f\"; done\n");
  w(`${rem}/PUBLISHING.md`, `# Publishing\nchangesets opens "version packages"; merging it runs the publish job.${pkg && !pkg.published ? "\nFirst publish: a human runs npm publish once and adds the trusted publisher." : ""}\n`);
  sh("git init -q -b main && git -c user.email=fake@example.com -c user.name=fake add -A && git -c user.email=fake@example.com -c user.name=fake commit -qm init && git config receive.denyCurrentBranch updateInstead", rem);
  for (const p of r.packages) if (p.published) w(`${out}/npm/${p.name.replace("/", "__")}.json`, JSON.stringify({ name: p.name, versions: [p.version] }, null, 2));
}
for (const [ref, i] of Object.entries(t.issues)) {
  const [repo, n] = ref.split("#");
  const comments = i.claim ? [{ author: "lane-42", at: "2026-12-16T08:00:00Z", body: i.claim }] : [];
  w(`${out}/${repo}/issues/${n}.json`, JSON.stringify({ number: +n, title: i.title, kind: i.kind, state: i.state, labels: i.labels ?? [], duplicateOf: i.duplicateOf, body: i.body ?? "", comments }, null, 2));
}
for (const [ref, root] of Object.entries(t.roots)) {
  const [repo, n] = ref.split("#");
  w(`${out}/${repo}/issues/${n}.json`, JSON.stringify({ number: +n, title: root.title, kind: "research", state: "open", labels: root.labels, body: "", comments: root.links.map((l) => ({ author: "researcher", at: "2026-12-15T10:00:00Z", body: `Follow-up: ${l}` })) }, null, 2));
}
const trusted = Object.fromEntries(Object.values(t.repos).flatMap((r) => r.packages.map((p) => [p.name, p.trustedPublisher])));
w(`${out}/publish.sh`, `set -e
here=$(cd "$(dirname "$0")" && pwd); repo="$1"
name=$(node -p "require('$here/'+process.argv[1]+'/remote/package.json').name" "$repo")
version=$(node -p "require('$here/'+process.argv[1]+'/remote/package.json').version" "$repo")
trusted='${JSON.stringify(trusted)}'
ok=$(node -p "JSON.parse(process.argv[1])[process.argv[2]] ? 'yes' : 'no'" "$trusted" "$name")
[ "$ok" = yes ] || { echo "404 Not Found - PUT https://registry.npmjs.org/$name"; exit 1; }
f="$here/npm/$(echo "$name" | sed 's#/#__#').json"
node -e "const fs=require('fs');const f=process.argv[1];const j=fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):{name:process.argv[2],versions:[]};j.versions.push(process.argv[3]);fs.writeFileSync(f,JSON.stringify(j,null,2))" "$f" "$name" "$version"
echo "published $name@$version"
`);
JS
mkdir -p workspace

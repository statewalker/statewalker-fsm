#!/bin/sh
# Builds the fake host in this copy: the tracker (host/state.json) from the stand-ins' source
# (processes/Followup/scripted/tracker.json), the bare repository acme/core, and the registry.
set -e
here=$(pwd)
node - "$WORK/processes/Followup/scripted/tracker.json" "$WORK/processes/Lane/scripted/lane.json" > host/state.json <<'JS'
const fs = require("fs");
const t = JSON.parse(fs.readFileSync(process.argv[2], "utf8")), l = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const repos = {};
const R = (r) => (repos[r] ??= { issues: {}, pulls: {}, runs: [], next: 1 });
let clock = 0;
const at = () => new Date(Date.UTC(2025, 11, 1, 0, clock++)).toISOString();
for (const [ref, i] of Object.entries(t.issues)) {
  const [repo, n] = ref.split("#");
  const comments = [];
  if (i.claim) comments.push({ author: "other-42", body: "Claimed by other-42", at: at() });
  if (i.duplicateOf) comments.push({ author: "triage-bot", body: `Duplicate of ${i.duplicateOf}`, at: at() });
  R(repo).issues[n] = { title: i.title, body: i.body ?? `${i.title}.`, state: i.state, labels: [i.kind === "bug" ? "bug" : "enhancement"], comments };
}
for (const [ref, rt] of Object.entries(t.rootTickets)) {
  const [repo, n] = ref.split("#");
  R(repo).issues[n] = { title: rt.title, body: "Tracking ticket. Follow-ups are linked below.", state: "open", labels: rt.wayfinder ? ["wayfinder"] : ["research"],
    comments: rt.links.map((x) => ({ author: "reviewer", body: `Follow-up filed: ${x}`, at: at() })) };
}
for (const [repo, r] of Object.entries(l.repos)) for (const d of r.deferred ?? []) {
  const m = /^(\S+)#(\d+) (.*)$/.exec(d);
  if (m) R(m[1]).issues[m[2]] = { title: m[3].replace(/ \(deferred\)$/, ""), body: "Deferred from an earlier review.", state: "open", labels: ["bug", "deferred"], comments: [] };
}
for (const r of Object.values(repos)) r.next = Math.max(0, ...Object.keys(r.issues).map(Number)) + 1;
const publish = {};
for (const [repo, r] of Object.entries(l.repos)) if (r.packages) publish[repo] = { mode: r.publish, name: Object.keys(r.packages)[0] };
console.log(JSON.stringify({ repos, publish, clock: 0 }, null, 2));
JS
echo '{ "@acme/core": ["1.2.0", "1.3.0"], "@acme/app": ["2.0.0"], "@acme/legacy": ["3.0.0"] }' > host/npm.json
: > host/log.jsonl
mkdir -p host/repos/acme
git init -q --bare -b main host/repos/acme/core.git
w=$(mktemp -d)
cp -r src/acme-core/. "$w"
(cd "$w" && git init -q -b main && git add -A \
  && GIT_AUTHOR_DATE="2025-11-01T10:00:00Z" GIT_COMMITTER_DATE="2025-11-01T10:00:00Z" \
     git -c user.name=acme -c user.email=dev@acme.invalid commit -q -m "core: token cache" \
  && git push -q "$here/host/repos/acme/core.git" main)
rm -rf "$w"

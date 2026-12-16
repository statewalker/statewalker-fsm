# Builds the fake tracker and the remotes from processes/Followup/scripted/tracker.json (runs in the fresh copy, $WORK set).
node -e '
const fs = require("fs"); const t = require(process.argv[1]);
for (const [ref, issue] of Object.entries(t.issues)) {
  const [repo, n] = ref.split("#"); fs.mkdirSync(`tracker/${repo}/pulls`, { recursive: true });
  fs.writeFileSync(`tracker/${repo}/${n}.json`, JSON.stringify({ number: Number(n), comments: [], labels: [], ...issue }, null, 2));
}
for (const p of t.projects) {
  if (!p.remote) continue; const d = `remotes/${p.repo.replace("/", "-")}`; fs.mkdirSync(d, { recursive: true });
  const r = p.release;
  fs.writeFileSync(`${d}/PUBLISHING.md`, `# Publishing\nVersion PR: ${r.versionPr}\nPublish job: ${r.publishJob}\nFirst publish: ${r.firstPublish}\nNew packages: ${r.newPackages.join(", ") || "none"}\ntrusted-publisher: ${r.trustedPublisher ? "yes" : "no"}\n`);
  fs.writeFileSync(`${d}/ci.sh`, "echo ok\n");
  fs.writeFileSync(`${d}/DEFERRED.md`, p.deferredBugs.map((b) => `- ${b}`).join("\n") + "\n");
}' "$WORK/processes/Followup/scripted/tracker.json"
for d in remotes/*; do (cd "$d" && git init -q -b main && git add -A && git -c user.email=t@t -c user.name=t commit -qm init); done

# Builds the fake host from the stand-ins' JSON copy (processes/Followup/scripted/tracker.json), so both read the same tracker:
# .server/state.json (issues, pull requests, runs, npm), the bare origins under origins/, and docs/projects.md.
set -e
node - "$WORK/processes/Followup/scripted/tracker.json" <<'JS'
const fs = require("fs");
const t = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const repos = {};
const repo = (r) => (repos[r] ??= { issues: {}, prs: [], runs: [], ci: {}, next: 0, trustedPublisher: r !== "acme/net" });
for (const [ref, it] of Object.entries(t.issues)) {
  const [r, n] = ref.split("#");
  const comments = (it.comments ?? []).map((c, i) => ({ id: `IC_${n}_${i}`, author: c.author, body: c.body, createdAt: "2026-12-01T10:00:00Z", url: `https://github.com/${r}/issues/${n}#issuecomment-${n}${i}` }));
  repo(r).issues[n] = { number: Number(n), title: it.title, body: it.body, state: it.state.toUpperCase(), labels: it.labels, comments, locked: Boolean(it.locked), author: "lead" };
  repo(r).next = Math.max(repo(r).next, Number(n));
}
for (const r of Object.keys(t.repos)) repo(r);
const npm = {};
for (const [r, x] of Object.entries(t.repos)) for (const p of x.packages) if (p.published) npm[p.name] = ["1.0.0"];
fs.writeFileSync(".server/state.json", JSON.stringify({ repos, npm, clock: 0 }, null, 2));
const rows = Object.entries(t.projects).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0])).map(([r, l]) => `| ${r} | ${l} |`);
fs.writeFileSync("project/docs/projects.md", `# Projects\n\nLower layers merge and release first.\n\n| repository | layer |\n| --- | --- |\n${rows.join("\n")}\n`);
JS
: > .server/log.jsonl
export GIT_AUTHOR_NAME=lead GIT_AUTHOR_EMAIL=lead@example.invalid GIT_COMMITTER_NAME=lead GIT_COMMITTER_EMAIL=lead@example.invalid
export GIT_AUTHOR_DATE="2026-12-01T09:00:00Z" GIT_COMMITTER_DATE="2026-12-01T09:00:00Z"
here=$(pwd)
for name in acme-demo acme-root; do
  owner=${name%%-*}; repo=${name#*-}
  mkdir -p "origins/$owner"
  git init -q --bare -b main "origins/$owner/$repo.git"
  tmp=$(mktemp -d)
  cp -r ".server/seed/$name/." "$tmp/"
  (cd "$tmp" && git init -q -b main && git add -A && git commit -q -m "Initial commit" && git -c push.negotiate=false push -q "$here/origins/$owner/$repo.git" main)
  rm -rf "$tmp"
done

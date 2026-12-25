# Builds the fake tracker and repository in a fresh copy of fixtures/ ($WORK: the work folder).
set -e
mkdir -p tracker .server
node -e '
const fs = require("fs");
const t = require(process.env.WORK + "/processes/Triage/scripted/tracker.json");
fs.writeFileSync("tracker/items.json", JSON.stringify({ config: t.config, items: t.items }, null, 2));
const reject = Object.entries(t.judgments).filter(([, j]) => j.rejectLabel).map(([n]) => n);
fs.writeFileSync(".server/reject-label", reject.join("\n") + "\n");
'
: > tracker/log.jsonl
chmod +x bin/tracker
cd repo
git init -q -b main
git -c user.name=fake -c user.email=fake@example.invalid add -A
GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z \
  git -c user.name=fake -c user.email=fake@example.invalid commit -q -m "Initial project"

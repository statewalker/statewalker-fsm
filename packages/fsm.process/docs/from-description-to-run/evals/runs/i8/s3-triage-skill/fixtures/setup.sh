# Builds the fakes in the run's fresh copy of fixtures/: the tracker from the stand-ins' JSON
# (processes/Triage/scripted/tracker.json, so the two cannot drift) and the repository as git.
set -e
node -e '
const fs = require("fs");
const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.mkdirSync("tracker/items", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2) + "\n");
for (const it of t.items) fs.writeFileSync(`tracker/items/${it.id}.json`, JSON.stringify(it, null, 2) + "\n");
' "$WORK/processes/Triage/scripted/tracker.json"
mv repo-src repo
cd repo
git init -q -b main
git -c user.name=fixture -c user.email=fixture@example.invalid add -A
git -c user.name=fixture -c user.email=fixture@example.invalid commit -q -m "invoicer"

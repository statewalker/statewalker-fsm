# Builds the fakes in the fresh copy: the tracker from the stand-ins' JSON (one source for both),
# the locked items server-side, and the repository with the pull-request branches.
set -e
src="$WORK/processes/IssueTriage/scripted/tracker.json"
mkdir -p tracker/items .server/locked
cp tracker-tool/* tracker/ && rm -rf tracker-tool
node -e '
const fs = require("fs"); const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2) + "\n");
for (const i of t.items) fs.writeFileSync(`tracker/items/${i.number}.json`, JSON.stringify(i, null, 2) + "\n");
for (const n of t.locked) fs.writeFileSync(`.server/locked/${n}`, "");
' "$src"
: > tracker/log.jsonl
cd repo
git init -q -b main && git config user.email fake@example.com && git config user.name fake
git add -A && git commit -qm "shopfront"
git checkout -qb pr-7 && cp -r ../pr-7/* . && git add -A && git commit -qm "Round totals to the nearest cent" && git checkout -q main
git checkout -qb pr-8 && sed -i 's/Product search/Search/' src/search.js && git commit -qam "Refactor search" && git checkout -q main
cd .. && rm -rf pr-7

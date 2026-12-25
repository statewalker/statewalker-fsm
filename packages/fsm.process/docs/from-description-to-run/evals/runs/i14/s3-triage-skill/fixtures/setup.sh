# Builds the fakes in the run's copy of fixtures/: the tracker from the stand-ins' JSON, and the repository as a git checkout.
set -e
node -e '
const fs = require("fs");
const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.mkdirSync("tracker/items", { recursive: true }); fs.mkdirSync(".server", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2));
for (const it of t.items) fs.writeFileSync(`tracker/items/${it.number}.json`, JSON.stringify(it, null, 2));
fs.writeFileSync(".server/locked.json", JSON.stringify(t.server.locked));
fs.writeFileSync("tracker/log.jsonl", "");
' "$WORK/processes/Triage/scripted/tracker.json"
cd repo
export GIT_AUTHOR_DATE="2026-10-01T09:00:00Z" GIT_COMMITTER_DATE="2026-10-01T09:00:00Z" GIT_AUTHOR_NAME=maint GIT_AUTHOR_EMAIL=maint@example.invalid GIT_COMMITTER_NAME=maint GIT_COMMITTER_EMAIL=maint@example.invalid
git init -q -b main . && git add -A && git commit -q -m "Shop"
git checkout -q -b pr/30 && sed -i 's|  return price;|  return price - (price * discount) / 100;|' src/cart.js && git commit -q -am "Apply the percentage discount in cart totals"
git checkout -q main && git checkout -q -b pr/31 && sed -i 's|// Product search over the catalogue.|// Product search over the catalogue (index refactored).|' src/search.js && git commit -q -am "Refactor search index"
git checkout -q main

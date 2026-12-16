# Builds the fakes in the run's copy of fixtures/: the tracker's items from the stand-ins' JSON, and the
# repository as git (main, plus the PR branches pr/7 and pr/9).
set -e
node -e '
const fs = require("fs"); const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.mkdirSync("tracker/items", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2) + "\n");
for (const it of t.items) fs.writeFileSync(`tracker/items/${it.number}.json`, JSON.stringify(it, null, 2) + "\n");
fs.writeFileSync("repo/GLOSSARY.md", t.glossary);
' "$WORK/processes/IssueTriage/scripted/tracker.json"
: > tracker/log.jsonl
cd repo
git init -q -b main && git config user.email triage@example.invalid && git config user.name fixture
git add -A && git commit -qm "reports: export, paginate, total"
git checkout -qb pr/7
cat > src/paginate.js <<'JS'
// Page n (from 1) of size items.
export function paginate(items, n, size) {
  return items.slice((n - 1) * size, n * size);
}
JS
git commit -qam "Fix off-by-one in pagination"
git checkout -q main && git checkout -qb pr/9 && echo "// refactor" >> src/export/report.js && git commit -qam "Refactor the exporter" && git checkout -q main

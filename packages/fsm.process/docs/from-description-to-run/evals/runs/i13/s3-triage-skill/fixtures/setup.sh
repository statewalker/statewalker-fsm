# Builds the fakes in the run's copy of fixtures/: the tracker from the stand-ins' JSON, the repository from repo-src/.
set -e
mkdir -p tracker && node -e 'const d=require(process.argv[1]);require("fs").writeFileSync("tracker/issues.json",JSON.stringify({collaborators:d.collaborators,items:d.items},null,2))' "$WORK/processes/Triage/scripted/tracker.json"
: > tracker/log.jsonl
rm -rf repo && cp -r repo-src repo && cd repo
git init -q -b main && git config user.email triage@example.com && git config user.name triage
git add -A && git commit -qm "Initial export module"
git checkout -qb pr-7
sed -i 's|const cell = (v) => String(v);|const cell = (v) => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, "\\"\\"")}"` : String(v));|' src/export.js
cat >> test/export.test.js <<'T'
assert.strictEqual(toCSV([{ a: "x,y" }, { a: 1 }]).split("\n")[1], '"x,y"');
console.log("quoting: ok");
T
git commit -qam "Quote CSV fields that contain commas"
git checkout -q main && git checkout -qb pr-8
printf '\nexport.toXML = (rows) => "<rows>" + rows.map((r) => "<row/>").join("") + "</rows>";\n' >> src/export.js
git commit -qam "Add XML export"
git checkout -q main

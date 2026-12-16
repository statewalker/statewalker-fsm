# Builds the fake repository and tracker in this fresh copy from the stand-ins' own JSON.
set -e
node -e '
const fs = require("fs"), path = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
for (const [p, t] of Object.entries(fake.repo)) { fs.mkdirSync(path.dirname("repo/" + p), { recursive: true }); fs.writeFileSync("repo/" + p, t); }
fs.mkdirSync(".server", { recursive: true });
fs.writeFileSync(".server/issues.json", JSON.stringify({ next: fake.nextIssue, issues: fake.issues.map((i) => ({ ...i, blockedBy: [], parent: null })) }, null, 2));
' "$WORK/processes/ToTickets/scripted/fake.json"
chmod +x tracker/tracker
: > tracker/log.jsonl

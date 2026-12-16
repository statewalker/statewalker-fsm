# Builds the fakes in the run's fresh copy of fixtures/ from the stand-ins' JSON (one source).
set -e
node -e '
const fs = require("fs"), path = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
for (const [p, text] of Object.entries(fake.repo)) {
  fs.mkdirSync(path.dirname(path.join("repo", p)), { recursive: true });
  fs.writeFileSync(path.join("repo", p), text);
}
const issues = Object.entries(fake.issues).map(([n, i]) => ({ number: Number(n), ...i, labels: [], state: "open", parent: null, blockedBy: [] }));
fs.mkdirSync("tracker/data", { recursive: true });
fs.writeFileSync("tracker/data/issues.json", JSON.stringify(issues, null, 2));
fs.writeFileSync("tracker/log.jsonl", "");
' "$WORK/processes/ToTickets/scripted/fake.json"
cd repo && git init -q -b main && git add -A && git -c user.name=fake -c user.email=fake@example.com commit -qm "Ledgerly"

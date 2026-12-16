# Builds the fakes from processes/ToTickets/scripted/fake.json (the stand-ins' copy), so the two cannot drift.
node -e '
const fs = require("fs"), path = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
for (const [p, c] of Object.entries(fake.repo)) { fs.mkdirSync(path.dirname("repo/" + p), { recursive: true }); fs.writeFileSync("repo/" + p, c); }
fs.mkdirSync("tracker/issues", { recursive: true });
for (const i of fake.issues) fs.writeFileSync(`tracker/issues/${i.number}.json`, JSON.stringify(i, null, 2) + "\n");
' "$WORK/processes/ToTickets/scripted/fake.json"
chmod +x tracker/tracker.sh

# Builds the fake tracker's data from the stand-ins' copy, so the two cannot drift.
node -e '
const t = require(process.argv[1]);
const issues = Object.fromEntries(Object.entries(t.issues).map(([ref, i]) => [ref, { ref, title: i.title, state: i.state, labels: i.labels, body: i.body, comments: i.comments ?? [] }]));
require("fs").writeFileSync("tracker/issues.json", JSON.stringify(issues, null, 2));
' "$WORK/processes/Followup/scripted/tracker.json"
: > tracker/log.jsonl

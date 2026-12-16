# Writes the tracker and repo fakes from the JSON the stand-ins import, so the two cannot drift.
node -e '
const fs = require("fs"), path = require("path");
const f = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const put = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
for (const [name, t] of Object.entries(f.trackers)) {
  put(`${name}/config.json`, JSON.stringify(t.config, null, 2) + "\n");
  for (const i of t.issues) put(`${name}/issues/${i.number}.json`, JSON.stringify(i, null, 2) + "\n");
}
for (const [p, c] of Object.entries(f.repo)) put(`repo/${p}`, c);
' "$WORK/processes/Triage/scripted/fixtures.json"

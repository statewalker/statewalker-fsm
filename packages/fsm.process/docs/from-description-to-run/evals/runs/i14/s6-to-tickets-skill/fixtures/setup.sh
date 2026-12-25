# Builds the fakes from the stand-ins' copy (processes/ToTickets/scripted/fake.json).
node -e '
const fs = require("fs"), p = require("path");
const fake = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const put = (f, c) => { fs.mkdirSync(p.dirname(f), { recursive: true }); fs.writeFileSync(f, c); };
for (const [f, c] of Object.entries(fake.repo)) put(p.join("repo", f), c);
for (const [name, t] of Object.entries(fake.trackers)) {
  put(p.join("trackers", name, "tracker.json"), JSON.stringify(t.info) + "\n");
  put(p.join("trackers", name, "issues.json"), JSON.stringify(t.issues, null, 2) + "\n");
  put(p.join("trackers", name, "log.jsonl"), "");
}
for (const [name, s] of Object.entries(fake.server)) put(p.join(".server", name + ".json"), JSON.stringify(s) + "\n");
' "$WORK/processes/ToTickets/scripted/fake.json"
chmod +x bin/tracker

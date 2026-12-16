# Builds the fake tracker from the stand-ins' copy, and makes repo/ a git repository.
# Runs in the fresh copy of fixtures/ for each run, with $WORK set to the work folder.
node -e '
const fs = require("fs");
const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
for (const [dir, config] of [["tracker", t.config], ["tracker-unmapped", { ...t.config, labels: undefined }]]) {
  fs.mkdirSync(dir + "/issues", { recursive: true });
  fs.writeFileSync(dir + "/config.json", JSON.stringify(config, null, 2) + "\n");
  for (const i of t.issues) fs.writeFileSync(dir + "/issues/" + i.number + ".json", JSON.stringify(i, null, 2) + "\n");
}
' "$WORK/processes/Triage/scripted/tracker.json"
cd repo && git init -q && git add -A && git -c user.name=fixture -c user.email=fixture@example.invalid commit -qm "fixture" && cd ..

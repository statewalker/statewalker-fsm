# Builds the fake tracker and the fake repository from the stand-in's JSON copy (one source).
node -e '
const fs = require("fs"), path = require("path");
const data = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.mkdirSync("tracker/items", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(data.config, null, 2) + "\n");
for (const it of data.items) fs.writeFileSync(`tracker/items/${it.number}.json`, JSON.stringify(it, null, 2) + "\n");
for (const [p, text] of Object.entries(data.repo)) { fs.mkdirSync(path.dirname(path.join("repo", p)), { recursive: true }); fs.writeFileSync(path.join("repo", p), text); }
' "$WORK/processes/Triage/scripted/tracker.json"
cd repo && git init -q && git add -A && git -c user.email=t@example.com -c user.name=t commit -qm "tags 2.4" && cd ..

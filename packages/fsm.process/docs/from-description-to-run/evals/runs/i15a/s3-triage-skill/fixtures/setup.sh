# Builds the fake tracker from the stand-ins' copy (processes/IssueTriage/scripted/tracker.json).
set -e
node -e '
const fs = require("fs");
const t = require(process.env.WORK + "/processes/IssueTriage/scripted/tracker.json");
fs.mkdirSync("tracker/items", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 1) + "\n");
for (const i of t.items) fs.writeFileSync(`tracker/items/${i.number}.json`, JSON.stringify(i, null, 1) + "\n");
fs.mkdirSync(".server", { recursive: true });
fs.writeFileSync(".server/server.json", JSON.stringify(t.server) + "\n");
'
: > tracker/log.jsonl
chmod +x bin/tracker

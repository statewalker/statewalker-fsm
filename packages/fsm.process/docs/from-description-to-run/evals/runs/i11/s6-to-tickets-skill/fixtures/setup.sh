# Builds the fakes in the fresh copy (cwd), from the stand-ins' JSON so the two cannot drift.
set -e
S="$WORK/processes/ToTickets/scripted"
node -e '
const fs = require("fs"), path = require("path");
const repo = require(process.argv[1]), tr = require(process.argv[2]);
for (const [p, text] of Object.entries(repo.files)) { fs.mkdirSync(path.dirname("repo/" + p), { recursive: true }); fs.writeFileSync("repo/" + p, text); }
fs.writeFileSync("tracker/issues.json", JSON.stringify(tr.issues, null, 2));
fs.writeFileSync("tracker/log.jsonl", "");
fs.mkdirSync(".server", { recursive: true });
fs.writeFileSync(".server/refuse.json", JSON.stringify({ titles: tr.refuseTitles, reason: tr.refuseReason }));
' "$S/repo.json" "$S/tracker.json"
cd repo && git init -q -b main && git -c user.name=dev -c user.email=dev@example.com add -A && git -c user.name=dev -c user.email=dev@example.com commit -qm "Shopfront" && cd ..
chmod +x tracker/tracker.sh

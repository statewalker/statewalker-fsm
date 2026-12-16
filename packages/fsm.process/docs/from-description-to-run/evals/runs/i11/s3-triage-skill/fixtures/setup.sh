# Builds the fakes in the fresh copy: the tracker's items from the stand-ins' JSON, and the git repository.
set -e
node -e '
const fs = require("fs"); const t = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
fs.mkdirSync("tracker/items", { recursive: true }); fs.mkdirSync(".server", { recursive: true });
for (const it of t.items) fs.writeFileSync(`tracker/items/${it.number}.json`, JSON.stringify(it, null, 2));
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2));
fs.writeFileSync(".server/locked.json", JSON.stringify(t.locked));
fs.writeFileSync("tracker/log.jsonl", "");
' "$WORK/processes/Triage/scripted/tracker.json"
cd repo
git init -q -b main . && git -c user.name=fake -c user.email=fake@example.com add -A && git -c user.name=fake -c user.email=fake@example.com commit -qm "initial"
git checkout -q -b pr-47
cp ../pr-47/dates.mjs src/dates.mjs && cp ../pr-47/dates-tz.test.mjs test/dates-tz.test.mjs
git -c user.name=frank -c user.email=frank@example.com add -A && git -c user.name=frank -c user.email=frank@example.com commit -qm "Fix dayLabel east of UTC"
git checkout -q main
echo "fakes ready"

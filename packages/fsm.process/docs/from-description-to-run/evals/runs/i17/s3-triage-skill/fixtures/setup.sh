# Builds the fake tracker's state from the stand-ins' JSON copy (one source for both), and makes the codebase a git repository.
mkdir -p .server
node -e '
const t = require(process.argv[1]);
const repos = {};
for (const [name, switches] of Object.entries(t.switches)) repos[name] = { switches, items: JSON.parse(JSON.stringify(t.items)), nextComment: 1001 };
require("fs").writeFileSync(".server/state.json", JSON.stringify({ repos }, null, 1));
' "$WORK/processes/Triage/scripted/tracker.json"
: > .server/log.jsonl
chmod +x bin/gh
(cd repos/shop && git init -q && git add -A && GIT_AUTHOR_DATE=2026-10-01T00:00:00Z GIT_COMMITTER_DATE=2026-10-01T00:00:00Z git -c user.name=shop -c user.email=shop@example.invalid commit -q -m "shop" )

# Builds the fakes from the stand-ins' copy (processes/ToTickets/scripted/world.json): specs, a tracker, a codebase.
node -e '
const fs = require("fs"), p = require("path");
const w = require(process.argv[1]);
const put = (f, t) => { fs.mkdirSync(p.dirname(f), { recursive: true }); fs.writeFileSync(f, t); };
for (const [k, v] of Object.entries(w.specs)) put(p.join("specs", k), v);
for (const [k, v] of Object.entries(w.repo)) put(p.join("repo", k), v);
put("tracker/issues.json", JSON.stringify({ nextId: w.tracker.nextId, issues: w.tracker.issues.map((i) => ({ ...i, blockedBy: [], parent: null })) }, null, 2));
put("tracker/log.jsonl", "");
' "$WORK/processes/ToTickets/scripted/world.json"

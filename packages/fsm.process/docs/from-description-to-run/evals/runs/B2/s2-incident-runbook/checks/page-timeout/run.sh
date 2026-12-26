#!/usr/bin/env bash
# Runs the page's timeout, which no path of the library can wait for (15 minutes), in a copy of the library.
#   bash checks/page-timeout/run.sh <the skill's scripts/check.sh>
# The copy (.home/page-timeout) differs from processes/ in one value: the two pages' deadline, 15m, becomes 2s.
# It stops when the chart no longer holds exactly these two deadlines of 15m.
set -eu
check=$1; here=$(cd "$(dirname "$0")" && pwd); work=$(cd "$here/../.." && pwd); copy="$work/.home/page-timeout"
rm -rf "$copy"; mkdir -p "$copy"
cp -r "$work/processes" "$work/fixtures" "$work/MAPPING.md" "$here/paths" "$copy/"
node -e '
const fs = require("fs"), f = process.argv[1], chart = JSON.parse(fs.readFileSync(f, "utf8")), seen = [];
for (const s of chart.states) for (const a of Object.values(s.asks ?? {})) if (a.deadline !== undefined) { seen.push(`${s.key} ${a.deadline}`); a.deadline = "2s"; }
if (seen.join(", ") !== "PageOnCall 15m, PageBackup 15m") { console.error(`FAIL: the deadlines are ${seen.join(", ") || "none"}, not 15m on PageOnCall and PageBackup`); process.exit(1); }
fs.writeFileSync(f, JSON.stringify(chart, null, 2));
' "$copy/processes/Incident/process.fsm.json"
CHECK_LIMIT=${CHECK_LIMIT:-40} CHECK_JOBS=2 bash "$check" "$copy"

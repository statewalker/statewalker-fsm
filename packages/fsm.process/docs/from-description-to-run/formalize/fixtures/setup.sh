# Builds the fake sources from the stand-ins' JSON copy, so the real agent and the stand-in read the same texts.
mkdir -p sources target
node -e 'const fs=require("fs");const s=require(process.argv[1]);for(const[n,t]of Object.entries(s))fs.writeFileSync(`sources/${n}`,t)' "$WORK/processes/Formalize/scripted/sources.json"
# The stand-in player copied into lib/player.json must be the skill's scripts/standins.ts: when it differs,
# player-stale.txt says so (the path formalized fails). (Before fz6's hierarchy change this also compared the context
# constants the spawning handlers copied from the chart; the engine now gives a child's agents the spawning state.)
node -e 'const fs=require("fs");const [w]=process.argv.slice(1);
const skill=`${w}/../../../../../.claude/skills/fsm-process-from-description/scripts/standins.ts`;
if(fs.existsSync(skill)&&require(`${w}/processes/Formalize/lib/player.json`).text!==fs.readFileSync(skill,"utf8"))fs.writeFileSync("player-stale.txt","lib/player.json differs from the skill scripts/standins.ts\n")' "$WORK"
# fz8: the Detail child's checks are a copy of Formalize's lib/checks.ts (a process imports only its own files): when
# they differ, checks-stale.txt says so (the path formalized fails).
cmp -s "$WORK/processes/Formalize/lib/checks.ts" "$WORK/processes/Detail/lib/checks.ts" || echo "Detail/lib/checks.ts differs from Formalize/lib/checks.ts" > checks-stale.txt
# v1 final: check.sh's stop for a run that waits on nothing, on a tiny library (waits/: one table leaf whose rule never
# holds, no form, no job, no timer), run for the path waits-nothing only (its home's name), outside this world so the
# trace keeps only the summary: fixtures/waits-summary.txt holds check.sh's NOT ENDED line and inspect's lines.
# CHECK_LAYERS=0: the layers would stop it first (the rule that never holds is a NO CASE of layer 2), which is not what
# this path tests.
if [ "$(basename "$(dirname "$PWD")")" = waits-nothing ]; then
  cp -r waits ../waits-lib && rm -rf ../waits-lib/.home ../waits-lib/logs
  CHECK_LAYERS=0 FSM_CLI="$WORK/../../../scripts/cli.mjs" CHECK_LIMIT=60 bash "$WORK/../../../../../.claude/skills/fsm-process-from-description/scripts/check.sh" ../waits-lib > /dev/null 2>&1
  cp ../waits-lib/logs/check/summary.txt waits-summary.txt
fi

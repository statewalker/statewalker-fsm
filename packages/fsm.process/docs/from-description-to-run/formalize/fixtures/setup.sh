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

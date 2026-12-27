#!/usr/bin/env bash
# stats.sh <tag>: per scenario, paths kept, PASS, failing, speculative dropped, replay dropped
S=/tmp/claude-0/s/844160452701/scratchpad/p2
for d in $S/$1/s*/; do s=$(basename $d); echo "$s paths=$(ls $d/paths | grep -vc '^real-') pass=$(grep -c '^PASS' $d/logs/check/summary.txt) fail=$(grep -cE '^(FAIL|NOT ENDED|REFUSED)' $d/logs/check/summary.txt) amb=$(grep -c '^AMBIGUOUS' $d/logs/check/summary.txt) spec_dropped=$(wc -l < $d/logs/speculative.txt) replay_dropped=$(node -e 'const c=require(process.argv[1]);console.log(c.notes.filter(n=>/dropped/.test(n)).length)' $d/logs/compile.json)"; done

#!/usr/bin/env bash
# run.sh <tag>: check.sh on the eight D4 models into scratch/p2/<tag>/<s>, four at a time
tag=$1; D=${DDIR:-/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler}; export D_REPO=/home/user/statewalker-fsm D_SKILL_SCRIPTS=/home/user/statewalker-fsm/.claude/skills/fsm-process-from-description/scripts
R=/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals/runs/D4
O=/tmp/claude-0/s/844160452701/scratchpad/p2/$tag; mkdir -p $O
one() { s=$1; w=$O/$s; rm -rf $w; mkdir -p $w; cp $R/$s/model.json $R/$s/source.md $w/; t0=$(date +%s); (cd $w && $D/check.sh model.json . source.md > check.txt 2>&1); echo "$s rc=$? $(( $(date +%s)-t0 ))s $(tail -1 $w/check.txt)" >> $O/summary.txt; }
: > $O/summary.txt
for s in $(ls $R); do one $s & while [ $(jobs -r | wc -l) -ge 4 ]; do sleep 2; done; done; wait

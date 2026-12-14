#!/bin/bash
# Runs each scale point in each mode, one process at a time, appending results to a JSONL file.
cd /tmp/claude-0/s/731387645006/scratchpad/proto-b/statewalker-fsm/packages/fsm-process.core
OUT=${OUT:-/tmp/claude-0/s/731387645006/scratchpad/proto-b/results/points.jsonl}
MODES=${MODES:-"main close append"}
while read -r point; do
  [ -z "$point" ] && continue
  for mode in $MODES; do
    m=$mode; [ "$mode" = main ] && m=""
    start=$(date +%s)
    line=$(FSM_GIT_ONLY=$m timeout 600 node --max-old-space-size=4096 --experimental-transform-types --no-warnings --import ./test/scale/sweep/source-hook.mjs test/scale/sweep/proto-point.ts "$point" 2>/dev/null | grep '^PROTO ' | tail -1)
    end=$(date +%s)
    if [ -z "$line" ]; then line="PROTO {\"mode\":\"$mode\",\"shape\":$point,\"error\":\"no result (timeout 600 s or killed)\"}"; fi
    echo "${line#PROTO } " | python3 -c "import json,sys;d=json.loads(sys.stdin.read());d['mode']='$mode';d['point']=json.loads('$point');d['processS']=$end-$start;print(json.dumps(d))" >> "$OUT"
    echo "$(date +%T) $mode $point $((end-start))s"
  done
done

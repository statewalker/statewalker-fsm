#!/bin/bash
D=/tmp/claude-0/s/388257914651/scratchpad/415
OUT=$D/lifecycle-results; mkdir -p $OUT
for rep in 1 2; do for s in S M L; do for c in baseline partial l1 l2 l3; do
  echo "### rep=$rep size=$s cmd=$c" >> $OUT/all.log
  flock $D/measure.lock $D/lc-run.sh $c $s >> $OUT/all.log 2>&1
  cp $D/lifecycle-data/$s-$c.rows.json $OUT/rep$rep-$s-$c.rows.json 2>/dev/null
done; done; done
echo DONE >> $OUT/all.log

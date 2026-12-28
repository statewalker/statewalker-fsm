# rates every screened model once with the blind judge, and against the owner's vision where there is one
S=/tmp/claude-0/s/133118587787/scratchpad; M=/home/user/statewalker-fsm/packages/fsm.process/docs/from-description-to-run/evals/mutations
one() { d=$1; s=$(basename $d); v=$(basename $(dirname $d)); r=$(basename $(dirname $(dirname $d))); g=; case $v in gs-*) g=$S/ground-short/$s/ground.md;; g-*) g=$S/ground/$s/ground.md;; esac
 [ -f $d/quality.json ] || { o=$(timeout 300 node $M/quality.mjs $s $d/out/model.json $d/quality.json $g 2>&1 | tail -1); [ -f $d/quality.json ] && echo "JUDGED $r $v ${s%%-*} $o" >> $S/screen/rows.jsonl; }
 [ -f $S/ground/$s/row.json ] && [ ! -f $d/fit.json ] && { o=$(timeout 300 node $M/fit.mjs $d/out/model.json $S/ground/$s/vision.json $d/fit.json 2>&1 | tail -1); [ -f $d/fit.json ] && echo "VISION $r $v ${s%%-*} $o" >> $S/screen/rows.jsonl; }; }
export -f one; export S M
while :; do for d in $S/screen/{w1,w1b,all}/*/s*; do s=$(basename $d); [ -f $d/row.json ] && [ -f $d/out/model.json ] && { [ ! -f $d/quality.json ] || { [ -f $S/ground/$s/row.json ] && [ ! -f $d/fit.json ]; }; } && echo $d; done | xargs -r -P 2 -I{} bash -c 'one {}'
 grep -q WAVE1DONE $S/screen/rows.jsonl && break; sleep 20; done

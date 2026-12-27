#!/usr/bin/env bash
# run-fz.sh <iteration tag> <scenario dir name>: one real Formalize run, end to end, with a fresh-context expert
# (a separate `claude -p` process reading only the source and the questions) answering every Clarify form.
# Writes everything under $S/fzi/<tag>/<scenario>/, then stages it in evals/runs/<tag>/<scenario>/.
set -u; tag=$1; sc=$2; S=/tmp/claude-0/s/095379950585/scratchpad
REPO=/home/user/statewalker-fsm; R=${RUNROOT:-$REPO}; CLI=$R/packages/fsm.process/scripts/cli.mjs
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; F=$R/packages/fsm.process/docs/from-description-to-run/formalize
W=$S/fzi/$tag/$sc; rm -rf $W; mkdir -p $W/expert; H=$W/home; cp $E/scenarios/$sc/source.md $W/source.md; SRC=$W/source.md  # a copy: the scenario folder holds the evaluator key (expectations.md)
python3 - "$F/paths/real-s1.params.json" "$SRC" "$W/out" > $W/params.json <<'PY'
import json,sys; p=json.load(open(sys.argv[1])); p["source"]=sys.argv[2]; p["target"]=sys.argv[3]
import os
if os.environ.get("STYLE"): p["style"]=os.environ["STYLE"]
if os.environ.get("GROUPING"): p["grouping"]=os.environ["GROUPING"]
R=os.environ.get("RUNROOT")
if R:
  for k,v in list(p.items()):
    if isinstance(v,str): p[k]=v.replace("/home/user/statewalker-fsm",R)
  p["source"]=sys.argv[2]; p["target"]=sys.argv[3]
print(json.dumps(p))
PY
log() { echo "$(date +%H:%M:%S) $*" >> $W/driver.log; }
log "build"; node $CLI build $F/processes --home $H > $W/build.txt 2>&1 || { log "build failed"; exit 1; }
log "start"; node $CLI start Formalize --params "$(cat $W/params.json)" --agent claude --home $H > $W/cli-0.txt 2>&1
run=$(grep -aoE '^run [0-9a-f-]{36}' $W/cli-0.txt | head -1 | cut -d' ' -f2); echo "$run" > $W/run-id
n=0; out=$W/cli-0.txt
while grep -aq ": waiting" $out && grep -aq "OwnerForm/[0-9]*/answers" $out; do
  n=$((n+1)); req=$(grep -aoE 'root/OwnerForm/[0-9]+/answers' $out | head -1)
  sed -n '/┌─ root\/OwnerForm/,/answers\*:/p' $out | sed 's/^│ \{0,1\}//' > $W/expert/r$n-questions.md
  sed -e "s#{{SOURCE}}#$SRC#; s#{{QUESTIONS}}#$W/expert/r$n-questions.md#; s#{{OUT}}#$W/expert/r$n-answers.json#" $S/expert-prompt.md > $W/expert/r$n-prompt.md
  log "expert round $n ($(grep -c '^- id:' $W/expert/r$n-questions.md) questions)"
  (cd $W/expert && claude -p "$(cat $W/expert/r$n-prompt.md)" --allowedTools Read Write --permission-mode acceptEdits --output-format text > $W/expert/r$n-reply.txt 2>&1)
  V=$(python3 -c "import json,sys;a=json.load(open('$W/expert/r$n-answers.json'))['answers'];print(json.dumps({'answers':json.dumps(a)}))" 2>/dev/null || echo '{"answers":"[]"}')
  log "answer $req"; out=$W/cli-$n.txt
  node $CLI answer "$run" "$req" --value "$V" --agent claude --home $H > $out 2>&1
done
log "ended: $(grep -aoE '^run [0-9a-f-]+: .*' $out | head -1)"
node $S/fzi/metrics.mjs $H "$run" > $W/metrics.json
# stage for evaluation
P=$E/runs/$tag/$sc; rm -rf $P; mkdir -p $P/logs; cp -r $W/out/. $P/ 2>/dev/null || true
cp -r $H/runs/$run/shared/model $P/logs/model 2>/dev/null || true
node $CLI inspect "$run" --home $H --history > $P/logs/formalize-history.txt 2>&1 || true
cat $W/cli-*.txt > $P/logs/formalize-run.txt; cp $W/expert/r*-questions.md $W/expert/r*-answers.json $W/metrics.json $W/driver.log $P/logs/ 2>/dev/null || true
log "staged $P"

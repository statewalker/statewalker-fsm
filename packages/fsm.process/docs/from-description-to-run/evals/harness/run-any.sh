#!/usr/bin/env bash
# run-any.sh <library> <process> <params.json> <tag> <scenario>: run any formalizer library on a scenario, end to end.
# Every form the run opens goes to a fresh-context expert (`claude -p`, $S/expert-any-prompt.md): it gets the form's
# message and fields and the source, and answers with the form's fields or declines. Metrics through fzi/metrics.mjs;
# staged in evals/runs/<tag>/<scenario>/ as run-fz8.sh stages. Env: FSM_CLI (default: frozen-fz8's CLI).
# params.json may hold {{SOURCE}} and {{TARGET}}, replaced by the scenario's source and the run's out folder.
set -u; LIB=$1; PROC=$2; PJ=$3; tag=$4; sc=$5; S=/tmp/claude-0/s/095379950585/scratchpad
REPO=/home/user/statewalker-fsm; CLI=${FSM_CLI:-$S/frozen-fz8/packages/fsm.process/scripts/cli.mjs}
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals
W=$S/fzi/$tag/$sc; H=$W/home; SRC=$E/scenarios/$sc/source.md
log() { echo "$(date +%H:%M:%S) $*" >> $W/driver.log; }
if [ -n "${RESUME:-}" ]; then # resume a run whose driver stopped: its last CLI output still shows the open form
  run=$(cat $W/run-id); n=$(ls $W/expert/r*-form.md 2>/dev/null | wc -l); out=$(ls -t $W/cli-*.txt | head -1); log "resume at $out"
  if grep -aq "^refused:" $out; then n=$((n-1)); out=$W/cli-$n.txt; fi
else
rm -rf $W; mkdir -p $W/expert
sed -e "s#{{SOURCE}}#$SRC#g; s#{{TARGET}}#$W/out#g" "$PJ" > $W/params.json
log "build $LIB"; node $CLI build $LIB --home $H > $W/build.txt 2>&1 || { log "build failed"; exit 1; }
log "start $PROC"; node $CLI start $PROC --params "$(cat $W/params.json)" --agent claude --home $H > $W/cli-0.txt 2>&1
run=$(grep -aoE '^run [0-9a-f-]{36}' $W/cli-0.txt | head -1 | cut -d' ' -f2); echo "$run" > $W/run-id
n=0; out=$W/cli-0.txt
fi
while grep -aqE "^run [0-9a-f-]+: waiting" $out && grep -aq "^┌─ " $out; do
  n=$((n+1)); [ $n -gt 12 ] && { log "too many forms"; break; }
  req=$(grep -a "^┌─ " $out | head -1 | sed 's/^┌─ //; s/ .*//')
  awk -v r="┌─ $req" 'index($0,r)==1{p=1} p{print} p&&/^└─/{exit}' $out | sed 's/^│ \{0,1\}//' > $W/expert/r$n-form.md
  cp $W/expert/r$n-form.md $W/expert/r$n-questions.md
  sed -e "s#{{SOURCE}}#$SRC#; s#{{FORM}}#$W/expert/r$n-form.md#; s#{{OUT}}#$W/expert/r$n-answers.json#" $S/expert-any-prompt.md > $W/expert/r$n-prompt.md
  prev=$out
  for try in 1 2 3; do
  log "expert round $n: $req (try $try)"
  (cd $W/expert && claude -p "$(cat $W/expert/r$n-prompt.md)" --allowedTools Read Write --permission-mode acceptEdits --output-format text > $W/expert/r$n-reply.txt 2>&1)
  out=$W/cli-$n.txt
  if python3 -c "import json,sys;d=json.load(open('$W/expert/r$n-answers.json'));sys.exit(0 if 'decline' in d else 1)" 2>/dev/null; then
    D=$(python3 -c "import json;print(json.load(open('$W/expert/r$n-answers.json'))['decline'])")
    log "decline $req: $D"; node $CLI answer "$run" "$req" --decline "$D" --agent claude --home $H > $out 2>&1
  else
    V=$(python3 -c "import json;print(json.dumps(json.load(open('$W/expert/r$n-answers.json'))['value']))" 2>/dev/null || echo '{}')
    log "answer $req"; node $CLI answer "$run" "$req" --value "$V" --agent claude --home $H > $out 2>&1
  fi
  grep -aq "^refused:" $out || break
  # the engine refused the answer: show the expert the refusal and ask again
  log "refused: $(grep -a '^refused:' $out | head -1)"
  printf '\n\nYour previous answer was refused by the tool: `%s`. Write a corrected answer to the same file, in exactly the format each field asks for.\n' "$(grep -a '^refused:' $out | head -1)" >> $W/expert/r$n-prompt.md
  done
done
log "ended: $(grep -aoE '^run [0-9a-f-]+: .*' $out | head -1)"
node $S/fzi/metrics.mjs $H "$run" > $W/metrics.json
# metrics.mjs times the wait on a person only for a state named OwnerForm: when it found none, time the expert from the driver log
python3 - $W/metrics.json $W/driver.log <<'PY2'
import json,sys,datetime as d
m=json.load(open(sys.argv[1])); L=[l.split(" ",1) for l in open(sys.argv[2]).read().splitlines()]
t=lambda s: d.datetime.strptime(s,"%H:%M:%S"); w=0; st=None
for ts,msg in L:
  if msg.startswith("expert round"): st=t(ts)
  elif (msg.startswith("answer") or msg.startswith("decline")) and st: w+=(t(ts)-st).seconds; st=None
m["expertSecFromDriver"]=w
if m.get("personWaitSec",0)==0 and w: m["personWaitSec"]=w; m["machineSec"]=m["wallSec"]-w; m["waitSource"]="driver.log"
json.dump(m,open(sys.argv[1],"w"),indent=1)
PY2
P=$E/runs/$tag/$sc; rm -rf $P; mkdir -p $P/logs; cp -r $W/out/. $P/ 2>/dev/null || true
cp -r $H/runs/$run/shared/. $P/logs/shared 2>/dev/null || true
node $CLI inspect "$run" --home $H --history > $P/logs/formalize-history.txt 2>&1 || true
cat $W/cli-*.txt > $P/logs/formalize-run.txt; cp $W/expert/r*-form.md $W/expert/r*-answers.json $W/metrics.json $W/driver.log $P/logs/ 2>/dev/null || true
log "staged $P"

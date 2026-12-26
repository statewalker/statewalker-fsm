#!/usr/bin/env bash
# run-f1.sh <tag> <scenario>: run the F1 formalizer (alternatives/F1-fractal-hfsm/processes, process Fractal) on one
# scenario in a fresh engine home, end to end. Every form the run opens (the root's questions, a part's questions)
# goes to a fresh-context expert (claude -p, expert-form-prompt.md) that reads only the source, the form and the
# questions. Every claude call goes through bin/claude (at most 3 at once machine-wide). Writes metrics.json
# (evals/harness/metrics.mjs, plus levels.mjs) and stages the export into evals/runs/<tag>/<scenario>/.
# Adapted from evals/harness/run-any.sh. Env: S (scratch root), FSM_CLI.
set -u; tag=$1; sc=$2
F1=$(cd "$(dirname "$0")/.." && pwd); REPO=$(cd "$F1/../../../../../.." && pwd)
S=${S:-/tmp/claude-0/s/064936123472/scratchpad}; CLI=${FSM_CLI:-$REPO/packages/fsm.process/scripts/cli.mjs}
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; SK=${SKILL_DIR:-$REPO/.claude/skills/fsm-process-from-description}
W=$S/f1/$tag/$sc; H=$W/home
export PATH="$F1/harness/bin:$PATH" F1_WAIT_LOG=$W/slot-waits.log
log() { echo "$(date +%H:%M:%S) $*" >> $W/driver.log; }
rm -rf $W; mkdir -p $W/expert $W/frozen $W/src
# The agents and the expert get a copy of the source in the run's own folder, never the scenario folder (which holds
# the evaluator's expectations.md).
cp $E/scenarios/$sc/source.md $W/src/source.md; SRC=$W/src/source.md
cp -r $F1/processes $W/frozen/processes   # the library as it was when the run started
P=$(python3 -c "import json,sys;print(json.dumps({'source':'$SRC','target':'$W/out','fsmCli':'$CLI','checkScript':'$SK/scripts/check.sh','skillDir':'$SK'}))")
echo "$P" > $W/params.json; nproc > $W/cpus.txt
log "build"; node $CLI build $W/frozen/processes --home $H > $W/build.txt 2>&1 || { log "build failed"; exit 1; }
log "start"; node $CLI start Fractal --params "$P" --agent claude --home $H > $W/cli-0.txt 2>&1
run=$(grep -aoE '^run [0-9a-f-]{36}' $W/cli-0.txt | head -1 | cut -d' ' -f2); echo "$run" > $W/run-id
n=0; out=$W/cli-0.txt
while grep -aqE "^run [0-9a-f-]+: waiting" $out && grep -aq "^┌─ " $out; do
  n=$((n+1)); [ $n -gt 12 ] && { log "too many forms"; break; }
  req=$(grep -a "^┌─ " $out | head -1 | sed 's/^┌─ //; s/ .*//')
  awk -v r="┌─ $req" 'index($0,r)==1{p=1} p{print} p&&/^└─/{exit}' $out | sed 's/^│ \{0,1\}//' > $W/expert/r$n-form.md
  # A part's form names its questions.json: the newest one under the run's instances (the root's is in the message).
  q=$(ls -t $(find $H/runs/$run -path '*/data/questions.json' 2>/dev/null) 2>/dev/null | head -1); [ -n "$q" ] && cp "$q" $W/expert/r$n-questions.json || echo '{}' > $W/expert/r$n-questions.json
  sed -e "s#{{SOURCE}}#$SRC#; s#{{FORM}}#$W/expert/r$n-form.md#; s#{{QUESTIONS}}#$W/expert/r$n-questions.json#; s#{{OUT}}#$W/expert/r$n-answers.json#" $F1/harness/expert-form-prompt.md > $W/expert/r$n-prompt.md
  for try in 1 2 3; do
    log "expert round $n: $req (try $try)"
    (cd $W/expert && claude -p "$(cat $W/expert/r$n-prompt.md)" --allowedTools Read Write --permission-mode acceptEdits --output-format json > $W/expert/r$n-reply.json 2>&1)
    out=$W/cli-$n.txt
    if python3 -c "import json,sys;d=json.load(open('$W/expert/r$n-answers.json'));sys.exit(0 if 'decline' in d else 1)" 2>/dev/null; then
      D=$(python3 -c "import json;print(json.load(open('$W/expert/r$n-answers.json'))['decline'])")
      log "decline $req: $D"; node $CLI answer "$run" "$req" --decline "$D" --agent claude --home $H > $out 2>&1
    else
      V=$(python3 -c "import json;print(json.dumps(json.load(open('$W/expert/r$n-answers.json'))['value']))" 2>/dev/null || echo '{"answers":"(no answer)"}')
      log "answer $req"; node $CLI answer "$run" "$req" --value "$V" --agent claude --home $H > $out 2>&1
    fi
    grep -aq "^refused:" $out || break
    log "refused: $(grep -a '^refused:' $out | head -1)"
    printf '\n\nYour previous answer was refused by the tool: `%s`. Write a corrected answer to the same file.\n' "$(grep -a '^refused:' $out | head -1)" >> $W/expert/r$n-prompt.md
  done
done
log "ended: $(grep -aoE '^run [0-9a-f-]+: .*' $out | head -1)"
node $E/harness/metrics.mjs $H "$run" > $W/metrics.json
python3 - $W <<'PY'
import json,sys,glob,datetime as d,os
W=sys.argv[1]; m=json.load(open(W+"/metrics.json"))
L=[l.split(" ",1) for l in open(W+"/driver.log").read().splitlines()]
t=lambda s: d.datetime.strptime(s,"%H:%M:%S"); w=0; st=None
for ts,msg in L:
  if msg.startswith("expert round"): st=t(ts)
  elif (msg.startswith("answer") or msg.startswith("decline")) and st: w+=(t(ts)-st).seconds; st=None
# the expert's own cost
ec=0
for f in glob.glob(W+"/expert/r*-reply.json"):
  try: ec+=json.load(open(f)).get("total_cost_usd",0)
  except Exception: pass
m["expertSec"]=w; m["expertCostUsd"]=round(ec,3); m["personWaitSec"]=w; m["machineSec"]=m["wallSec"]-w
sw=open(W+"/slot-waits.log").read().splitlines() if os.path.exists(W+"/slot-waits.log") else []
m["slotWaits"]=len(sw); m["slotWaitSec"]=sum(int(l.split("waited ")[1].split("s")[0]) for l in sw)
m["cpus"]=int(open(W+"/cpus.txt").read())
json.dump(m,open(W+"/metrics.json","w"),indent=1)
PY
P2=$E/runs/$tag/$sc; rm -rf $P2; mkdir -p $P2/logs; cp -r $W/out/. $P2/ 2>/dev/null || true
node $F1/harness/levels.mjs $H "$run" > $W/levels.json 2>/dev/null || true
node $CLI inspect "$run" --home $H --history > $P2/logs/formalize-history.txt 2>&1 || true
cat $W/cli-*.txt > $P2/logs/formalize-run.txt
cp $W/expert/r*-form.md $W/expert/r*-answers.json $W/metrics.json $W/levels.json $W/driver.log $P2/logs/ 2>/dev/null || true
# Never lose work: if Report did not export, stage the root's out/ as it stands.
if [ ! -f $P2/RESULT.md ]; then R=$H/runs/$run/instances/root/data; cp -r $R/out/. $P2/ 2>/dev/null; mkdir -p $P2/logs/f1; cp $R/rough.json $R/questions.json $R/proposals.json $R/revision.json $P2/logs/f1/ 2>/dev/null; echo "UNVERIFIED: the run did not export (staged from the root's files)" > $P2/logs/UNEXPORTED.txt; fi
rm -rf $P2/.home
log "staged $P2"

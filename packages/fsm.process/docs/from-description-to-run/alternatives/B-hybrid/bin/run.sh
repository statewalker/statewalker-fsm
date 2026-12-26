#!/usr/bin/env bash
# run.sh <tag> <scenario>: run the hybrid on one scenario, end to end, in a fresh engine home.
#   - start Hybrid with the hybrid's agent command (bin/b-agent.mjs): edge = code, normal and big = Claude models;
#   - answer every form (the design session's questions) through a fresh-context expert (`claude -p`,
#     bin/expert-prompt.md: the source and the form only); a refused answer goes back to the expert with the refusal;
#   - write metrics.json (bin/metrics.mjs) and stage the work folder into evals/runs/<tag>/<scenario>/.
# Env: W (scratch root, default $TMPDIR/b-runs), BIG, NORMAL (models of the big and normal tiers), DESIGN_MIN (the
# design budget over all turns, minutes, default 90), MAX_ROUNDS (send-back rounds, default 2).
set -u; tag=$1; sc=$2
B=$(cd "$(dirname "$0")/.." && pwd); REPO=$(cd "$B/../../../../../.." && pwd)
CLI=$REPO/packages/fsm.process/scripts/cli.mjs; SK=$REPO/.claude/skills/fsm-process-from-description
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; SRC=$E/scenarios/$sc/source.md
W=${W:-${TMPDIR:-/tmp}/b-runs}/$tag/$sc; H=$W/home; T=$W/work
BIG=${BIG:-claude-opus-5-6}; NORMAL=${NORMAL:-claude-sonnet-5-6}
AGENT="node $B/bin/b-agent.mjs {promptFile} {dir} {model} {effort} {outputsSchemaFile} {ownTools}"
TIERS=(--tier edge=code --tier small=claude-haiku-5-5 --tier normal=$NORMAL --tier big=$BIG)
export B_RUN_DIR=$W/b FSM_CLI=$CLI
log() { echo "$(date +%H:%M:%S) $*" >> $W/driver.log; }
rm -rf $W; mkdir -p $W/expert $W/source $B_RUN_DIR; t0=$(date +%s); expert=0
# the design session gets a private copy of the source: the scenario folder also holds expectations.md, the evaluator's key
cp "$SRC" $W/source/source.md
deadline=$(node -e "console.log(Date.now()+${DESIGN_MIN:-90}*60000)")
params="{\"source\":\"$W/source/source.md\",\"target\":\"$T\",\"fsmCli\":\"$CLI\",\"checkScript\":\"$SK/scripts/check.sh\",\"skillDir\":\"$SK\",\"maxRounds\":${MAX_ROUNDS:-2},\"designDeadline\":$deadline}"
echo "$params" > $W/params.json
log "build"; node $CLI build $B/processes --home $H > $W/build.txt 2>&1 || { log "build failed"; exit 1; }
log "start Hybrid on $sc"; node $CLI start Hybrid --params "$params" --agent "$AGENT" "${TIERS[@]}" --home $H > $W/cli-0.txt 2>&1
run=$(grep -aoE '^run [0-9a-f-]{36}' $W/cli-0.txt | head -1 | cut -d' ' -f2); echo "$run" > $W/run-id
n=0; out=$W/cli-0.txt
while grep -aqE "^run [0-9a-f-]+: waiting" $out && grep -aq "^┌─ " $out; do
  n=$((n+1)); [ $n -gt 6 ] && { log "too many forms"; break; }
  req=$(grep -a "^┌─ " $out | head -1 | sed 's/^┌─ //; s/ .*//')
  awk -v r="┌─ $req" 'index($0,r)==1{p=1} p{print} p&&/^└─/{exit}' $out | sed 's/^│ \{0,1\}//' > $W/expert/r$n-form.md
  sed -e "s#{{SOURCE}}#$SRC#; s#{{FORM}}#$W/expert/r$n-form.md#; s#{{OUT}}#$W/expert/r$n-answers.json#" $B/bin/expert-prompt.md > $W/expert/r$n-prompt.md
  for try in 1 2 3; do
    log "expert round $n: $req (try $try)"; e0=$(date +%s)
    (cd $W/expert && claude -p "$(cat $W/expert/r$n-prompt.md)" --model $NORMAL --add-dir "$(dirname $SRC)" --allowedTools Read Write --permission-mode acceptEdits --output-format stream-json --verbose > $W/expert/r$n-stream.jsonl 2>&1)
    expert=$((expert + $(date +%s) - e0)); out=$W/cli-$n.txt
    if python3 -c "import json,sys;d=json.load(open('$W/expert/r$n-answers.json'));sys.exit(0 if 'decline' in d else 1)" 2>/dev/null; then
      D=$(python3 -c "import json;print(json.load(open('$W/expert/r$n-answers.json'))['decline'])")
      log "decline $req: $D"; node $CLI answer "$run" "$req" --decline "$D" --agent "$AGENT" "${TIERS[@]}" --home $H > $out 2>&1
    else
      V=$(python3 -c "import json;print(json.dumps(json.load(open('$W/expert/r$n-answers.json'))['value']))" 2>/dev/null || echo '{}')
      log "answer $req"; node $CLI answer "$run" "$req" --value "$V" --agent "$AGENT" "${TIERS[@]}" --home $H > $out 2>&1
    fi
    grep -aq "^refused:" $out || break
    log "refused: $(grep -a '^refused:' $out | head -1)"
    printf '\n\nYour previous answer was refused by the tool: `%s`. Write a corrected answer to the same file, in exactly the format asked.\n' "$(grep -a '^refused:' $out | head -1)" >> $W/expert/r$n-prompt.md
  done
done
endline=$(grep -aoE '^run [0-9a-f-]+: .*' $out | tail -1); log "ended: $endline"; echo $n > $B_RUN_DIR/question-rounds
wall=$(( $(date +%s) - t0 )); endev=$(echo "$endline" | grep -oE '\(([a-zA-Z]+)\)' | tr -d '()')
node $B/bin/metrics.mjs $B_RUN_DIR $wall $expert "$endev" > $W/metrics.json
# expert cost from its streams
python3 - $W/metrics.json $W/expert <<'PY'
import json,sys,glob
m=json.load(open(sys.argv[1])); c=0
for f in glob.glob(sys.argv[2]+"/r*-stream.jsonl"):
  for l in open(f):
    try: d=json.loads(l)
    except: continue
    if d.get("type")=="result": c+=d.get("total_cost_usd") or 0
m["expertCostUsd"]=round(c,3); json.dump(m,open(sys.argv[1],"w"),indent=1)
PY
P=$E/runs/$tag/$sc; rm -rf $P; mkdir -p $P/logs/shell
cp -r $T/. $P/ 2>/dev/null; rm -rf $P/.home $P/.scratch
cp $W/metrics.json $W/driver.log $W/params.json $P/logs/shell/; cat $W/cli-*.txt > $P/logs/shell/hybrid-run.txt
cp $B_RUN_DIR/calls.jsonl $B_RUN_DIR/sessions.json $P/logs/shell/ 2>/dev/null
cp $W/expert/r*-form.md $W/expert/r*-answers.json $P/logs/shell/ 2>/dev/null
node $CLI inspect "$run" --home $H --history > $P/logs/shell/hybrid-history.txt 2>&1 || true
mkdir -p $P/logs/shell/transcripts; for f in $B_RUN_DIR/calls/*.jsonl; do gzip -c $f > $P/logs/shell/transcripts/$(basename $f).gz; done
log "staged $P"; cat $W/metrics.json | head -12

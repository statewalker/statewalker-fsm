#!/usr/bin/env bash
# p34.sh <scenario>: P3 and P4 on one scenario, isolated outside the checkout.
#   call 1 (model) → expert → P3: fork of call 1, D's prompt-2 (the writer runs check.sh itself)
#                            → P4: fork of call 1, answers + short findings; driver checks; ≤ 2 resumed rounds
# Costs: per call from each call's own stream (a resumed call's total minus its base's total).
set -u
sc=$1
repo=/home/user/statewalker-fsm; E=$repo/packages/fsm.process/docs/from-description-to-run/evals
SCR=/tmp/claude-0/s/844160452701/scratchpad/p34; D=$SCR/D; W=$SCR/run/$sc; L=$W/.p
export D_REPO=$repo D_SKILL_SCRIPTS=$repo/.claude/skills/fsm-process-from-description/scripts FSM_CLI=$repo/packages/fsm.process/scripts/cli.mjs
rm -rf "$W"; mkdir -p "$W/m1" "$L"
cp "$E/scenarios/$sc/source.md" "$W/m1/source.md"
log() { echo "$(date -u +%H:%M:%S) $*" >> "$L/driver.log"; }
TOOLS=(--allowedTools "Read Write Edit Bash Glob Grep" --permission-mode acceptEdits)
call() { # call <name> <dir> <claude args…>
  local name=$1 dir=$2; shift 2; local t0=$(date +%s); log "start $name"
  (cd "$dir" && timeout 2100 claude -p "$@" --output-format stream-json --verbose > "$L/$name.jsonl" 2> "$L/$name.err" < /dev/null); local rc=$?
  echo "$name $t0 $(date +%s) $rc" >> "$L/stages.txt"; log "end $name rc=$rc ($(( $(date +%s) - t0 ))s)"
}
sid() { node -e 'const ls=require("fs").readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{}}).filter(Boolean);const r=ls.reverse().find(m=>m.type==="result");console.log(r?.session_id??"")' "$L/$1.jsonl"; }
findings() { # findings <model dir> <out>: completeness + the driver's check.sh, one line each
  local md=$1 out=$2 cw=$L/check-$(basename $2 .txt); rm -rf "$cw"; mkdir -p "$cw"; cp "$md/model.json" "$md/source.md" "$cw/"
  (cd "$cw" && "$D/check.sh" model.json . source.md > check.txt 2>&1); echo $? > "$cw/rc"
  { node "$D/compiler/completeness.ts" "$cw/model.json" | grep -v '^completeness:'
    grep -E "^(strict: (error|warning)|RULE|ROUTE|FAIL|NOT ENDED|REFUSED|dropped speculative|DATA|PHASE|MESSAGE|WRITE|SPAWN|EXAMPLE|COVER|FIXTURE|VALIDATE FAILED|BUILD FAILED|LINT|  (BRANCH|LINT|ROUTE|RULE))|problem|: no |model:" "$cw/check.txt" | grep -v "^model: ok" | sed 's/^ *//' ; } | cut -c1-240 | awk '!seen[$0]++' | head -30 > "$out"
  tail -1 "$cw/check.txt" > "$out.last"
}
SID=$(cat /proc/sys/kernel/random/uuid)
log "scenario $sc session $SID"
sed "s#{{D}}#$D#g" "$D/writer/prompt-1.md" > "$L/prompt-1.md"
call model "$W/m1" "$(cat "$L/prompt-1.md")" --session-id "$SID" --model opus "${TOOLS[@]}"
[ -s "$W/m1/model.json" ] || { log "call 1 wrote no model"; exit 1; }
# the expert
nq=$(node -e 'try{const q=require(process.argv[1]).questions??[];console.log(q.length)}catch{console.log(0)}' "$W/m1/questions.json")
if [ "$nq" -gt 0 ]; then
  mkdir -p "$L/expert"; cp "$W/m1/questions.json" "$L/expert/questions.json"; cp "$W/m1/source.md" "$L/expert/source.md"
  sed -e "s#{{SOURCE}}#$L/expert/source.md#; s#{{QUESTIONS}}#$L/expert/questions.json#; s#{{OUT}}#$L/expert/answers.json#" "$E/harness/expert-prompt.md" > "$L/expert-prompt.md"
  call expert "$L/expert" "$(cat "$L/expert-prompt.md")" --model sonnet --allowedTools "Read Write" --permission-mode acceptEdits
fi
cp -r "$W/m1" "$W/m1.snapshot"
findings "$W/m1" "$L/findings-1.txt"
# P3: D's fix call on a fork of call 1
cp -r "$W/m1.snapshot" "$W/p3"; [ -f "$L/expert/answers.json" ] && cp "$L/expert/answers.json" "$W/p3/answers.json"
sed "s#{{D}}#$D#g" "$D/writer/prompt-2.md" > "$L/prompt-2.md"
call p3fix "$W/p3" "$(cat "$L/prompt-2.md")" --resume "$SID" --fork-session --model opus "${TOOLS[@]}"
findings "$W/p3" "$L/findings-p3.txt"
# P4: answers and short findings on another fork of call 1; the driver checks; at most two rounds
cp -r "$W/m1.snapshot" "$W/p4"; [ -f "$L/expert/answers.json" ] && cp "$L/expert/answers.json" "$W/p4/answers.json"
P4SID=""
for round in 1 2; do
  f=$L/findings-$([ $round = 1 ] && echo 1 || echo p4-$((round-1))).txt
  if [ $round = 2 ] && [ ! -s "$f" ] && grep -q "check: ok" "$f.last"; then log "p4 clean before round 2"; break; fi
  { if [ $round = 1 ]; then
      echo "The owner's answers to your questions are in answers.json ({ \"answers\": [ { \"id\", \"answer\", \"kind\" } ] }; none when it is absent). Record each in the model's answers (id, question, answer, kind, applied), and change the model where an answer differs from the default you built on."
      echo
      echo "The driver's checks of your model found what follows, one line each: the kind (ASK: a question the source may settle; FIX: the model says something the chart cannot hold), the check, the model field, why."
    else
      echo "The driver ran every check on your changed model. What it still finds, one line each (kind, check, model field, why):"
    fi
    echo; cat "$f"; echo
    echo "For each line: change model.json, or record it in the model's departures (FIX) or assumptions (ASK, with your choice and the source words it rests on) with why. Run only \`node $D/compiler/compile.ts --check model.json\` until it prints \`model: ok\`: do not run check.sh, the driver runs every check after you. Reply with one line per finding: changed, departed or assumed."
  } > "$L/prompt-p4-$round.md"
  if [ $round = 1 ]; then call p4r1 "$W/p4" "$(cat "$L/prompt-p4-$round.md")" --resume "$SID" --fork-session --model opus "${TOOLS[@]}"; P4SID=$(sid p4r1)
  else call p4r$round "$W/p4" "$(cat "$L/prompt-p4-$round.md")" --resume "$P4SID" --model opus "${TOOLS[@]}"; fi
  findings "$W/p4" "$L/findings-p4-$round.txt"
done
log "done"

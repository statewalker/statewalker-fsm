#!/usr/bin/env bash
# run.sh <tag> <scenario>: the D pipeline on one scenario, end to end, with metrics.
#   1. Model: one writer session (claude -p, stream-json) reads the guide, the schema, the example and the source,
#      writes model.json (checked by compile.ts --check) and questions.json
#   2. Expert: a fresh-context agent answers the questions from the source alone (evals/harness/expert-prompt.md)
#   3. Fix: the same writer session, resumed, takes the answers and runs check.sh until it passes (4 runs at most)
#   4. Final: check.sh again from the final model by the driver (the library is the compiler's, whatever the
#      session did to it), then the run is staged in evals/runs/<tag>/<scenario>/ with logs/metrics.json and LOG.md
# A stage that times out or fails keeps its files and the pipeline goes on; RESULT.md then says Unverified.
# Env: SCRATCH (work root), WRITER_MODEL (opus), EXPERT_MODEL (sonnet), T1/T2 (stage timeouts, s).
set -u
tag=$1; sc=$2
D="$(cd "$(dirname "$0")" && pwd)"; repo="$(cd "$D/../../../../../.." && pwd)"
E=$repo/packages/fsm.process/docs/from-description-to-run/evals
S=${SCRATCH:-/tmp/claude-0/s/803252319537/scratchpad}; W=$S/druns/$tag/$sc; L=$W/.d; out=$E/runs/$tag/$sc
rm -rf "$W"; mkdir -p "$W" "$L"
cp "$E/scenarios/$sc/source.md" "$W/source.md"
export D_LOG=$L/ops.log FSM_CLI=$repo/packages/fsm.process/scripts/cli.mjs
log() { echo "$(date -u +%H:%M:%S) $*" >> "$L/driver.log"; }
stage() { # stage <name> <timeout> <claude args…>: one agent call, its stream-json kept, its time logged
  local name=$1 t=$2; shift 2; local t0=$(date +%s)
  log "start $name"
  (cd "${STAGE_DIR:-$W}" && timeout "$t" claude -p "$@" --output-format stream-json --verbose > "$L/$name.jsonl" 2> "$L/$name.err" < /dev/null); local rc=$?
  echo "$name $t0 $(date +%s) $rc" >> "$L/stages.txt"; log "end $name rc=$rc ($(( $(date +%s) - t0 ))s)"
}
SID=$(cat /proc/sys/kernel/random/uuid)
TOOLS=(--allowedTools "Read Write Edit Bash Glob Grep" --permission-mode acceptEdits)
log "scenario $sc tag $tag session $SID"
sed "s#{{D}}#$D#g" "$D/writer/prompt-1.md" > "$L/prompt-1.md"
stage model "${T1:-1500}" "$(cat "$L/prompt-1.md")" --session-id "$SID" --model "${WRITER_MODEL:-opus}" "${TOOLS[@]}"
# the expert: the questions, answered from the source alone
nq=$(node -e 'try{const q=require(process.argv[1]).questions??[];console.log(q.length)}catch{console.log(0)}' "$W/questions.json")
if [ "$nq" -gt 0 ]; then
  mkdir -p "$L/expert"; cp "$W/questions.json" "$L/expert/questions.json"
  sed -e "s#{{SOURCE}}#$W/source.md#; s#{{QUESTIONS}}#$L/expert/questions.json#; s#{{OUT}}#$L/expert/answers.json#" "$E/harness/expert-prompt.md" > "$L/expert-prompt.md"
  (STAGE_DIR=$L/expert stage expert 600 "$(cat "$L/expert-prompt.md")" --model "${EXPERT_MODEL:-sonnet}" --allowedTools "Read Write" --permission-mode acceptEdits)
  cp "$L/expert/answers.json" "$W/answers.json" 2>/dev/null || log "expert wrote no answers"
fi
sed "s#{{D}}#$D#g" "$D/writer/prompt-2.md" > "$L/prompt-2.md"
stage fix "${T2:-2100}" "$(cat "$L/prompt-2.md")" --resume "$SID" --model "${WRITER_MODEL:-opus}" "${TOOLS[@]}"
# final: the driver's own compile and check of the final model
t0=$(date +%s); log "start final"
D_LOG=$L/final-ops.log "$D/check.sh" "$W/model.json" "$W" source.md > "$L/final-check.txt" 2>&1; rc=$?
echo "final $t0 $(date +%s) $rc" >> "$L/stages.txt"; log "end final rc=$rc"
node "$D/metrics.mjs" "$L" > "$W/logs/metrics.json" 2>> "$L/driver.log"
node "$D/metrics.mjs" "$L" --log "$sc" "$tag" > "$W/LOG.md" 2>> "$L/driver.log"
rm -rf "$out"; mkdir -p "$out"
for f in MAPPING.md RESULT.md LOG.md model.json questions.json answers.json source.md; do [ -f "$W/$f" ] && cp "$W/$f" "$out/"; done
for d in processes paths fixtures logs; do [ -d "$W/$d" ] && cp -r "$W/$d" "$out/"; done
mkdir -p "$out/logs/d"; cp "$L"/*.txt "$L"/*.log "$L"/prompt-*.md "$out/logs/d/" 2>/dev/null; cp -r "$L/expert" "$out/logs/d/" 2>/dev/null
for j in "$L"/*.jsonl; do node -e 'const fs=require("fs");const ls=fs.readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);
 const out=[];for(const m of ls){if(m.type==="assistant")for(const c of m.message?.content??[]){if(c.type==="text")out.push("ASSISTANT: "+c.text);if(c.type==="tool_use")out.push("TOOL "+c.name+": "+JSON.stringify(c.input).slice(0,400))}
 if(m.type==="user")for(const c of m.message?.content??[])if(c.type==="tool_result")out.push("RESULT: "+String(typeof c.content==="string"?c.content:JSON.stringify(c.content)).slice(0,600));if(m.type==="result")out.push("END: "+JSON.stringify({cost:m.total_cost_usd,turns:m.num_turns,ms:m.duration_ms}))}
 fs.writeFileSync(process.argv[2],out.join("\n")+"\n")' "$j" "$out/logs/d/$(basename "$j" .jsonl)-transcript.txt"; done
log "staged $out"; echo "staged $out ($(tail -1 "$L/final-check.txt"))"

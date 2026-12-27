#!/usr/bin/env bash
# eval-f3.sh <tag> <scenario>: score one staged Formalize3 run (run-f3.mjs) with a fresh evaluator agent, following
# ../evaluator-prompt.md and a note on what made the folder. The evaluator writes evaluation.md and evaluation.json
# into the run folder; its reply is kept beside them, its cost in $SCRATCH/f3-evals/<tag>/<scenario>/cost.json.
set -u
tag=$1; sc=$2
E="$(cd "$(dirname "$0")/.." && pwd)"
X=${SCRATCH:?set SCRATCH}/f3-evals/$tag/$sc; mkdir -p "$X"
[ -f "$E/runs/$tag/$sc/evaluation.json" ] && { echo "$tag $sc: scored already"; exit 0; }
sed -e "s#{{SCENARIO}}#$sc#g; s#{{ITERATION}}#$tag#g; s#{{SCRATCH}}#$X/eval#g" "$E/evaluator-prompt.md" > "$X/prompt.md"
cat >> "$X/prompt.md" <<'NOTE'

**This work folder was not made by a session following the skill.** It is the output of **Formalize3**, a compiler (`packages/fsm.process/docs/from-description-to-run/formalize3/`): one writer agent wrote one intermediate model, `model.json` (in the folder, valid against `formalize3/model.schema.json`), and deterministic code compiled the whole library from it: the charts and their CEL event tables, the prompts, the stand-in rows, the fakes in `fixtures/`, the paths in `paths/` (generated, not written by an agent), `MAPPING.md` and `RESULT.md`. The writer fixed findings by changing the model only.

There is no session LOG.md of the skill's kind: `LOG.md` is written by the driver from `logs/metrics.json` (time and cost of each agent call and each code state). The expert's questions and answers are in `logs/expert/`. Score C8 from it: each `Compile` counts as a validate attempt, each `Check` as a check run; machine time is given without the expert's wait.

Score C1–C7 as for any session, and rerun the checks yourself on fresh copies. Beside the JSON, also report: what the model could not express (the departures, and anything the library lacks that the source asks), and the top three changes to the compiler, its schema or the writer's guide that would have raised the score, each with the file to change.
NOTE
# the prompt goes on stdin: in the command line its paths made an evaluator, stopping its own checks by path, stop itself
cd "$X" && timeout 3000 claude -p --model "${EVAL_MODEL:-opus}" --allowedTools "Read Write Edit Bash Glob Grep" --permission-mode acceptEdits --output-format json > "$X/reply.json" 2> "$X/eval.err" < "$X/prompt.md"
node -e 'const fs=require("fs");const [x,to]=process.argv.slice(1);let r;try{const j=JSON.parse(fs.readFileSync(x+"/reply.json","utf8"));r=Array.isArray(j)?j.filter(m=>m.type==="result").pop():j}catch{};fs.writeFileSync(to+"/evaluation-reply.md",(r?.result??"(no reply)")+"\n");fs.writeFileSync(x+"/cost.json",JSON.stringify({cost:r?.total_cost_usd,ms:r?.duration_ms})+"\n")' "$X" "$E/runs/$tag/$sc"
node -e 'const d=require(process.argv[1]);console.log(process.argv[2],d.total,"C9",JSON.stringify(d.C9??d.scores?.C9),JSON.stringify(d.scores))' "$E/runs/$tag/$sc/evaluation.json" "$tag $sc" || echo "$tag $sc: no evaluation.json"

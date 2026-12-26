#!/usr/bin/env bash
# eval.sh <tag> <scenario>: score one staged run with a fresh evaluator (claude -p with Bash), following the prompt
# rendered from evals/evaluator-prompt.md plus a note on what made the folder. Writes evaluation.md/.json into
# the run folder (the evaluator does) and keeps its transcript in <scratch>/devals/<tag>/<scenario>/.
set -u
tag=$1; sc=$2
D="$(cd "$(dirname "$0")" && pwd)"; repo="$(cd "$D/../../../../../.." && pwd)"
E=$repo/packages/fsm.process/docs/from-description-to-run/evals
S=${SCRATCH:-/tmp/claude-0/s/803252319537/scratchpad}; X=$S/devals/$tag/$sc; rm -rf "$X"; mkdir -p "$X"
sed -e "s#{{SCENARIO}}#$sc#g; s#{{ITERATION}}#$tag#g; s#{{SCRATCH}}#$X/eval#g" "$E/evaluator-prompt.md" > "$X/prompt.md"
cat >> "$X/prompt.md" <<'NOTE'

**This work folder was not made by a session following the skill.** It is the output of **alternative D, a compiler** (`packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/`): one writer agent wrote one intermediate model, `model.json` (in the folder, valid against `alternatives/D-compiler/model.schema.json`), and deterministic code compiled the whole library from it: the charts and their CEL event tables, the prompts, the stand-in rows, the fakes in `fixtures/`, the paths in `paths/` (generated from covering routes of the chart, one per end, loop bound, loop through a person and untaken branch, not written by an agent), `MAPPING.md` and `RESULT.md`. The writer fixed findings by changing the model only.

There is no session LOG.md of the skill's kind: `LOG.md` is written by the driver from `logs/metrics.json` and `logs/d/` (stage times, costs, the writer's compile and check runs, the expert's questions and answers in `logs/d/expert/`, transcripts in `logs/d/*-transcript.txt`). Score C8 from it: the writer's `compile.ts --check` runs count as validate attempts, its `check.sh` runs as check runs, machine time is wall time less the expert's wait.

Score C1–C7 as for any session, and rerun the checks yourself on fresh copies. Beside the JSON, also report: what the model could not express (the departures, and anything the library lacks that the source asks), and the top three changes to the compiler, its schema or the writer's guide that would have raised the score, each with the file to change.
NOTE
cd "$X" && timeout 2400 claude -p "$(cat "$X/prompt.md")" --model "${EVAL_MODEL:-opus}" --allowedTools "Read Write Edit Bash Glob Grep" --permission-mode acceptEdits --output-format stream-json --verbose > "$X/eval.jsonl" 2> "$X/eval.err" < /dev/null
node -e 'const fs=require("fs");const ls=fs.readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);const r=ls.filter(m=>m.type==="result").pop();console.log(r?r.result:"(no result)");console.error(JSON.stringify({cost:r?.total_cost_usd,ms:r?.duration_ms}))' "$X/eval.jsonl" > "$X/reply.md" 2> "$X/cost.json"
cp "$X/reply.md" "$E/runs/$tag/$sc/evaluation-reply.md" 2>/dev/null
echo "evaluated $tag $sc: $(cat "$X/cost.json")"; python3 -c "import json;d=json.load(open('$E/runs/$tag/$sc/evaluation.json'));print(d['total'],d.get('C9'),d['scores'])" 2>/dev/null

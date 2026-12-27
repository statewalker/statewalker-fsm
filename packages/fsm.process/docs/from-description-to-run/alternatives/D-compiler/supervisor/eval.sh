#!/usr/bin/env bash
# supervisor/eval.sh <tag> <scenario>: D's eval.sh for a P5 run (the note says what made the folder). Score one staged run with a fresh evaluator (claude -p with Bash), following the prompt
# rendered from evals/evaluator-prompt.md plus a note on what made the folder. Writes evaluation.md/.json into
# the run folder (the evaluator does) and keeps its transcript in <scratch>/devals/<tag>/<scenario>/.
set -u
tag=$1; sc=$2
D="$(cd "$(dirname "$0")/.." && pwd)"; repo="$(cd "$D/../../../../../.." && pwd)"
E=$repo/packages/fsm.process/docs/from-description-to-run/evals
S=${SCRATCH:-/tmp/claude-0/s/803252319537/scratchpad}; X=$S/devals/$tag/$sc; rm -rf "$X"; mkdir -p "$X"
sed -e "s#{{SCENARIO}}#$sc#g; s#{{ITERATION}}#$tag#g; s#{{SCRATCH}}#$X/eval#g" "$E/evaluator-prompt.md" > "$X/prompt.md"
cat >> "$X/prompt.md" <<'NOTE'

**This work folder was not made by a session following the skill.** It is the output of **prototype P5, a supervisor over alternative D, the compiler** (`packages/fsm.process/docs/from-description-to-run/alternatives/D-compiler/` and its `supervisor/`). A supervisor agent session wrote the top model (roles, the root process, the questions) and one contract per child process; one part session per contract wrote that child process, at the same time, escalating to the supervisor what its contract did not give; code merged the parts into one intermediate model, `model.json` (in the folder, valid against `alternatives/D-compiler/model.schema.json`), and deterministic code compiled the whole library from it: the charts and their CEL event tables, the prompts, the stand-in rows, the fakes in `fixtures/`, the paths in `paths/` (generated from covering routes of the chart, not written by an agent), `MAPPING.md` and `RESULT.md`. The supervisor then fixed the merged model once against the checks' findings, by changing the model only.

There is no session LOG.md of the skill's kind: `LOG.md` is written by the driver from `logs/metrics.json` and `logs/p5/` (every agent call with its own time and cost, the driver's events, the supervisor's files and contracts in `logs/p5/sup/`, the parts in `logs/p5/parts/`, the escalations, transcripts in `logs/p5/transcripts/`). Score C8 from it: the sessions' `compile.ts --check` runs count as validate attempts, `check.sh` runs as check runs, machine time is wall time less the expert's waits.

Score C1–C7 as for any session, and rerun the checks yourself on fresh copies. Beside the JSON, also report: what the model could not express (the departures, and anything the library lacks that the source asks), any fault at a boundary between the root and a child process (a parameter, an end, a shared file, a decision split between them), and the top three changes that would have raised the score, each with the file to change.
NOTE
cd "$X" && timeout 2400 claude -p "$(cat "$X/prompt.md")" --model "${EVAL_MODEL:-opus}" --allowedTools "Read Write Edit Bash Glob Grep" --permission-mode acceptEdits --output-format stream-json --verbose > "$X/eval.jsonl" 2> "$X/eval.err" < /dev/null
node -e 'const fs=require("fs");const ls=fs.readFileSync(process.argv[1],"utf8").split("\n").filter(Boolean).map(l=>{try{return JSON.parse(l)}catch{return null}}).filter(Boolean);const r=ls.filter(m=>m.type==="result").pop();console.log(r?r.result:"(no result)");console.error(JSON.stringify({cost:r?.total_cost_usd,ms:r?.duration_ms}))' "$X/eval.jsonl" > "$X/reply.md" 2> "$X/cost.json"
cp "$X/reply.md" "$E/runs/$tag/$sc/evaluation-reply.md" 2>/dev/null
echo "evaluated $tag $sc: $(cat "$X/cost.json")"; python3 -c "import json;d=json.load(open('$E/runs/$tag/$sc/evaluation.json'));print(d['total'],d.get('C9'),d['scores'])" 2>/dev/null

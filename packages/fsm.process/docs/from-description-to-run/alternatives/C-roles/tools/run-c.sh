#!/usr/bin/env bash
# run-c.sh <tag> <scenario>: one real run of alternative C on a scenario, end to end.
# Builds processes/ (Roles) into a fresh engine home, starts it with the claude CLI through role-agent.mjs (role
# sessions resumed), answers every owner form through a fresh-context expert (`claude -p`, evals/harness/expert-prompt.md,
# the source and the questions only), then writes metrics.json (metrics-c.mjs) and stages the work folder and the logs
# in evals/runs/<tag>/<scenario>/. Everything else of the run stays in $C_SCRATCH/runs/<tag>/<scenario>/.
# Env: C_SCRATCH (scratch root), FSM_CLI, LIB (another formalizer library: run it in place of Roles, with PROC and
# PARAMS_JSON; used for the Formalize v1 baseline re-measure, whose sessions are fresh but logged the same way).
set -u; tag=$1; sc=$2
REPO=/home/user/statewalker-fsm; C=$REPO/packages/fsm.process/docs/from-description-to-run/alternatives/C-roles
S=${C_SCRATCH:-/tmp/claude-0/s/123476035823/scratchpad}; CLI=${FSM_CLI:-$REPO/packages/fsm.process/scripts/cli.mjs}
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; SKILL=$REPO/.claude/skills/fsm-process-from-description
W=$S/runs/$tag/$sc; rm -rf "$W"; mkdir -p "$W/expert" "$W/roles"; H=$W/home; WORK=$W/work
# fairness (after C3b): the agents get a copy of the source in the run's own folder, never the scenario folder (it
# holds expectations.md, the evaluator's key), and no added folder that holds evals/ (the skill and the engine's
# examples are added instead). Bash can still reach the repository: the prompts say where to read.
cp "$E/scenarios/$sc/source.md" "$W/source.md"; SRC=$W/source.md
LIB=${LIB:-$C/processes}; PROC=${PROC:-Roles}
log() { echo "$(date +%H:%M:%S) $*" >> "$W/driver.log"; }
if [ -n "${PARAMS_JSON:-}" ]; then sed -e "s#{{SOURCE}}#$SRC#g; s#{{TARGET}}#$WORK#g" "$PARAMS_JSON" > "$W/params.json"
else printf '{"source":"%s","work":"%s","fsmCli":"%s","skillDir":"%s","cTools":"%s"}\n' "$SRC" "$WORK" "$CLI" "$SKILL" "${C_TOOLS:-$C/tools}" > "$W/params.json"; fi
export C_ROLE_HOME=$W/roles C_ADD_DIRS=$([ -z "${PARAMS_JSON:-}" ] && echo "$WORK:$W:$SKILL:$REPO/packages/fsm.process/examples") FSM_CLI=$CLI SKILL_DIR=$SKILL
TOOLS=${C_TOOLS:-$C/tools}
AGENT="node $TOOLS/role-agent.mjs {promptFile} {mcpConfigFile} {allowedTools} {ownTools} {outputsSchemaFile} {model} {effort}"
TIERS=(--tier small=claude-haiku-5-5 --tier normal=claude-sonnet-5-6 --tier big=claude-opus-5-6)
log "cpus $(nproc); build $LIB"; node "$CLI" build "$LIB" --home "$H" > "$W/build.txt" 2>&1 || { log "build failed"; exit 1; }
log "start $PROC"; node "$CLI" start "$PROC" --params "$(cat "$W/params.json")" --agent "$AGENT" "${TIERS[@]}" --home "$H" > "$W/cli-0.txt" 2>&1
run=$(grep -aoE '^run [0-9a-f-]{36}' "$W/cli-0.txt" | head -1 | cut -d' ' -f2); echo "$run" > "$W/run-id"
n=0; out=$W/cli-0.txt
while grep -aqE "^run [0-9a-f-]+: waiting" "$out" && grep -aq "^┌─ " "$out"; do
  n=$((n+1)); [ $n -gt 8 ] && { log "too many forms"; break; }
  req=$(grep -a "^┌─ " "$out" | head -1 | sed 's/^┌─ //; s/ .*//')
  awk -v r="┌─ $req" 'index($0,r)==1{p=1} p{print} p&&/^└─/{exit}' "$out" | sed 's/^│ \{0,1\}//' > "$W/expert/r$n-questions.md"
  sed -e "s#{{SOURCE}}#$E/scenarios/$sc/source.md#; s#{{QUESTIONS}}#$W/expert/r$n-questions.md#; s#{{OUT}}#$W/expert/r$n-answers.json#" "$E/harness/expert-prompt.md" > "$W/expert/r$n-prompt.md"
  log "expert round $n: $req ($(grep -c -- '- id:' "$W/expert/r$n-questions.md") questions)"
  (cd "$W/expert" && env -u C_ROLE_HOME claude -p "$(cat "$W/expert/r$n-prompt.md")" --allowedTools Read Write --permission-mode acceptEdits --output-format json > "$W/expert/r$n-reply.json" 2>&1)
  V=$(python3 -c "import json,sys;a=json.load(open('$W/expert/r$n-answers.json'))['answers'];print(json.dumps({'answers':json.dumps(a)}))" 2>/dev/null || echo '{"answers":"[]"}')
  log "answer $req"; out=$W/cli-$n.txt
  node "$CLI" answer "$run" "$req" --value "$V" --agent "$AGENT" "${TIERS[@]}" --home "$H" > "$out" 2>&1
done
log "ended: $(grep -aoE '^run [0-9a-f-]+: .*' "$out" | tail -1)"
node "${C_TOOLS:-$C/tools}/metrics-c.mjs" "$H" "$run" "$W" > "$W/metrics.json"
P=$E/runs/$tag/$sc; rm -rf "$P"; mkdir -p "$P/logs"
[ -d "$WORK" ] && (cd "$WORK" && tar --exclude=.home -cf - .) | (cd "$P" && tar -xf -)
[ -d "$H/runs/$run/instances/root/data" ] && cp -r "$H/runs/$run/instances/root/data" "$P/logs/engine-files" 2>/dev/null
node "$CLI" inspect "$run" --home "$H" --history > "$P/logs/engine-history.txt" 2>&1 || true
cat "$W"/cli-*.txt > "$P/logs/engine-run.txt"
cp "$W"/expert/r*-questions.md "$W"/expert/r*-answers.json "$W/metrics.json" "$W/driver.log" "$W/params.json" "$P/logs/" 2>/dev/null
cp "$W/roles/calls.jsonl" "$W/roles/sessions.json" "$P/logs/" 2>/dev/null
log "staged $P"

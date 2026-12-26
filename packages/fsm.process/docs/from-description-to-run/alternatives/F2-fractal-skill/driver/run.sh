#!/usr/bin/env bash
# run.sh <tag> <scenario>: one F2 (fractal skill) session on a scenario, logged as stream-json, then metrics.json.
#   RUN_TIMEOUT (seconds, default 5400), SESSION_MODEL (default opus), CHECK_JOBS (default 1: two runs share 4 CPUs).
# After alternative A's driver: a narrow allowlist (writes only inside the work folder; Bash only for the skills' scripts,
# the CLI and read-only tools), plus the Agent tool for sub-agents. On a timeout the work stays (never lose work).
set -u; tag=$1; sc=$2
F=$(cd "$(dirname "$0")/.." && pwd); REPO=$(git -C "$F" rev-parse --show-toplevel)
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; W=$E/runs/$tag/$sc; B=$REPO/.claude/skills/fsm-process-from-description
mkdir -p "$W/logs"
sed -e "s#{{TAG}}#$tag#g; s#{{SCENARIO}}#$sc#g" "$F/driver/session-prompt.md" > "$W/logs/session-prompt.md"
export OWNER_CMD="$F/driver/expert.sh" EXPERT_SOURCE="$E/scenarios/$sc/source.md" CHECK_JOBS=${CHECK_JOBS:-1}
t0=$(date +%s); echo "$(date -u +%FT%TZ) start $tag $sc cpus=$(nproc)" >> "$W/logs/driver.log"
(cd "$REPO" && timeout "${RUN_TIMEOUT:-5400}" claude -p "$(cat "$W/logs/session-prompt.md")" --model "${SESSION_MODEL:-opus}" \
   --output-format stream-json --verbose --permission-mode default \
   --allowedTools "Read" "Glob" "Grep" "TodoWrite" "Agent" "Task" "Write(/$W/**)" "Edit(/$W/**)" \
     "Bash($B/scripts/check.sh:*)" "Bash(node $F/scripts/contract.mjs:*)" "Bash($F/scripts/ask-owner.sh:*)" \
     "Bash(node $REPO/packages/fsm.process/scripts/cli.mjs:*)" \
     "Bash(date:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(head:*)" "Bash(tail:*)" "Bash(grep:*)" "Bash(wc:*)" "Bash(mkdir:*)" "Bash(cp:*)" "Bash(diff:*)" "Bash(sed -n:*)" "Bash(tee:*)" \
   --disallowedTools "Skill" "WebFetch" "WebSearch" \
   > "$W/logs/session.jsonl" 2> "$W/logs/session.stderr")
rc=$?; echo $(( $(date +%s) - t0 )) > "$W/logs/wall-sec.txt"
echo "$(date -u +%FT%TZ) end rc=$rc" >> "$W/logs/driver.log"
node "$F/driver/metrics.mjs" "$W" | tee -a "$W/logs/driver.log"

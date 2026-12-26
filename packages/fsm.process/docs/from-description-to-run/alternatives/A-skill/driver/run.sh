#!/usr/bin/env bash
# run.sh <tag> <scenario>: one skill-v20 session on a scenario, logged as stream-json, then metrics.json.
#   RUN_TIMEOUT (seconds, default 5400), SESSION_MODEL (default opus), CHECK_JOBS (default 1: two runs share 4 CPUs).
# The session gets a narrow allowlist: writes only inside its work folder; Bash only for the skill's scripts, the CLI and
# read-only tools; anything else is refused (non-interactive), which the session logs as FRICTION. On a timeout its work stays where it is
# (never lose work) and the metrics say "no result".
set -u; tag=$1; sc=$2
A=$(cd "$(dirname "$0")/.." && pwd); REPO=$(git -C "$A" rev-parse --show-toplevel)
E=$REPO/packages/fsm.process/docs/from-description-to-run/evals; W=$E/runs/$tag/$sc
mkdir -p "$W/logs"; SK=$A/skill
sed -e "s#{{TAG}}#$tag#g; s#{{SCENARIO}}#$sc#g" "$A/driver/session-prompt.md" > "$W/logs/session-prompt.md"
export OWNER_CMD="$A/driver/expert.sh" EXPERT_SOURCE="$E/scenarios/$sc/source.md" CHECK_JOBS=${CHECK_JOBS:-1}
t0=$(date +%s); echo "$(date -u +%FT%TZ) start $tag $sc" >> "$W/logs/driver.log"
(cd "$REPO" && timeout "${RUN_TIMEOUT:-5400}" claude -p "$(cat "$W/logs/session-prompt.md")" --model "${SESSION_MODEL:-opus}" \
   --output-format stream-json --verbose --permission-mode default \
   --allowedTools "Read" "Glob" "Grep" "TodoWrite" "Write(/$W/**)" "Edit(/$W/**)" \
     "Bash($SK/scripts/check.sh:*)" "Bash($SK/scripts/ask-owner.sh:*)" "Bash(node $REPO/packages/fsm.process/scripts/cli.mjs:*)" \
     "Bash(date:*)" "Bash(ls:*)" "Bash(cat:*)" "Bash(head:*)" "Bash(tail:*)" "Bash(grep:*)" "Bash(wc:*)" "Bash(mkdir:*)" "Bash(cp:*)" "Bash(diff:*)" "Bash(sed -n:*)" "Bash(tee:*)" \
   --disallowedTools "Skill" "WebFetch" "WebSearch" \
   > "$W/logs/session.jsonl" 2> "$W/logs/session.stderr")
rc=$?; echo $(( $(date +%s) - t0 )) > "$W/logs/wall-sec.txt"
echo "$(date -u +%FT%TZ) end rc=$rc" >> "$W/logs/driver.log"
node "$A/driver/metrics.mjs" "$W" | tee -a "$W/logs/driver.log"

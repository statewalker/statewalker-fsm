#!/usr/bin/env bash
# check.sh <model.json> <work> [<source name>]: compile the model into <work>, then verify the library statically
# and with one stand-in run of the generated paths, and write RESULT.md. Nothing in <work> is edited by hand.
#   1. compile.ts: the model's schema and semantics (a problem stops here: fix the model), the library, the data check
#   2. cli validate --strict (logs/validate-strict.txt), cli scopes --flows, cli sequence (logs/sequence.txt)
#   3. the skill's check.sh: validate, build, layer 1 (routes), layer 2 (rules), then every generated path, stand-ins
#   4. compile.ts --report: RESULT.md
# Exit 1 when the model has problems or a check finds something; the library and RESULT.md are written either way
# once the model compiles.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; repo="$(cd "$here/../../../../../.." && pwd)"
model=$1; work=$2; src=${3:-source.md}
FSM_CLI=${FSM_CLI:-$repo/packages/fsm.process/scripts/cli.mjs}; export FSM_CLI
mkdir -p "$work"
[ -n "${D_LOG:-}" ] && echo "$(date +%s) check.sh" >> "$D_LOG"
node "$here/compiler/compile.ts" "$model" "$work" "$src" || exit 1
mkdir -p "$work/logs"
node "$FSM_CLI" validate "$work/processes" --strict > "$work/logs/validate-strict.txt" 2>&1; vs=$?
node "$FSM_CLI" scopes "$work/processes" --flows > "$work/logs/scopes.txt" 2>&1
node "$FSM_CLI" sequence "$work/processes" > "$work/logs/sequence.txt" 2>&1
sed 's/^/strict: /' "$work/logs/validate-strict.txt" | head -20
CHECK_LIMIT=${CHECK_LIMIT:-60} "$repo/.claude/skills/fsm-process-from-description/scripts/check.sh" "$work" > "$work/logs/check-run.txt" 2>&1; cs=$?
[ -f "$work/logs/check/summary.txt" ] || cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt" 2>/dev/null || { mkdir -p "$work/logs/check"; cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt"; }
grep -q "^validate: ok" "$work/logs/check-run.txt" || cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt"
cat "$work/logs/check/summary.txt"
node "$here/compiler/compile.ts" --report "$model" "$work" > /dev/null
[ $vs = 0 ] && [ $cs = 0 ] && ! [ -s "$work/logs/data.txt" ] && { echo "check: ok"; exit 0; }
echo "check: findings (above)"; exit 1

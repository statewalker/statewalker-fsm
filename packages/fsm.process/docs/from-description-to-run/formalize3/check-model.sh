#!/usr/bin/env bash
# check-model.sh <model.json> <scratch>: what check.sh finds in a model without running a path, in seconds: the model's
# own problems, then, on the library compiled into <scratch>, the engine's strict validation, the paths the generator
# cannot make, and the skill's route and rule layers. Prints the writer's findings, `[id] what is wrong`, and
# `model: ok` when none is left. The writer's kit/check.mjs runs it, so a model is repaired where it is written.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; repo=${F3_REPO:-"$(cd "$here/../../../../.." && pwd)"}
model=$1; work=$2
FSM_CLI=${FSM_CLI:-$repo/packages/fsm.process/scripts/cli.mjs}; export FSM_CLI
mkdir -p "$work"
out=$(node "$here/compiler/compile.ts" "$model" "$work" source.md) || { echo "$out"; exit 1; }
mkdir -p "$work/logs/check"
node "$FSM_CLI" validate "$work/processes" --strict > "$work/logs/validate-strict.txt" 2>&1
{ echo "validate: ok"; CHECK_LAYERS=1 "$repo/.claude/skills/fsm-process-from-description/scripts/check.sh" --routes --cases "$work"; } > "$work/logs/check/summary.txt" 2>&1
found=$(node "$here/compiler/findings.ts" "$model" "$work" --writer)
[ -z "$found" ] && { echo "model: ok"; exit 0; }
echo "$found"; echo "model: $(echo "$found" | grep -c '^\[') finding(s)"; exit 1

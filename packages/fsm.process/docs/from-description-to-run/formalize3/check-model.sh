#!/usr/bin/env bash
# check-model.sh <model.json> <scratch>: what check.sh finds in a model without running a path, in seconds: the model's
# own problems, then, on the library compiled into <scratch>, the engine's strict validation, the paths the generator
# cannot make, and the skill's route and rule layers. Prints the writer's findings, `[id] what is wrong`, and
# `model: ok` when none is left. The writer's kit/check.mjs runs it, so a model is repaired where it is written.
# A compiler too slow on a model says so and ends, or the writer would spend its time on the compiler.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; repo=${F3_REPO:-"$(cd "$here/../../../../.." && pwd)"}
model=$1; work=$2
FSM_CLI=${FSM_CLI:-$repo/packages/fsm.process/scripts/cli.mjs}; export FSM_CLI
mkdir -p "$work"
out=$(timeout "${F3_COMPILE_SEC:-180}" node "$here/compiler/compile.ts" "$model" "$work" source.md)
case $? in
  0) ;;
  124) echo "model: the compiler is too slow on this model (stopped after ${F3_COMPILE_SEC:-180}s): a fault of the compiler, not of the model. Leave model.json as it is, complete, and end your work: do not look for the cause."; exit 1 ;;
  *) echo "$out"; exit 1 ;;
esac
mkdir -p "$work/logs/check"
# how often the writer has checked, in every copy of the model: past a few, a branch without a test is let be
[ -n "${F3_TRIES:-}" ] && { echo x >> "$F3_TRIES"; grep -c x "$F3_TRIES" > "$work/logs/tries"; }
node "$FSM_CLI" validate "$work/processes" --strict > "$work/logs/validate-strict.txt" 2>&1
{ echo "validate: ok"; CHECK_LAYERS=1 timeout "${F3_LAYERS_SEC:-90}" "$repo/.claude/skills/fsm-process-from-description/scripts/check.sh" --routes --cases "$work"; } > "$work/logs/check/summary.txt" 2>&1
found=$(node "$here/compiler/findings.ts" "$model" "$work" --writer)
grep -q '^\[' <<< "$found" || { [ -n "$found" ] && echo "$found"; echo "model: ok"; exit 0; }
# a light first draft: the writer sees all that is found twice, then only what keeps the model from compiling; the rest
# comes back with the review's findings, to be fixed in one go
if [ -n "${F3_LIGHT:-}" ]; then
  echo x >> "$F3_LIGHT"
  if [ "$(grep -c x "$F3_LIGHT")" -gt 2 ]; then
    echo "model: ok, it compiles; $(echo "$found" | grep -c '^\[') finding(s) are left for the next round: hand the model in"; exit 0
  fi
fi
echo "$found"; echo "model: $(echo "$found" | grep -c '^\[') finding(s)"; exit 1

#!/usr/bin/env bash
# setup.sh: with SCRATCH set, makes $SCRATCH/repo (the repository without evals/, for the runs) and $SCRATCH/ev (the
# usual harness beside these scenarios; run-f3.mjs and eval-f3.sh find everything relative to it). Run it again freely.
set -eu
: "${SCRATCH:?a folder outside the checkout}"
R="$(cd "$(dirname "$0")/.." && pwd)"; E="$(cd "$R/.." && pwd)"; TOP="$(git -C "$R" rev-parse --show-toplevel)"
if [ ! -f "$SCRATCH/repo/COMMIT" ]; then
  mkdir -p "$SCRATCH/repo"
  tar cf - -C "$TOP" --exclude=.git --exclude='from-description-to-run/evals' --exclude=./apps --exclude=./site . | tar xf - -C "$SCRATCH/repo"
  git -C "$TOP" rev-parse HEAD > "$SCRATCH/repo/COMMIT"
fi
mkdir -p "$SCRATCH/ev/scenarios" "$SCRATCH/ev/runs"
cp -r "$E/harness" "$E/criteria.md" "$E/run-path.sh" "$SCRATCH/ev/"
cp -r "$R/scenarios/." "$SCRATCH/ev/scenarios/"
# the evaluator sees the scenario's source and expectations and the staged run, not the key
rm -f "$SCRATCH"/ev/scenarios/*/key.json
sed "s#packages/fsm.process/docs/from-description-to-run/evals/#$SCRATCH/ev/#g" "$E/evaluator-prompt.md" > "$SCRATCH/ev/evaluator-prompt.md"

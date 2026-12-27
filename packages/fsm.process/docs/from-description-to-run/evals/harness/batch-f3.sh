#!/usr/bin/env bash
# batch-f3.sh <repo copy> <tag> <scenario>…: run-f3.mjs then eval-f3.sh for each scenario, at most two at once.
# Resumable: a staged run is not made again, a scored one not scored again. Results: $SCRATCH/f3/<tag>.log
set -u
export repo=$1 tag=$2; shift 2
export H="$(cd "$(dirname "$0")" && pwd)"; mkdir -p "$SCRATCH/f3/$tag"
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c '
  [ -d "$H/../runs/$tag/{}" ] || node "$H/run-f3.mjs" "$repo" "$tag" {} >> "$SCRATCH/f3/$tag.log" 2>&1
  [ -n "${NO_EVAL:-}" ] || "$H/eval-f3.sh" "$tag" {} >> "$SCRATCH/f3/$tag.log" 2>&1'
echo "batch $tag done" >> "$SCRATCH/f3/$tag.log"

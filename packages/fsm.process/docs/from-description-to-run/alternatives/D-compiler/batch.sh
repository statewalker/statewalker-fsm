#!/usr/bin/env bash
# batch.sh <tag> <scenario>…: run each scenario (run.sh) then score it (eval.sh), at most two at a time.
set -u; tag=$1; shift; D="$(cd "$(dirname "$0")" && pwd)"; S=${SCRATCH:-/tmp/claude-0/s/803252319537/scratchpad}; mkdir -p "$S/batch"
export tag D S
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c '"$D/run.sh" "$tag" {} > "$S/batch/$tag-{}.run.txt" 2>&1; "$D/eval.sh" "$tag" {} > "$S/batch/$tag-{}.eval.txt" 2>&1; echo "$(date -u +%H:%M:%S) $tag {}: $(tail -1 "$S/batch/$tag-{}.run.txt") | $(tail -2 "$S/batch/$tag-{}.eval.txt" | tr "\n" " ")" >> "$S/batch/$tag.log"'

#!/usr/bin/env bash
# collect.sh: copies what may be kept of finished models and runs from $SCRATCH into <skill>/model and <skill>/runs.
set -u
cd "$(dirname "$0")/.."
for m in "$SCRATCH"/models/*/metrics.json; do
  d=$(dirname "$m"); k=$(basename "$d")
  grep -q '"end":"formalized"' "$m" && [ -d "$k" ] || continue
  mkdir -p "$k/model"
  cp "$m" "$d/out/model.json" "$d/out/RESULT.md" "$d/out/MAPPING.md" "$k/model/"
  for q in "$d"/expert/r*; do [ -f "$q" ] && cp "$q" "$k/model/"; done
done
for m in "$SCRATCH"/runs/*/*/metrics.json; do
  d=$(dirname "$m"); r=$(basename "$d"); c=$(basename "$(dirname "$d")")
  k=$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1]))["skill"])' "$m")
  t="$k/runs/$c/$r"; mkdir -p "$t"
  for f in metrics.json judged.json stages.jsonl work/report.md work/verdict.json work/results.json work/analysis.py; do
    [ -f "$d/$f" ] && cp "$d/$f" "$t/"
  done
  [ -d "$d/work/repo/.git" ] && git -C "$d/work/repo" diff > "$t/change.diff"
  [ -s "$t/change.diff" ] || rm -f "$t/change.diff"
done
cp "$SCRATCH/costs.jsonl" costs.jsonl
grep -rlE 'claude-(opus|sonnet|haiku|fable)-[0-9]' --exclude-dir=harness . && echo "model identifiers above"
true

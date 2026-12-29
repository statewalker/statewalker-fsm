#!/usr/bin/env bash
# collect.sh <tag> <scenario>: after run-f3.mjs: the library to $SCRATCH/lib for the judge, readers and plays; its model,
# reports and logs to ../runs (tiers instead of names of models); the run's and the experts' costs to costs.tsv.
set -eu
R="$(cd "$(dirname "$0")/.." && pwd)"; tag=$1 sc=$2; run=$SCRATCH/ev/runs/$tag/$sc; to=$R/runs/$tag/$sc
[ -d "$to" ] && { echo "$to is there"; exit 0; }
mkdir -p "$SCRATCH/lib/$tag/$sc" "$to/logs/expert"; cp -r "$run/." "$SCRATCH/lib/$tag/$sc/"
cp "$run/model.json" "$run/MAPPING.md" "$run/RESULT.md" "$run/LOG.md" "$to/"
cp "$run/logs/metrics.json" "$run/logs/findings.json" "$to/logs/" 2>/dev/null || true
cp "$run"/logs/review-*.json "$to/logs/" 2>/dev/null || true
for d in "$run"/logs/expert/r*/; do n=$(basename "$d"); cp "$d/questions.json" "$to/logs/expert/$n-questions.json"; cp "$d/answers.json" "$to/logs/expert/$n-answers.json"; done
node --input-type=module -e '
import { readFileSync, readdirSync, statSync } from "node:fs";
const { logCost } = await import(process.argv[1] + "/harness/agent.mjs");
const [run, label] = process.argv.slice(2);
const m = JSON.parse(readFileSync(run + "/logs/metrics.json"));
logCost("run " + label, "big+normal", m.costUsd, m.machineSec);
for (const d of readdirSync(run + "/logs/expert").filter((x) => /^r\d+$/.test(x))) {
  const j = [JSON.parse(readFileSync(run + "/logs/expert/" + d + "/reply.json"))].flat().find((x) => x.type === "result");
  logCost("expert " + d + " " + label, "normal", j.total_cost_usd, j.duration_ms / 1000);
}' "$R" "$run" "$tag $sc"
"$R/harness/tiers.sh" "$to"

#!/usr/bin/env bash
# evaluate.sh <tag> <scenario>: the usual evaluator (../harness/eval-f3.sh) on a staged run; keeps its report and cost
set -eu
R="$(cd "$(dirname "$0")/.." && pwd)"; tag=$1 sc=$2; to=$R/runs/$tag/$sc
env -u GH_TOKEN -u GITHUB_TOKEN "$SCRATCH/ev/harness/eval-f3.sh" "$tag" "$sc"
cp "$SCRATCH/ev/runs/$tag/$sc"/evaluation* "$to/"; "$R/harness/tiers.sh" "$to"
node --input-type=module -e '
import { readFileSync } from "node:fs";
const { logCost } = await import(process.argv[1]);
const c = JSON.parse(readFileSync(process.argv[2]));
logCost(process.argv[3], "big", c.cost ?? 0, (c.ms ?? 0) / 1000);' "$R/harness/agent.mjs" "$SCRATCH/f3-evals/$tag/$sc/cost.json" "evaluate $tag $sc"

#!/usr/bin/env bash
# bash tools/final-check.sh <fsmCli> <checkScript>: the merged library in out/, checked by code, as an evaluator checks it:
# validate --strict; check.sh --static --paths (reachability, rules, data flow; one generated path per end, branch and
# person loop), whose stand-in modules are then kept in out/processes so the export runs its own paths; the default
# check.sh out (validate, build, routes, cases, every path, the event lint); scopes --flows and sequence.
# out/logs/check/summary.txt: the static output, then "## default check" and the default check's summary.
set -u; cli=$1; check=$2; mkdir -p out/logs/check
# The stand-in modules an earlier round kept are the checker's, regenerated each run: remove them first (F1i3/s3: a
# stale index.ts named removed states, P3, and an older standins.ts imported a file the new checker writes, P6).
rm -f out/processes/*/scripted/index.ts out/processes/*/lib/standins.ts
node "$cli" validate --strict out/processes > out/logs/validate.txt 2>&1; echo "validate exit $?" >> out/logs/validate.txt
# The path generator can run for long on a large chart (F1i1/s4: no path after 12 minutes): bounded, then the static
# check alone, so the summary always has its static: line.
FSM_CLI="$cli" CHECK_JOBS=2 timeout ${PATHS_LIMIT:-480} bash "$check" --static --paths out > out/logs/check/static.out 2>&1; rc=$?; echo $rc > out/logs/check/exit.txt
if [ $rc = 124 ]; then FSM_CLI="$cli" bash "$check" --static out > out/logs/check/static.out 2>&1; echo "paths: not generated (the generator ran past ${PATHS_LIMIT:-480} s and was stopped)" | tee -a out/logs/check/static.txt >> out/logs/check/static.out; fi
cp out/logs/check/static.txt out/logs/static.txt 2>/dev/null || cp out/logs/check/static.out out/logs/static.txt
# Keep the generated stand-in modules (lib/standins.ts, scripted/index.ts) the static check wrote into its copy.
for d in out/.home/_paths/processes/*/; do p=$(basename "$d"); [ -d "out/processes/$p" ] || continue
  for f in lib/standins.ts scripted/index.ts scripted/standins.json scripted/standins.gen.json; do [ -f "$d$f" ] && { mkdir -p "out/processes/$p/$(dirname $f)"; cp "$d$f" "out/processes/$p/$f"; }; done; done
rm -rf out/.home
FSM_CLI="$cli" CHECK_JOBS=2 CHECK_LIMIT=${CHECK_LIMIT:-90} timeout 600 bash "$check" out > out/logs/check/default.out 2>&1
cp out/logs/check/summary.txt out/logs/check/default-summary.txt 2>/dev/null || cp out/logs/check/default.out out/logs/check/default-summary.txt
{ cat out/logs/static.txt; echo "## default check"; cat out/logs/check/default-summary.txt; } > out/logs/check/summary.txt
node "$cli" scopes --flows out/processes > out/logs/scopes.txt 2>&1
{ echo '```mermaid'; node "$cli" sequence out/processes 2>&1; echo '```'; } > out/logs/sequence.md
rm -rf out/.home
echo "final-check done: $(head -1 out/logs/check/summary.txt)"

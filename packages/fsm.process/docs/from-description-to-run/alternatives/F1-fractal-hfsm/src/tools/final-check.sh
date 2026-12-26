#!/usr/bin/env bash
# bash tools/final-check.sh <fsmCli> <checkScript>: the merged library in out/, checked by code: validate --strict,
# check.sh --static --paths (reachability, rules, data flow; one generated path per end, branch and person loop),
# scopes --flows and sequence. Outputs in out/logs/; out/logs/check/summary.txt is the static check's output.
set -u; cli=$1; check=$2; mkdir -p out/logs/check
node "$cli" validate --strict out/processes > out/logs/validate.txt 2>&1; echo "validate exit $?" >> out/logs/validate.txt
FSM_CLI="$cli" CHECK_JOBS=2 bash "$check" --static --paths out > out/logs/check/static.out 2>&1; echo $? > out/logs/check/exit.txt
cp out/logs/check/static.txt out/logs/check/summary.txt 2>/dev/null || cp out/logs/check/static.out out/logs/check/summary.txt
node "$cli" scopes --flows out/processes > out/logs/scopes.txt 2>&1
{ echo '```mermaid'; node "$cli" sequence out/processes 2>&1; echo '```'; } > out/logs/sequence.md
rm -rf out/.home
echo "final-check done: $(head -1 out/logs/check/summary.txt)"

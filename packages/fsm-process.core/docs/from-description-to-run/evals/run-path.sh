#!/usr/bin/env bash
# Runs one path of a process and prints how it ended.
#   run-path.sh <library> <process> <answers.json> <home> [<agent>] [<timeout seconds>]
# The answers are played in order; stdin stays open until the run prints "ended (", then the CLI
# is told to quit (closing stdin early can stop the CLI while an agent works). The full output is
# <home>.txt; the last line printed is "ended (<event>)" or "NOT ENDED".
set -u
lib=$1 process=$2 answers=$3 home=$4 agent=${5:-scripted} limit=${6:-300}
cli="$(cd "$(dirname "$0")/../../.." && pwd)/scripts/cli.mjs"
out="$home.txt"; rm -rf "$home"; mkdir -p "$(dirname "$home")"; : > "$out"
( for _ in $(seq 1 $((limit * 2))); do grep -q "ended (" "$out" && break; sleep 0.5; done; echo quit ) \
  | node "$cli" run "$process" --library "$lib" --answers "$answers" --home "$home" --agent "$agent" > "$out" 2>&1
grep -o "ended ([a-zA-Z]*)" "$out" | tail -1 || echo "NOT ENDED"

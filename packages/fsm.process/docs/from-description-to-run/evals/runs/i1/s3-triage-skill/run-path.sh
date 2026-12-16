#!/usr/bin/env bash
# Runs one path: ./run-path.sh <nn> <path>. Sends quit once the run ended (or after 60 s).
cd "$(dirname "$0")"
FSM="node ../../../../../../scripts/cli.mjs"
out="logs/$1-run-$2.txt"; rm -rf ".home/$2"; : > "$out"
( for i in $(seq 1 120); do grep -q "ended (" "$out" && break; sleep 0.5; done; echo quit ) \
  | $FSM run Triage --library processes --answers "paths/$2.json" --home ".home/$2" > "$out" 2>&1
grep -o "ended ([a-zA-Z]*)" "$out" | tail -1 || echo "NOT ENDED"

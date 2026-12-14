#!/usr/bin/env bash
# Validates, builds and runs every path of a work folder, one path at a time.
#   check.sh <work> [<agent>]          agent: scripted (default), claude, codex
# Each <work>/paths/<name>.json holds { "process": "<Root>", "expect": "<end event>", "route": ["<State>", …]?, "params": {…}?, "answers": [...] }.
# "route" (optional): states the root must enter in this order, others may come between; the route taken is in the log.
# Prints one line per path (PASS, FAIL or NOT ENDED) and exits 1 when any path does not pass.
# Full outputs: <work>/logs/check/<name>.txt, the PASS/FAIL lines also in summary.txt; run homes: <work>/.home/<name> (fresh each time).
set -u
work=$(cd "$1" && pwd); agent=${2:-scripted}
cli="$(cd "$(dirname "$0")/../../../.." && pwd)/packages/fsm-process.core/scripts/cli.mjs"
logs="$work/logs/check"; mkdir -p "$logs"; status=0
node "$cli" validate "$work/processes" > "$logs/validate.txt" 2>&1
if ! grep -q "^valid:" "$logs/validate.txt" || grep -qE "^(error|warning)" "$logs/validate.txt"; then
  echo "VALIDATE FAILED (logs/check/validate.txt):"; grep -E "^(error|warning)" "$logs/validate.txt" | head -20; exit 1
fi
rm -rf "$work/.home/_build"
node "$cli" build "$work/processes" --home "$work/.home/_build" > "$logs/build.txt" 2>&1 || {
  echo "BUILD FAILED (logs/check/build.txt)"; tail -5 "$logs/build.txt"; exit 1; }
echo "validate: ok; build: ok"
exec > >(tee "$logs/summary.txt")
for file in "$work"/paths/*.json; do
  name=$(basename "$file" .json)
  read -r process expect < <(node -e 'const p=require(process.argv[1]);console.log(p.process,p.expect)' "$file")
  params=$(node -e 'console.log(JSON.stringify(require(process.argv[1]).params ?? {}))' "$file")
  home="$work/.home/$name"; out="$logs/$name.txt"; rm -rf "$home"; : > "$out"
  ( for _ in $(seq 1 600); do grep -q "ended (" "$out" && break; sleep 0.5; done; echo quit ) \
    | node "$cli" run "$process" --library "$work/processes" --answers "$file" --params "$params" --home "$home" --agent "$agent" > "$out" 2>&1
  got=$(grep -o "ended ([a-zA-Z]*)" "$out" | tail -1 | sed 's/ended (\(.*\))/\1/')
  if [ -z "$got" ]; then echo "NOT ENDED  $name (expected $expect; see logs/check/$name.txt and inspect)"; status=1
  elif [ "$got" != "$expect" ]; then echo "FAIL       $name (expected $expect, got $got)"; status=1
  elif ! node "$(dirname "$0")/route.mjs" "$home" "$file" >> "$out" 2>&1; then
    echo "FAIL       $name (route: $(grep '^missing' "$out" | tail -1))"; status=1
  else echo "PASS       $name ($got)"; fi
done
exit $status

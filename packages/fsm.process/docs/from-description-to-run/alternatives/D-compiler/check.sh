#!/usr/bin/env bash
# check.sh <model.json> <work> [<source name>]: compile the model into <work>, then verify the library statically
# and with one stand-in run of the generated paths, and write RESULT.md. Nothing in <work> is edited by hand.
#   1. compile.ts: the model's schema and semantics (a problem stops here: fix the model), the library, the data check
#   2. cli validate --strict (logs/validate-strict.txt), cli scopes --flows, cli sequence (logs/sequence.txt)
#   3. the skill's check.sh: validate, build, layer 1 (routes), layer 2 (rules), then every generated path, stand-ins
#   4. compile.ts --report: RESULT.md
# Exit 1 when the model has problems or a check finds something; the library and RESULT.md are written either way
# once the model compiles.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; repo=${D_REPO:-"$(cd "$here/../../../../../.." && pwd)"}
model=$1; work=$2; src=${3:-source.md}
FSM_CLI=${FSM_CLI:-$repo/packages/fsm.process/scripts/cli.mjs}; export FSM_CLI
mkdir -p "$work"
[ -n "${D_LOG:-}" ] && echo "$(date +%s) check.sh" >> "$D_LOG"
node "$here/compiler/compile.ts" "$model" "$work" "$src" || exit 1
mkdir -p "$work/logs"
node "$FSM_CLI" validate "$work/processes" --strict > "$work/logs/validate-strict.txt" 2>&1; vs=$?
node "$FSM_CLI" scopes "$work/processes" --flows > "$work/logs/scopes.txt" 2>&1
node "$FSM_CLI" sequence "$work/processes" > "$work/logs/sequence.txt" 2>&1
sed 's/^/strict: /' "$work/logs/validate-strict.txt" | head -20
# the fakes' setup runs once in a scratch copy: a failing setup.sh is a finding (check.sh's paths would hide it)
if [ -f "$work/fixtures/setup.sh" ]; then
  fx=$(mktemp -d); cp -r "$work/fixtures/." "$fx/"
  if ! (cd "$fx" && WORK="$work" sh setup.sh) > "$work/logs/setup.txt" 2>&1; then echo "FIXTURE fixtures/setup.sh fails: $(tail -1 "$work/logs/setup.txt")" | tee -a "$work/logs/data.txt"; fi
  rm -rf "$fx"
fi
CHECK_LIMIT=${CHECK_LIMIT:-60} "$repo/.claude/skills/fsm-process-from-description/scripts/check.sh" "$work" > "$work/logs/check-run.txt" 2>&1; cs=$?
[ -f "$work/logs/check/summary.txt" ] || cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt" 2>/dev/null || { mkdir -p "$work/logs/check"; cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt"; }
grep -q "^validate: ok" "$work/logs/check-run.txt" || cp "$work/logs/check-run.txt" "$work/logs/check/summary.txt"
# layer findings advise: the paths run all the same, so their results are seen beside the findings
if grep -q "^LAYERS FAILED" "$work/logs/check/summary.txt"; then
  cp "$work/logs/check/summary.txt" "$work/logs/check/layers.txt"
  CHECK_LAYERS=0 CHECK_LIMIT=${CHECK_LIMIT:-60} "$repo/.claude/skills/fsm-process-from-description/scripts/check.sh" "$work" > "$work/logs/check-run-paths.txt" 2>&1
  { cat "$work/logs/check/layers.txt"; echo "(the paths, run all the same with CHECK_LAYERS=0:)"; grep -E "^(PASS|FAIL|NOT ENDED|REFUSED|AMBIGUOUS)" "$work/logs/check/summary.txt"; } > "$work/logs/check/summary.all.txt"
  cp "$work/logs/check/summary.all.txt" "$work/logs/check/summary.txt"; cs=1
fi
# a speculative generated path that does not pass is dropped (paths/ keeps the others), with its line in logs/speculative.txt
: > "$work/logs/speculative.txt"
for name in $(node -e 'try{for(const n of require(process.argv[1]).speculative??[])console.log(n)}catch{}' "$work/logs/compile.json"); do
  line=$(grep -E "^(FAIL|NOT ENDED|REFUSED) +$name " "$work/logs/check/summary.txt" | head -1)
  [ -n "$line" ] || continue
  echo "$name: $line" >> "$work/logs/speculative.txt"; mkdir -p "$work/logs/dropped-paths"; mv "$work/paths/$name.json" "$work/logs/dropped-paths/"
  grep -vE "^(FAIL|NOT ENDED|REFUSED) +$name |^    " "$work/logs/check/summary.txt" > "$work/logs/check/summary.tmp"; mv "$work/logs/check/summary.tmp" "$work/logs/check/summary.txt"
  grep -v "path \`$name\`" "$work/MAPPING.md" > "$work/MAPPING.tmp"; mv "$work/MAPPING.tmp" "$work/MAPPING.md"
done
[ -s "$work/logs/speculative.txt" ] && sed 's/^/dropped speculative path /' "$work/logs/speculative.txt"
cat "$work/logs/check/summary.txt"
node "$here/compiler/compile.ts" --report "$model" "$work" > /dev/null
# a path line other than PASS is a finding; AMBIGUOUS (two generated paths the checks cannot tell apart) only advises
grep -qE "^(FAIL|NOT ENDED|REFUSED|LAYERS FAILED|VALIDATE FAILED|BUILD FAILED|REPLAY)" "$work/logs/check/summary.txt" || cs=0
[ $vs = 0 ] && [ $cs = 0 ] && ! [ -s "$work/logs/data.txt" ] && { echo "check: ok"; exit 0; }
echo "check: findings (above)"; exit 1

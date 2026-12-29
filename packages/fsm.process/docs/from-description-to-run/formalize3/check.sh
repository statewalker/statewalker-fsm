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
here="$(cd "$(dirname "$0")" && pwd)"; repo=${F3_REPO:-"$(cd "$here/../../../../.." && pwd)"}
model=$1; work=$2; src=${3:-source.md}
FSM_CLI=${FSM_CLI:-$repo/packages/fsm.process/scripts/cli.mjs}; export FSM_CLI
mkdir -p "$work"
[ -n "${F3_LOG:-}" ] && echo "$(date +%s) check.sh" >> "$F3_LOG"
node "$here/compiler/compile.ts" "$model" "$work" "$src" || exit 1
mkdir -p "$work/logs"
node "$FSM_CLI" validate "$work/processes" --strict > "$work/logs/validate-strict.txt" 2>&1
node "$FSM_CLI" scopes "$work/processes" --flows > "$work/logs/scopes.txt" 2>&1
node "$FSM_CLI" sequence "$work/processes" > "$work/logs/sequence.txt" 2>&1
sed 's/^/strict: /' "$work/logs/validate-strict.txt" | head -20
# the fakes' setup runs once in a scratch copy: a failing setup.sh is a finding (check.sh's paths would hide it)
if [ -f "$work/fixtures/setup.sh" ]; then
  fx=$(mktemp -d); cp -r "$work/fixtures/." "$fx/"
  if ! (cd "$fx" && WORK="$work" sh setup.sh) > "$work/logs/setup.txt" 2>&1; then echo "FIXTURE fixtures/setup.sh fails: $(tail -1 "$work/logs/setup.txt")" | tee -a "$work/logs/data.txt"; fi
  rm -rf "$fx"
fi
skill="$repo/.claude/skills/fsm-process-from-description/scripts/check.sh"; export CHECK_LIMIT=${CHECK_LIMIT:-60}
# Long timers are tested in copies whose timers pass at once (compiler/short.ts); only the clock differs, so the
# routes and rules layers hold for the library too. Paths no long timer ends run in the first copy, the rest in the second.
has() { node -e 'const s=require(process.argv[1]).short;process.exit((process.argv[2]==="waits"?s.waits:s.expiry.length)?0:1)' "$work/logs/compile.json" "$1"; }
target=$work
if has waits || has expiry; then target=$work/.home/short-waits; node "$here/compiler/short.ts" "$work" "$target" waits | tee -a "$work/logs/data.txt"; [ "${PIPESTATUS[0]}" = 0 ] || exit 1; fi
"$skill" "$target" > "$work/logs/check-run.txt" 2>&1
[ -f "$target/logs/check/summary.txt" ] || { mkdir -p "$target/logs/check"; cp "$work/logs/check-run.txt" "$target/logs/check/summary.txt"; }
grep -q "^validate: ok" "$work/logs/check-run.txt" || cp "$work/logs/check-run.txt" "$target/logs/check/summary.txt"
# layer findings advise: the paths run all the same, so their results are seen beside the findings
if grep -q "^LAYERS FAILED" "$target/logs/check/summary.txt"; then
  cp "$target/logs/check/summary.txt" "$target/logs/check/layers.txt"
  CHECK_LAYERS=0 "$skill" "$target" > "$work/logs/check-run-paths.txt" 2>&1
  { cat "$target/logs/check/layers.txt"; echo "(the paths, run all the same with CHECK_LAYERS=0:)"; grep -E "^(PASS|FAIL|NOT ENDED|REFUSED|AMBIGUOUS)" "$target/logs/check/summary.txt"; } > "$target/logs/check/summary.all.txt"
  cp "$target/logs/check/summary.all.txt" "$target/logs/check/summary.txt"
fi
if has expiry; then
  late=$work/.home/short-deadlines; node "$here/compiler/short.ts" "$work" "$late" deadlines || exit 1
  CHECK_LAYERS=0 "$skill" "$late" > "$work/logs/check-run-deadlines.txt" 2>&1
  { echo "(the paths a deadline ends, the timers shortened:)"; grep -E "^(PASS|FAIL|NOT ENDED|REFUSED|VALIDATE FAILED|BUILD FAILED|    )" "$work/logs/check-run-deadlines.txt" || echo "BUILD FAILED: no path ran (logs/check-run-deadlines.txt)"; } >> "$target/logs/check/summary.txt"
  cp -n "$late"/logs/check/* "$target/logs/check/" 2>/dev/null
fi
# a path on which time passes in a library with storylines: a copy of its own, in which just its timers pass at once
for name in $(node -e 'console.log(Object.keys(require(process.argv[1]).short?.timed??{}).join("\n"))' "$work/logs/compile.json"); do
  timed=$work/.home/short-$name; node "$here/compiler/short.ts" "$work" "$timed" "$name" || exit 1
  CHECK_LAYERS=0 "$skill" "$timed" > "$work/logs/check-run-$name.txt" 2>&1
  { echo "(\`$name\`, with the timers it waits for shortened:)"; grep -E "^(PASS|FAIL|NOT ENDED|REFUSED|VALIDATE FAILED|BUILD FAILED|    )" "$work/logs/check-run-$name.txt" || echo "BUILD FAILED: no path ran (logs/check-run-$name.txt)"; } >> "$target/logs/check/summary.txt"
  cp -n "$timed"/logs/check/* "$target/logs/check/" 2>/dev/null
done
[ "$target" = "$work" ] || { rm -rf "$work/logs/check"; cp -r "$target/logs/check" "$work/logs/check"; }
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
# every check's output as one list (compiler/findings.ts): clean when nothing is left for the writer or the compiler
node "$here/compiler/findings.ts" "$model" "$work" --json > "$work/logs/findings.json"; open=$?
node "$here/compiler/findings.ts" "$model" "$work" | grep -v "^note" | cut -c1-400
[ $open = 0 ] && { echo "check: ok"; exit 0; }
echo "check: findings (above)"; exit 1

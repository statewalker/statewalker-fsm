#!/usr/bin/env bash
# The fast lane of check.sh (batch.mjs) says what the paths run one by one say, on skill-tests/purchase:
#   bash packages/fsm.process/docs/from-description-to-run/evals/skill-tests/batch.test.sh      FSM_CLI: the CLI (default: the repository's)
# a clean library; one with a path that expects another end, one whose variables are wrong and one that never ends;
# and a CLI that does not stop. Prints one line per case (ok or FAIL) and exits 1 when any fails. About a minute.
set -u
here="$(cd "$(dirname "$0")" && pwd)"; root="$(cd "$here/../../../../../.." && pwd)"
scripts="$root/.claude/skills/fsm-process-from-description/scripts"
export FSM_CLI=${FSM_CLI:-"$root/packages/fsm.process/scripts/cli.mjs"} CHECK_LAYERS=0
tmp=$(mktemp -d "${TMPDIR:-/tmp}/batch-test.XXXXXX"); trap 'rm -rf "${tmp:?}"' EXIT
fails=0
is() { if [ "$2" = "$3" ]; then echo "ok    $1"; else echo "FAIL  $1"; diff <(echo "$2") <(echo "$3") | sed 's/^/        /' | head -12; fails=$((fails + 1)); fi; }
edit() { node -e 'const fs=require("fs");const f=process.argv[1];const p=JSON.parse(fs.readFileSync(f,"utf8"));eval(process.argv[2]);fs.writeFileSync(f,JSON.stringify(p))' "$1" "$2"; }

cp -r "$here/purchase" "$tmp/clean"; cp -r "$here/purchase" "$tmp/faulty"
three=($(ls "$tmp/faulty/paths" | head -3))
edit "$tmp/faulty/paths/${three[0]}" 'p.expect="elsewhere"'
edit "$tmp/faulty/paths/${three[1]}" 'p.vars={...p.vars,noSuch:"value"}'
edit "$tmp/faulty/paths/${three[2]}" 'p.answers=[]'
for w in clean faulty; do cp -r "$tmp/$w" "$tmp/$w-0"
  CHECK_BATCH=0 bash "$scripts/check.sh" "$tmp/$w-0" > "$tmp/$w-0.txt" 2>&1 &
  bash "$scripts/check.sh" "$tmp/$w" > "$tmp/$w.txt" 2>&1 & done
wait
all=$(ls "$tmp/clean/paths" | wc -l)
is "a clean library: the same lines" "$(cat "$tmp/clean-0.txt")" "$(cat "$tmp/clean.txt")"
is "a clean library: every path passes in the fast lane" "$all" "$(grep -c '^PASS ' "$tmp/clean/logs/check/batch.log")"
is "three faulty paths: the same lines" "$(cat "$tmp/faulty-0.txt")" "$(cat "$tmp/faulty.txt")"
is "three faulty paths: left to be run on their own" "$(printf 'left %s\n' "${three[@]%.json}" | sort)" "$(grep '^left ' "$tmp/faulty/logs/check/batch.log" | sort)"

echo 'export const main = () => new Promise(() => setInterval(() => {}, 1000));' > "$tmp/stuck.mjs"; mkdir -p "$tmp/logs"
out=$(BATCH_LIMIT=500 timeout 20 node "$scripts/batch.mjs" "$tmp/clean" "$tmp/stuck.mjs" "$tmp/logs" 2 "${three[0]%.json}"); st=$?
is "a run that never stops ends the batch" "0 stopped: ${three[0]%.json} is over its time; the paths without a PASS are left" "$st $out"
exit $((fails > 0))

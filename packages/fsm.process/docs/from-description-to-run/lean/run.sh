#!/usr/bin/env bash
# run.sh <work>: everything the README reports, in about a minute: the two processes compiled, translated and proved;
# each break; Z3 over the same charts.
#   LEAN     the `lean` command (default: on the PATH)
#   Z3_FROM  a package.json beside a node_modules with z3-solver; unset: the Z3 part is left out
#   CHECKS   1: also the formalizer's own check.sh on the broken models (12 s each)
set -u
here=$(cd "$(dirname "$0")" && pwd); f3=$here/../formalize3; runs=$here/../evals/runs
mkdir -p "$1"; work=$(cd "$1" && pwd); lean=${LEAN:-lean}
ts() { node --experimental-transform-types --no-warnings "$@"; }
# one library, translated and proved in <dir>/lean: one line a file, with the steps no proof is left for
prove() { # <dir> <s1|s8> <modules...>
  local dir=$1 kind=$2 m t; shift 2; mkdir -p "$dir/lean"; cp "$here/Fsm.lean" "$here/$kind"/*.lean "$dir/lean/"
  for p in "$dir"/processes/*/; do ts "$here/gen.ts" "$p" > "$dir/lean/$(basename "$p").lean" 2>> "$dir/lean/gen.txt"; done
  for m in Fsm "$@"; do
    t=$(date +%s%N)
    if (cd "$dir/lean" && LEAN_PATH=. "$lean" -o "$m.olean" "$m.lean" > "$m.out" 2>&1); then r=ok; grep -q sorry "$dir/lean/$m.out" && r="NOT PROVED (sorry)"; elif grep -q "unknown module prefix\|does not exist\|No such file\|no such file" "$dir/lean/$m.out"; then r="left out, a part it needs fails"; else r="FAILS"; fi
    echo "lean  $m: $r, $(( ($(date +%s%N) - t) / 1000000 )) ms $(grep -oE '^case \w+' "$dir/lean/$m.out" | sort -u | tr '\n' ' ')"
  done
}
z3() { [ -n "${Z3_FROM:-}" ] && ts "$here/smt.ts" "$1" "$2" | sed 's/^/z3    /'; }
s1() { prove "$1" s1 PurchaseRequest Contract Proof; z3 "$1/processes/PurchaseRequest" "$here/s1/criteria.json"; }
s8() { prove "$1" s8 TeamPart Onboarding Contract Parent Child Whole; z3 "$1/processes/Onboarding" "$here/s8/criteria.json"; }
job() { local name=$1; shift; "$@" > "$work/$name.txt" 2>&1; }

node "$f3/compiler/compile.ts" "$runs/c1/s1-purchase-request/model.json" "$work/s1" source.md > /dev/null
node "$f3/compiler/compile.ts" "$runs/r3/s8-onboarding/model.json" "$work/s8" source.md > /dev/null
ts "$here/s1/break.ts" "$runs/c1/s1-purchase-request/model.json" "$work"
models="wrong-bound edit-goes-on price-at-order first-amount"
for b in $models; do node "$f3/compiler/compile.ts" "$work/$b/model.json" "$work/$b" source.md > "$work/$b/compile.txt" & done; wait
ts "$here/break-chart.ts" "$work/s1/processes" "$work/large-to-order/processes" large-to-order
for b in parent-any-end parent-third-round child-late-confirms; do ts "$here/break-chart.ts" "$work/s8/processes" "$work/$b/processes" $b; done
for q in s1/processes/PurchaseRequest s8/processes/TeamPart s8/processes/Onboarding; do
  [ -n "${Z3_FROM:-}" ] && ts "$here/smt.ts" "$work/$q" --agree 40 > "$work/agree-$(basename $q).txt" 2>&1 &
done
job s1 s1 "$work/s1" & job s8 s8 "$work/s8" & wait
job large-to-order s1 "$work/large-to-order"
for b in $models; do job $b s1 "$work/$b" & done; wait
for b in parent-any-end parent-third-round child-late-confirms; do job $b s8 "$work/$b" & done; wait
if [ -n "${CHECKS:-}" ]; then
  mkdir -p "$work/original"; cp "$runs/c1/s1-purchase-request/model.json" "$work/original/"
  for b in original $models; do ("$f3/check.sh" "$work/$b/model.json" "$work/$b/checks" > "$work/$b/checks.txt" 2>&1; echo "own checks: exit $?, $(grep -c '^PASS' "$work/$b/checks.txt") paths pass; $(grep '^writer' "$work/$b/checks.txt" | cut -c1-60 | tr '\n' ' ')" >> "$work/$b.txt") & done; wait
fi
cat "$work"/agree-*.txt 2>/dev/null
for n in s1 large-to-order original $models s8 parent-any-end parent-third-round child-late-confirms; do [ -f "$work/$n.txt" ] && { echo "== $n"; cat "$work/$n.txt"; }; done

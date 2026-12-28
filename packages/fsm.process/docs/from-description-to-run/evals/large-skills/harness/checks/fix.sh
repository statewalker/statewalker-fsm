#!/usr/bin/env bash
# fix.sh <work>: the changed test files pass with the fix, and at least one of their tests fails without it.
set -u
cd "$1/repo" || exit 1
export PYTHONDONTWRITEBYTECODE=1 PYTHONPATH="$PWD/src:$PWD"
mapfile -t tests < <(git status --porcelain --untracked-files=all | cut -c4- | grep -E '(^|/)test_[^/]*\.py$')
mapfile -t source < <(git diff --name-only | grep -E '\.py$' | grep -vE '(^|/)test_[^/]*\.py$')
[ ${#tests[@]} -gt 0 ] || { echo "no test file was added or changed"; exit 1; }
[ ${#source[@]} -gt 0 ] || { echo "no source file was changed"; exit 1; }
python -m pytest -q -p no:cacheprovider "${tests[@]}" 2>&1 | tail -15
[ "${PIPESTATUS[0]}" = 0 ] || { echo "the tests fail with the fix"; exit 1; }
copy=$(mktemp -d)
git archive HEAD | tar -x -C "$copy"
for t in "${tests[@]}"; do mkdir -p "$copy/$(dirname "$t")"; cp "$t" "$copy/$t"; done
cp src/_pytest/_version.py "$copy/src/_pytest/" 2>/dev/null
cd "$copy" && PYTHONPATH="$copy/src:$copy" python -m pytest -q -p no:cacheprovider "${tests[@]}" >/dev/null 2>&1
code=$?
[ $code = 1 ] || { echo "no test fails without the fix (pytest ended with $code)"; exit 1; }

#!/bin/sh
# pipe.sh <folder of runs of one tier>: is the --json output of short-flag whole when it is long and read slowly?
t=$(mktemp -d)
cd "$t" || exit 1
printf 'a b\\n' > a
for f in "$1"/*/short-flag-*/work/tally.mjs; do
  r=${f#"$1"/}
  # shellcheck disable=SC2046
  if unshare -n node "$f" --json $(yes a | head -5000) | (sleep 1; cat) | node -e 'JSON.parse(require("fs").readFileSync(0))' 2> /dev/null; then
    echo "${r%/work*} whole"
  else
    echo "${r%/work*} cut"
  fi
done

#!/usr/bin/env bash
# SQL backends again with cached prepared statements (the first harness leaked native memory).
cd "$(dirname "$0")"
while ! grep -q "done A-100k" results/runall-4.log 2>/dev/null; do sleep 30; done
wrjob() { local b=$1 name=$2; shift 2; local res=results/wr2-$b-$name.json
  timeout 1800 node --max-old-space-size=6000 wr.mjs $b out/wr-$b-$name "$@" > $res 2> results/wr2-$b-$name.err
  echo "done $b $name rc=$?"; rm -rf "./out/wr-$b-$name"; }
wrjob sql-raw A-d1-s1-10k 1 1 100 10000 1 -
wrjob sql-native A-d1-s1-10k 1 1 100 10000 1 -
wrjob files-do-sqlite A-d1-s1-10k 1 1 100 10000 1 gc
wrjob sql-native D-d1-s1000-3k 1 1000 100 3000 1 -
wrjob sql-raw D-d1-s1000-10k 1 1000 100 10000 1 -
wrjob files-do-sqlite D-d1-s1000-10k 1 1000 100 10000 1 gc
wrjob files-do-sqlite B-d10-s1-10k 10 1 100 10000 1 gc
wrjob sql-native B-d10-s1-10k 10 1 100 10000 1 -
wrjob files-do-sqlite G-d3-chunk1MiB-10k 3 1 8700 10000 1 gc
echo ALLDONE

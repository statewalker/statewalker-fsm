#!/usr/bin/env bash
# webrun-vcs matrix. Each line: backend name depth siblings chunk steps every gc
cd "$(dirname "$0")"
while read -r b name d s c n e g; do
  [ -z "$b" ] && continue
  res=results/wr-$b-$name.json
  timeout 900 node --max-old-space-size=8000 wr.mjs $b out/wr-$b-$name $d $s $c $n $e $g > $res 2> results/wr-$b-$name.err
  echo "done $b $name rc=$?"
  rm -rf out/wr-$b-$name
done <<'LIST'
files-node A-d1-s1-10k 1 1 100 10000 1 gc
mem-raw A-d1-s1-10k 1 1 100 10000 1 -
sql-raw A-d1-s1-10k 1 1 100 10000 1 -
sql-native A-d1-s1-10k 1 1 100 10000 1 -
files-do-sqlite A-d1-s1-10k 1 1 100 10000 1 gc
files-node D-d1-s1000-10k 1 1000 100 10000 1 gc
mem-raw D-d1-s1000-10k 1 1000 100 10000 1 -
sql-raw D-d1-s1000-10k 1 1000 100 10000 1 -
sql-native D-d1-s1000-10k 1 1000 100 10000 1 -
files-do-sqlite D-d1-s1000-10k 1 1000 100 10000 1 gc
files-node B-d10-s1-10k 10 1 100 10000 1 gc
sql-native B-d10-s1-10k 10 1 100 10000 1 -
files-do-sqlite B-d10-s1-10k 10 1 100 10000 1 gc
files-node C-d100-s1-2k 100 1 100 2000 1 gc
files-node E-d10-s1000-10k 10 1000 100 10000 1 gc
files-node G-d3-chunk1MiB-10k 3 1 8700 10000 1 gc
sql-native G-d3-chunk1MiB-10k 3 1 8700 10000 1 -
files-do-sqlite G-d3-chunk1MiB-10k 3 1 8700 10000 1 gc
files-node HA-d1-s1-every100 1 1 100 100000 100 gc
files-node HD-d1-s1000-every100 1 1000 100 100000 100 gc
files-node HG-d3-chunk1MiB-every100 3 1 8700 100000 100 gc
files-node A-d1-s1-100k 1 1 100 100000 1 gc
LIST
echo ALLDONE

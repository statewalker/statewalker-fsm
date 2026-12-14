#!/usr/bin/env bash
# Reference matrix with the real git CLI. Each line: name depth siblings chunk steps every
cd "$(dirname "$0")"
while read -r name d s c n e; do
  [ -z "$name" ] && continue
  out=out/$name; res=results/git-$name.jsonl
  node gitref.mjs $out $d $s $c $n $e > $res
  p=""; for ((i=1;i<d;i++)); do p+=$(printf "l%02d/" $i); done; p+="i0000/snapshot.json"
  ./gitmeasure.sh $out "$p" >> $res 2>&1
  rm -rf $out
  echo "done $name"
done <<'LIST'
A-d1-s1 1 1 100 100000 1
D-d1-s1000 1 1000 100 100000 1
B-d10-s1 10 1 100 100000 1
C-d100-s1 100 1 100 10000 1
F-d100-s1000 100 1000 100 10000 1
E-d10-s1000 10 1000 100 100000 1
G-d3-s1-chunk1MiB 3 1 8700 10000 1
HA-d1-s1-every100 1 1 100 100000 100
HD-d1-s1000-every100 1 1000 100 100000 100
HG-d3-s1-chunk1MiB-every100 3 1 8700 100000 100
LIST

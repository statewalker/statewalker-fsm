#!/bin/sh
# scores each made design that has no result yet, one after the other (each uses three processes)
cd "$(dirname "$0")"
for d in ../made/checkout/* ../made/assembly/*; do
  p=$(basename "$(dirname "$d")"); n=$(basename "$d"); [ -f "$d/made.json" ] || continue
  case $n in
    *-changed*) [ -f "../results/$p-$n-changed.json" ] || node score.mjs $p $d 2001 150 change ;;
    *) [ -f "../results/$p-$n.json" ] || node score.mjs $p $d ;;
  esac
done

#!/usr/bin/env bash
# After the reboot: everything left, strictly one job at a time (memory).
cd "$(dirname "$0")"
gitjob() { local name=$1 d=$2 s=$3 c=$4 n=$5 e=$6; local out=out/$name res=results/git-$name.jsonl
  node gitref.mjs $out $d $s $c $n $e > $res
  local p=""; for ((i=1;i<d;i++)); do p+=$(printf "l%02d/" $i); done; p+="i0000/snapshot.json"
  ./gitmeasure.sh $out "$p" >> $res 2>&1; rm -rf "./out/$name"; echo "done git $name"; }
wrjob() { local b=$1 name=$2; shift 2; local res=results/wr-$b-$name.json
  timeout 1800 node --max-old-space-size=6000 wr.mjs $b out/wr-$b-$name "$@" > $res 2> results/wr-$b-$name.err
  echo "done $b $name rc=$?"; rm -rf "./out/wr-$b-$name"; }
wrjob files-node G-d3-chunk1MiB-10k 3 1 8700 10000 1 gc
gitjob G-d3-s1-chunk1MiB 3 1 8700 10000 1
wrjob files-node HA-d1-s1-every100 1 1 100 100000 100 gc
gitjob HA-d1-s1-every100 1 1 100 100000 100
wrjob files-node HD-d1-s1000-every100 1 1000 100 100000 100 gc
gitjob HD-d1-s1000-every100 1 1000 100 100000 100
wrjob files-node HG-d3-chunk1MiB-every100 3 1 8700 100000 100 gc
gitjob HG-d3-s1-chunk1MiB-every100 3 1 8700 100000 100
wrjob sql-native G-d3-chunk1MiB-10k 3 1 8700 10000 1 -
wrjob files-do-sqlite G-d3-chunk1MiB-10k 3 1 8700 10000 1 gc
wrjob sql-native D-d1-s1000-3k 1 1000 100 3000 1 -
wrjob files-do-sqlite B-d10-s1-10k 10 1 100 10000 1 gc
gitjob C-d100-s1-2k 100 1 100 2000 1
gitjob F-d100-s1000-2k 100 1000 100 2000 1
wrjob files-node E-d10-s1000-10k 10 1000 100 10000 1 gc
gitjob E-d10-s1000-20k 10 1000 100 20000 1
echo ALLDONE

#!/usr/bin/env bash
# batch.sh <tag> <scenario>…: run.sh on each scenario, two at a time (the machine has 4 CPUs).
B=$(cd "$(dirname "$0")/.." && pwd); tag=$1; shift
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c "bash $B/bin/run.sh $tag {} > \${W:-/tmp/b-runs}/$tag-{}.out 2>&1; echo \"\$(date +%H:%M:%S) done {}\""

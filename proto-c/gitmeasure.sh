#!/usr/bin/env bash
# usage: gitmeasure.sh <repo dir> <snapshot path>   — measure a loose repo, repack -ad, gc --aggressive (small repos)
set -euo pipefail
d=$1; p=$2
cd "$d"
ms() { local s=$(date +%s%N); "$@" >/dev/null 2>&1; echo $(( ($(date +%s%N)-s)/1000000 )); }
n=$(git rev-list --count HEAD)
old=$(git rev-list HEAD | sed -n "$(( n * 9 / 10 ))p")
sizes() {
  local files=$(find .git/objects -type f | wc -l)
  local app=$(du -sb .git/objects | cut -f1)
  local alloc=$(du -sk .git/objects | cut -f1)
  echo "\"files\":$files,\"apparentBytes\":$app,\"allocKiB\":$alloc"
}
reads() {
  # read snapshot.json at an old commit (10% from the root) by id, second of 2 runs; walk 1000 commits
  local r1=$(ms git cat-file -p $old:$p); r1=$(ms git cat-file -p $old:$p)
  local w=$(ms git log -n 1000 --format=%H%s HEAD); w=$(ms git log -n 1000 --format=%H%s HEAD)
  echo "\"readOldMs\":$r1,\"log1000Ms\":$w"
}
echo "{\"phase\":\"loose\",$(sizes),$(reads)}"
git count-objects -v | tr '\n' ' '; echo
t=$(ms git -c pack.threads=4 repack -ad)
echo "{\"phase\":\"repack-ad\",\"ms\":$t,$(sizes),$(reads)}"
git verify-pack -v .git/objects/pack/*.idx | awk '/^[0-9a-f]{40}/ { n++; if (NF>=7) { d++; if ($6>mx) mx=$6 } } END { printf "{\"packObjects\":%d,\"deltas\":%d,\"maxChain\":%d}\n", n, d, mx }'
git verify-pack -v .git/objects/pack/*.idx | awk '/^[0-9a-f]{40}/ { t[$2]+=$4; c[$2]++ } END { for (k in t) printf "{\"type\":\"%s\",\"count\":%d,\"packedBytes\":%d}\n", k, c[k], t[k] }'
objs=$(git count-objects -v | awk '/in-pack/ {print $2}')
if [ "$objs" -lt 400000 ] || [ "${AGGR:-}" = 1 ]; then
  t=$(ms git -c pack.threads=4 gc --aggressive --prune=now)
  echo "{\"phase\":\"gc-aggressive\",\"ms\":$t,$(sizes),$(reads)}"
  git verify-pack -v .git/objects/pack/*.idx | awk '/^[0-9a-f]{40}/ { t[$2]+=$4; c[$2]++ } END { for (k in t) printf "{\"type\":\"%s\",\"count\":%d,\"packedBytes\":%d}\n", k, c[k], t[k] }'
else
  echo "{\"phase\":\"gc-aggressive\",\"skipped\":\"$objs objects\"}"
fi

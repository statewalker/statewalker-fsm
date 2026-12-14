#!/usr/bin/env bash
cd "$(dirname "$0")"
while ! grep -q ALLDONE results/runall-3.log; do sleep 30; done
/usr/bin/time -v timeout 3600 node --max-old-space-size=10000 wr.mjs files-node out/wr-files-node-A-100k 1 1 100 100000 1 gc > results/wr-files-node-A-d1-s1-100k.json 2> results/wr-files-node-A-d1-s1-100k.err
echo "done A-100k rc=$?"
rm -rf ./out/wr-files-node-A-100k

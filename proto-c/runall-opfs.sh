#!/usr/bin/env bash
cd "$(dirname "$0")"
timeout 1500 node opfs-run.mjs 1 1 100 1000 1 gc > results/opfs-A-d1-s1-1k.json 2> results/opfs-A.err; echo "done A rc=$?"
timeout 1500 node opfs-run.mjs 1 1000 100 1000 1 gc > results/opfs-D-d1-s1000-1k.json 2> results/opfs-D.err; echo "done D rc=$?"
timeout 1500 node opfs-run.mjs 1 1 100 100000 100 gc > results/opfs-HA-every100.json 2> results/opfs-HA.err; echo "done HA rc=$?"

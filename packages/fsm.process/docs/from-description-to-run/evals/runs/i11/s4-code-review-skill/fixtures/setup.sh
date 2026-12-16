#!/bin/sh
# Builds the fake repositories and the fake tracker from processes/CodeReview/scripted/repos.json
# (the stand-ins' copy), so the two cannot drift. Runs in a fresh copy of fixtures/, with $WORK set.
set -e
node "$PWD/setup.mjs" "$WORK/processes/CodeReview/scripted/repos.json" "$PWD"

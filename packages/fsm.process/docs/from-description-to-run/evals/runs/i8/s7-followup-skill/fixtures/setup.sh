#!/bin/sh
# Builds the fake outside systems in this fresh copy of fixtures/: a tracker, the process
# documents, one git origin per repository, CI/publish/npm tools and a registry. The tracker
# comes from the same JSON the stand-ins import ($WORK/processes/Followup/scripted/tracker.json).
set -e
here=$(pwd)
node "$here/build-workspace.mjs" "$WORK/processes/Followup/scripted/tracker.json" "$here"

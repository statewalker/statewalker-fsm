#!/bin/sh
# Builds the fakes in this copy from the CodeReview stand-ins' JSON (one source for both):
# repos/<case> (git repositories, HEAD on the case's feature branch), tracker/ (doc + issues), specs/.
set -e
node "$(pwd)/build.mjs" "$WORK/processes/CodeReview/scripted/fake.json" "$(pwd)"

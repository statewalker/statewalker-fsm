#!/bin/sh
# Makes each fake repository a git repository with one commit at a fixed date (ids are fixed).
set -e
(cd "workspace" && git init -q -b main && git add -A && GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z git -c user.name=fixture -c user.email=fixture@example.org commit -q -m "Initial state")

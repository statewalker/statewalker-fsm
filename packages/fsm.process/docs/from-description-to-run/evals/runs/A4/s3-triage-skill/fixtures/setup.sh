#!/bin/sh
# Runs in the fresh copy of fixtures/: makes the project's checkout a git repository.
set -e
cd repos/tally
git init -q -b main .
git add -A
GIT_AUTHOR_DATE="2026-03-01T09:00:00Z" GIT_COMMITTER_DATE="2026-03-01T09:00:00Z" \
  git -c user.name=tally -c user.email=tally@example.com -c commit.gpgsign=false commit -q -m "tally 1.4.0"

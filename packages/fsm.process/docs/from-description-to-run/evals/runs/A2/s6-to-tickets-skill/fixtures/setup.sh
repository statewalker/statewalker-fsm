#!/bin/sh
# Makes repo/ a git repository of its own; no origin: the process only reads it.
set -e
cd repo
git init -q -b main .
git add -A
GIT_AUTHOR_DATE="2026-03-01T09:00:00Z" GIT_COMMITTER_DATE="2026-03-01T09:00:00Z" \
  git -c user.name=ledger -c user.email=ledger@example.com -c commit.gpgsign=false commit -q -m "The ledger: entries, their API and their screens"

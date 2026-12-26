#!/bin/sh
# Builds what cannot be committed: the project's git repository with a branch per pull request, and the tracker's state.
set -e
export GIT_AUTHOR_NAME=maya GIT_AUTHOR_EMAIL=maya@example.com GIT_COMMITTER_NAME=maya GIT_COMMITTER_EMAIL=maya@example.com
export GIT_AUTHOR_DATE="2026-01-01T09:00:00Z" GIT_COMMITTER_DATE="2026-01-01T09:00:00Z" GIT_CONFIG_GLOBAL=/dev/null
cp .server/seed.json .server/state.json
: > .server/log.jsonl
cd repos/notes
git init -q -b main .
git add -A
git commit -qm "Notes 1.2"
git checkout -qb pr-46
cp ../../.server/pr-46-date.js src/date.js
git commit -qam "Pad the month in dates"
git checkout -q main
git checkout -qb pr-48
printf '\nSee GLOSSARY.md for the terms.\n' >> README.md
git commit -qam "Point the readme at the glossary"
git checkout -q main

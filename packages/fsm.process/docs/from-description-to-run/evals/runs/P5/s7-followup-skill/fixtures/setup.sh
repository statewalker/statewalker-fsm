#!/bin/sh
# Makes each fake repository a git repository: its files as the first commit on main, then each further commit
# on its branch, at fixed dates (so ids are fixed).
set -e
G="git -c user.name=fixture -c user.email=fixture@example.org"
OLDPWD_ROOT="$(pwd)"
cd "workspace/mini-store"
git init -q -b main
git add -A
GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z $G commit -q --allow-empty -m "Initial state"
cd "$OLDPWD_ROOT"
cd "root"
git init -q -b main
git add -A
GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z $G commit -q --allow-empty -m "Initial state"
cd "$OLDPWD_ROOT"

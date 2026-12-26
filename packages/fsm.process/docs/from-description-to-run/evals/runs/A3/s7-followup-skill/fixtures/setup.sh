#!/bin/sh
# Builds the fake world in this fresh copy of fixtures/: one bare repository per seed (remotes/<owner>/<repo>.git) and
# the workspace's checkout on the session's root branch. check.sh runs it in the copy, never in fixtures/ itself.
set -e
root=$(pwd)
export GIT_AUTHOR_NAME=alex GIT_AUTHOR_EMAIL=alex@example.invalid GIT_COMMITTER_NAME=alex GIT_COMMITTER_EMAIL=alex@example.invalid
export GIT_AUTHOR_DATE="2026-12-20T08:00:00Z" GIT_COMMITTER_DATE="2026-12-20T08:00:00Z"
for name in workspace parser; do
  mkdir -p "$root/remotes/acme" "$root/.server/build"
  cp -R "$root/.server/seeds/$name" "$root/.server/build/$name"
  cd "$root/.server/build/$name"
  git init -q -b main .
  git add -A
  git commit -q -m "Initial state"
  git clone -q --bare . "$root/remotes/acme/$name.git"
  cd "$root"
done
rm -rf "$root/.server/build"
git clone -q "$root/remotes/acme/workspace.git" "$root/workspace"
git -C "$root/workspace" config user.name session-bot
git -C "$root/workspace" config user.email session-bot@example.invalid
git -C "$root/workspace" checkout -q -b claude/follow-up
git -C "$root/workspace" push -q origin claude/follow-up
mkdir -p "$root/checkouts"
# The fake checked once, in a copy of its own: its transcript is kept in the work folder.
if [ -n "${WORK:-}" ] && [ -d "$WORK/logs" ] && [ ! -e "$WORK/logs/selftest-1.txt" ]; then
  cp -R "$root" "$root.selftest"
  (cd "$root.selftest" && PATH="$root.selftest/bin:$PATH" sh .server/selftest.sh) > "$WORK/logs/selftest-1.txt" 2>&1 || echo "selftest failed" >> "$WORK/logs/selftest-1.txt"
  rm -rf "$root.selftest"
fi

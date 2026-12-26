#!/bin/sh
# Builds what cannot be committed: the bare remotes, with fixed dates so commit ids are fixed, and the empty workspace.
set -e
here=$(pwd)
GIT_AUTHOR_NAME=nora GIT_AUTHOR_EMAIL=nora@acme.example GIT_COMMITTER_NAME=nora GIT_COMMITTER_EMAIL=nora@acme.example
GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
export GIT_AUTHOR_NAME GIT_AUTHOR_EMAIL GIT_COMMITTER_NAME GIT_COMMITTER_EMAIL GIT_AUTHOR_DATE GIT_COMMITTER_DATE
mkdir -p workspace remotes/acme .server/tmp
seed() { # <repo> <source folder>
  cp -r "$2" ".server/tmp/$1"
  (
    cd ".server/tmp/$1"
    git init -q -b main .
    git add -A
    git -c commit.gpgsign=false commit -q -m "Start $1"
    git clone -q --bare . "$here/remotes/acme/$1.git"
  )
}
seed queue .server/src/queue
seed plans plans
# the session's root pull request: a branch with one commit
(
  cd .server/tmp/plans
  git checkout -q -b followup-session
  mkdir -p docs/job-runner/handoffs
  echo "Handoff notes of the job runner's review." > docs/job-runner/handoffs/README.md
  git add -A
  git -c commit.gpgsign=false commit -q -m "Open the follow-up session"
  git push -q "$here/remotes/acme/plans.git" followup-session
)
rm -rf .server/tmp/queue .server/tmp/plans
[ "$(cat .server/selftest 2>/dev/null)" = on ] && sh .server/selftest.sh
exit 0

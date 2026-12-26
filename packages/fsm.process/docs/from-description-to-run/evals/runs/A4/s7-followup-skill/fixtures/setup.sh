#!/bin/sh
# Builds what cannot be committed: a bare origin per repository, and the session's checkout of acme/plan.
set -e
here=$(pwd)
export GIT_AUTHOR_NAME=dana GIT_AUTHOR_EMAIL=dana@example.com GIT_COMMITTER_NAME=dana GIT_COMMITTER_EMAIL=dana@example.com
export GIT_AUTHOR_DATE="2026-01-10T08:00:00Z" GIT_COMMITTER_DATE="2026-01-10T08:00:00Z"
mkdir -p origins/acme repos .server/tmp
for r in plan greet; do
  git init -q -b main ".server/seed/$r"
  git -C ".server/seed/$r" add -A
  git -C ".server/seed/$r" -c commit.gpgsign=false commit -q -m "Start $r"
  git clone -q --bare ".server/seed/$r" "origins/acme/$r.git"
done
git clone -q "$here/origins/acme/plan.git" repos/plan
git -C repos/plan config user.name followup-session
git -C repos/plan config user.email session@example.com
git -C repos/plan config commit.gpgsign false
rm -rf .server/seed
echo "setup: origins ready"

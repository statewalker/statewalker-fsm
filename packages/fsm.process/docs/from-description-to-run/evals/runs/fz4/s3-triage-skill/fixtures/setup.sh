# Builds what cannot be kept as files: the repository with its origin and pull requests, a clone whose
# origin refuses pushes, and the tracker's items. Run in the copy of fixtures/.
set -e
chmod +x bin/*
export GIT_AUTHOR_NAME="Sprout maintainer" GIT_AUTHOR_EMAIL=maintainer@sprout.example
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
export GIT_AUTHOR_DATE="2026-03-02T09:00:00Z" GIT_COMMITTER_DATE="2026-03-02T09:00:00Z"
root=$(pwd)

identity() {
  git -C "$1" config user.name "$GIT_AUTHOR_NAME"
  git -C "$1" config user.email "$GIT_AUTHOR_EMAIL"
  git -C "$1" config commit.gpgsign false
  git -C "$1" config push.negotiate false
}

git init -q --bare -b main .server/origin.git
git init -q -b main repo
identity repo
# The skills are installed for this working copy, not part of the project.
echo ".claude/" >> repo/.git/info/exclude
git -C repo add -A
git -C repo commit -q -m "Sprout 1.4.0"
git -C repo remote add origin "$root/.server/origin.git"
git -C repo push -q -u origin main

mkdir -p .server/diffs
for dir in .server/prs/*/; do
  n=$(basename "$dir")
  git clone -q .server/origin.git .server/pr-clone
  identity .server/pr-clone
  cp -r "$dir." .server/pr-clone/
  git -C .server/pr-clone add -A
  git -C .server/pr-clone commit -q -m "Pull request $n"
  git -C .server/pr-clone diff HEAD~1 HEAD > ".server/diffs/$n.diff"
  git -C .server/pr-clone push -q origin "HEAD:refs/pull/$n/head"
  rm -rf .server/pr-clone
done

git clone -q --bare .server/origin.git .server/origin-locked.git
printf '#!/bin/sh\necho "main is protected: pushes are not allowed" >&2\nexit 1\n' > .server/origin-locked.git/hooks/pre-receive
chmod +x .server/origin-locked.git/hooks/pre-receive
git clone -q .server/origin-locked.git repo-locked
identity repo-locked

node .server/tracker.mjs --seed

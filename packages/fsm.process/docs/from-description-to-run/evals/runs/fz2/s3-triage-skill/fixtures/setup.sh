# Builds the garden repository, its origin and the heads of the tracker's pull requests, with fixed dates and authors.
set -e
chmod +x bin/*
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=mira GIT_AUTHOR_EMAIL=mira@garden.example GIT_COMMITTER_NAME=mira GIT_COMMITTER_EMAIL=mira@garden.example
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
root=$PWD
mkdir -p repos origins
cp -r .server/seed/garden repos/garden
git init -q --bare -b main origins/garden.git
cd repos/garden
git init -q -b main
git config user.name mira
git config user.email mira@garden.example
git add -A
git commit -q -m "Plan the beds of a kitchen garden"
git remote add origin "$root/origins/garden.git"
git push -q -u origin main
for patch in "$root"/.server/diffs/*.patch; do
  n=$(basename "$patch" .patch)
  git checkout -q -b "pr-$n" main
  git apply --index "$patch"
  git commit -q -m "Pull request $n"
  git push -q origin "pr-$n:refs/pull/$n/head"
  git checkout -q main
  git branch -q -D "pr-$n"
done

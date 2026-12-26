# Builds what cannot be written as files: the repository's history, its remote with a branch per pull request,
# and the executable bit of the fake gh. Dates are fixed, so every run has the same commits.
set -e
chmod +x bin/*
world=$(pwd)
remote="$world/remote/acme/shelf.git"
export GIT_AUTHOR_DATE="2026-02-01T09:00:00Z" GIT_COMMITTER_DATE="2026-02-01T09:00:00Z"
mkdir -p "$remote"
git init -q --bare -b main "$remote"
cd repo
git init -q -b main
git config user.name "Maintainer"
git config user.email "maintainer@example.com"
git config commit.gpgsign false
git config push.negotiate false
git add -A
git commit -q -m "shelf 1.4.0"
git remote add origin "$remote"
git push -q -u origin main
git push -q origin main:next
for n in 51 52; do
  git checkout -q -b "pr-$n" main
  git apply --index "$world/.server/patches/$n.diff"
  git commit -q -m "Pull request $n"
  git push -q origin "pr-$n" "pr-$n:refs/pull/$n/head"
  git checkout -q main
  git branch -q -D "pr-$n"
done
git fetch -q origin

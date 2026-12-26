# Builds what cannot be written as files: the working copy's git history, its origin and the pull request branches.
set -e
export GIT_AUTHOR_NAME="Mia Holm" GIT_AUTHOR_EMAIL=mia@orders.example GIT_COMMITTER_NAME="Mia Holm" GIT_COMMITTER_EMAIL=mia@orders.example
at() { export GIT_AUTHOR_DATE="$1T09:00:00Z" GIT_COMMITTER_DATE="$1T09:00:00Z"; }
chmod +x bin/gh
root=$(pwd)
mkdir -p origin
git init -q --bare -b main origin/orders.git

cd repo
git init -q -b main
git config user.name "Mia Holm"
git config user.email mia@orders.example
git config commit.gpgsign false
git config push.negotiate false
git remote add origin "$root/origin/orders.git"
at 2026-01-05
git add -A
git commit -q -m "Orders: list, search, exports, mails and uploads"
git push -q -u origin main

pull() { # <number> <date> <title>
  at "$2"
  git checkout -q -b "pr-$1" main
  [ ! -d "$root/.server/pulls/$1" ] || cp -R "$root/.server/pulls/$1/." .
  git add -A
  git commit -q --allow-empty -m "$3"
  git push -q origin "HEAD:refs/pull/$1/head"
  git checkout -q main
  git branch -q -D "pr-$1"
}
pull 48 2026-01-13 "Retry failed uploads"
pull 51 2026-01-15 "Update dependencies" # holds no change
pull 54 2026-01-16 "Refactor the store"

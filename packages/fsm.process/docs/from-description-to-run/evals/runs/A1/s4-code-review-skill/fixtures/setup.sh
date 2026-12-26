# Builds the two repositories a review reads: repos/shop (a spec in an issue, documented standards)
# and repos/plain (neither). Fixed authors and dates, so the commit ids are fixed.
set -e
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
at() { export GIT_AUTHOR_DATE="$1T10:00:00Z" GIT_COMMITTER_DATE="$1T10:00:00Z"; }

for repo in shop plain; do
  cp -r "sources/$repo/main" "repos-$repo.tmp"
  mkdir -p repos
  mv "repos-$repo.tmp" "repos/$repo"
  git -C "repos/$repo" init -q -b main
  at 2026-01-05
  git -C "repos/$repo" add -A
  git -C "repos/$repo" commit -q -m "Start"
done

at 2026-01-12
git -C repos/shop checkout -q -b discount-codes
cp -r sources/shop/branch/. repos/shop/
git -C repos/shop add -A
git -C repos/shop commit -q -m "Add discount codes (#12)"

git -C repos/plain checkout -q -b greet-by-name
cp -r sources/plain/branch/. repos/plain/
git -C repos/plain add -A
git -C repos/plain commit -q -m "Greet by name"

rm -rf sources

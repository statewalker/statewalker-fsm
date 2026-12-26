#!/bin/sh
# Builds repo/ (branch discount-codes, three commits after main) from .server/files/: main, then one folder per commit.
set -e
cd "$(dirname "$0")"
rm -rf repo && mkdir repo && cd repo
git init -q -b main
git config user.name "Dev" && git config user.email "dev@example.com" && git config commit.gpgsign false
commit() { # <folder> <date> <message>
  cp -R "../.server/files/$1/." . && git add -A
  GIT_AUTHOR_DATE="$2" GIT_COMMITTER_DATE="$2" git commit -q -m "$3"
}
commit 0-main 2026-01-05T09:00:00Z "Cart and checkout"
git checkout -q -b discount-codes
commit 1-discount 2026-01-06T09:00:00Z "Add discount codes (#12)"
commit 2-total 2026-01-07T09:00:00Z "Show the cart total in the header"
commit 3-readme 2026-01-08T09:00:00Z "Tidy the README"

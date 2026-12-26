#!/bin/sh
# Builds what cannot be committed: the cart repository's history (fixed dates) and the branch of pull request 23.
set -e
export GIT_AUTHOR_NAME=maya GIT_AUTHOR_EMAIL=maya@example.com GIT_COMMITTER_NAME=maya GIT_COMMITTER_EMAIL=maya@example.com
export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
root=$(pwd)
cd "$root/repos/cart"
git init -q -b main .
git config commit.gpgsign false
git config user.name maya
git config user.email maya@example.com
git add -A
git commit -q -m "Cart library"
git checkout -q -b pr-23
cp "$root/.server/pr-23/shipping.js" src/shipping.js
git add -A
git commit -q -m "Add shipping cost"
git checkout -q main

#!/bin/sh
# Builds repos/shop: main with one commit, the branch coupons with one more (Closes #12), checked out.
set -e
here=$(pwd)
export GIT_AUTHOR_NAME="Shop Dev" GIT_AUTHOR_EMAIL="dev@shop.example" GIT_COMMITTER_NAME="Shop Dev" GIT_COMMITTER_EMAIL="dev@shop.example"
mkdir -p repos/shop
cp -R .server/base/. repos/shop/
cd repos/shop
git init -q -b main
git add -A
GIT_AUTHOR_DATE="2026-03-02T09:00:00Z" GIT_COMMITTER_DATE="2026-03-02T09:00:00Z" git -c commit.gpgsign=false commit -q -m "Cart with items and a total"
git checkout -q -b coupons
cp -R "$here/.server/change/." .
git add -A
GIT_AUTHOR_DATE="2026-03-03T09:00:00Z" GIT_COMMITTER_DATE="2026-03-03T09:00:00Z" git -c commit.gpgsign=false commit -q -m "Add coupons to the cart" -m "Closes #12"
cd "$here"
rm -rf .server

#!/bin/sh
# Makes the fake codebase a git repository, with fixed dates so its commit id is fixed. Runs in the copy of fixtures/.
set -e
cd repos/shop
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
git init -q -b main .
git add -A
git -c user.name=mara -c user.email=mara@example.com -c commit.gpgsign=false commit -q -m "The shop: orders, their pages, the back office"

# Makes the codebase a git repository with one commit of a fixed date. The tracker is bin/gh.
cd repo
git init -q -b main
git add -A
GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z" \
  git -c user.name=shop -c user.email=shop@example.com commit -q -m "Order total at checkout"

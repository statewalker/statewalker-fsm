# The codebase is a git repository with one commit of a fixed date.
cd repo || exit 1
export GIT_AUTHOR_DATE="2026-01-02T10:00:00Z" GIT_COMMITTER_DATE="2026-01-02T10:00:00Z"
git init -q -b main .
git add -A
git -c user.name=Maintainer -c user.email=maintainer@example.com commit -q -m "Export people as CSV"

# Makes the shop a repository with a fixed commit; the tracker's state lives in .server/.
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
cd repos/shop
git init -q -b main
git -c user.name=shop -c user.email=shop@example.com add -A
git -c user.name=shop -c user.email=shop@example.com -c commit.gpgsign=false commit -qm "The shop"

# The code base as a git repository with one dated commit, and a second one, repo-used, where an
# earlier run already left ticket files under .scratch/saved-baskets/issues/.
export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
cp -r repo repo-used
mkdir -p repo-used/.scratch/saved-baskets/issues
printf '# 01: An earlier ticket\n\n**Status:** ready-for-agent\n' > repo-used/.scratch/saved-baskets/issues/01-an-earlier-ticket.md
for r in repo repo-used; do
  (cd "$r" && git init -q -b main && git add -A && git -c user.name=Shop -c user.email=shop@example.com -c commit.gpgsign=false commit -qm "The shop")
done

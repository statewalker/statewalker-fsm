# The checkout as a git repository, with fixed dates so its commit id is fixed.
cd notes
export GIT_AUTHOR_DATE="2026-03-01T09:00:00Z" GIT_COMMITTER_DATE="2026-03-01T09:00:00Z"
git init -q -b main . && git add -A && git -c user.name=mara -c user.email=mara@acme.example commit -qm "Notes: store, search, export"

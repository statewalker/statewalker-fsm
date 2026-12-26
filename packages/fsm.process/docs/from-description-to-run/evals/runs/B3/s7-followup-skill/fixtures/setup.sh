# Builds the fake GitHub: a bare repository per project under remotes/, the hub checked out, the tracker's state.
set -e
export GIT_AUTHOR_NAME=Ada GIT_AUTHOR_EMAIL=ada@acme.example GIT_COMMITTER_NAME=Ada GIT_COMMITTER_EMAIL=ada@acme.example GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z"
mkdir -p remotes/acme checkouts
for r in hub strkit; do
  (cd "$r" && git init -q -b main && git add -A && git commit -q -m "Initial commit" && git init -q --bare -b main "../remotes/acme/$r.git" && git remote add origin "$(cd .. && pwd)/remotes/acme/$r.git" && git push -q -u origin main)
done
rm -rf strkit
node .server/seed.mjs

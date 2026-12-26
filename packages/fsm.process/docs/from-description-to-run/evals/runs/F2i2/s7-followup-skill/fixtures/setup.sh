# Builds what cannot be committed: the bare repository behind acme/core, its checkout, the workspace repository, the state.
set -e
W=$(pwd)
export GIT_AUTHOR_NAME=ana GIT_AUTHOR_EMAIL=ana@example.test GIT_COMMITTER_NAME=ana GIT_COMMITTER_EMAIL=ana@example.test
export GIT_AUTHOR_DATE="2026-12-01T09:00:00Z" GIT_COMMITTER_DATE="2026-12-01T09:00:00Z"
cp .server/seed.json .server/state.json
: > .server/log.jsonl
mkdir -p .server/git/acme
git init -q --bare -b main .server/git/acme/core.git
mkdir -p repos
cp -r .server/core repos/core
cd repos/core
git init -q -b main
git add -A
git commit -q -m "Sessions over HTTP"
git remote add origin "$W/.server/git/acme/core.git"
git push -q -u origin main
git config user.name ana
git config user.email ana@example.test
cd "$W/workspace"
git init -q -b main
git config user.name ana
git config user.email ana@example.test
git add -A
git commit -q -m "Process documents"

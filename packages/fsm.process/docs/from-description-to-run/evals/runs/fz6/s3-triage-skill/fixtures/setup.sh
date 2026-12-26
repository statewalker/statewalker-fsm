# Makes the repository a git repository with fixed dates and the branch of PR 6.
set -e
cd repo
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z
git init -q -b main
git add -A
git commit -qm "Report export"
git checkout -qb pr-6
sed -i 's/const exportReport = (text, tsv) => {/const exportReport = (text, tsv) => {\n  if (text === "") return "";/' src/export.js
git commit -qam "Handle an empty input file"
git checkout -q main

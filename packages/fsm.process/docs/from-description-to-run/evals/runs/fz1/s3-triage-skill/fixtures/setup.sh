# Builds what cannot be written as files: the git repositories, the origin holding the pull requests' heads,
# and the tracker's starting state. Fixed names and dates keep the commit ids fixed.
set -e
export GIT_AUTHOR_NAME="Ines Duarte" GIT_AUTHOR_EMAIL="ines@example.com" GIT_COMMITTER_NAME="Ines Duarte" GIT_COMMITTER_EMAIL="ines@example.com"
export GIT_AUTHOR_DATE="2026-01-05T09:00:00Z" GIT_COMMITTER_DATE="2026-01-05T09:00:00Z" GIT_CONFIG_GLOBAL=/dev/null
root=$(pwd)
chmod +x bin/gh
for repo in repos/*/; do
  (cd "$repo" && git init -q -b main && git add -A && git commit -q -m "Import the project")
done

# The pull requests of acme/seedbox, as GitHub serves them: refs/pull/<n>/head on origin.
mkdir -p remotes
git init -q --bare -b main remotes/seedbox.git
cd repos/main
git remote add origin "$root/remotes/seedbox.git"
git push -q -u origin main 2>/dev/null
for pull in "$root"/.server/pulls/*/; do
  n=$(basename "$pull")
  git checkout -q --detach main
  cp -r "$pull". .
  git add -A
  git commit -q -m "Pull request $n"
  git push -q origin "HEAD:refs/pull/$n/head" 2>/dev/null
done
git checkout -q main
cd "$root"

cp .server/tracker.json .server/state.json
: > .server/log.jsonl

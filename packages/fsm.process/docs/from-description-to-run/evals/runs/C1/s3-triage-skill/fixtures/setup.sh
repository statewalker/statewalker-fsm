# Makes the fake repository a git repository, with the branch of PR 55, at fixed dates.
export GIT_AUTHOR_DATE="2026-03-01T09:00:00Z" GIT_COMMITTER_DATE="2026-03-01T09:00:00Z"
export GIT_AUTHOR_NAME=sam GIT_AUTHOR_EMAIL=sam@example.com GIT_COMMITTER_NAME=sam GIT_COMMITTER_EMAIL=sam@example.com
cd repo
git init -q -b main
git add -A
git commit -q -m "Slugs from titles"
git checkout -q -b pr-55
cat > src/slug.js <<'JS'
export function slugify(title, { maxLength = Infinity } = {}) {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, maxLength);
}
JS
git commit -q -am "Add a maxLength option"
git checkout -q main

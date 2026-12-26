#!/bin/sh
# Builds repo/: main, then the branch fetch-retries (HEAD) with three commits. Dates are fixed, so the SHAs are too.
set -e
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
save() { git add -A; GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2" ${3:+-m "$3"}; }
mkdir repo; cd repo; git init -q; git symbolic-ref HEAD refs/heads/main
mkdir src
cat > CODING_STANDARDS.md <<'X'
# Coding standards

- Throw an `Error`, never a string.
- Every exported function has a JSDoc comment.
X
cat > CONTRIBUTING.md <<'X'
# Contributing

- Name a constant for every number that has a meaning.
X
cat > src/load.js <<'X'
/** Loads a feed as JSON. */
export async function loadFeed(url) {
  const response = await fetch(url);
  return response.json();
}
X
save "2026-01-05T10:00:00Z" "Load feeds"
git checkout -q -b fetch-retries
cat > src/load.js <<'X'
/** Loads a feed as JSON. */
export async function loadFeed(url, options = {}) {
  let delay = 100;
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const response = await fetch(url);
      return response.json();
    } catch {
      await new Promise((done) => setTimeout(done, delay));
      delay = delay * 2;
    }
  }
  throw "feed not loaded: " + url;
}
X
save "2026-01-06T10:00:00Z" "Retry failed fetches" "Closes #45"
cat > src/cache.js <<'X'
const seen = new Map();

export function cached(url, load) {
  if (!seen.has(url)) seen.set(url, load(url));
  return seen.get(url);
}
X
save "2026-01-07T10:00:00Z" "Cache loaded feeds"
cat > README.md <<'X'
# Feeds

`loadFeed(url)` loads a feed.
X
save "2026-01-08T10:00:00Z" "Describe loadFeed"

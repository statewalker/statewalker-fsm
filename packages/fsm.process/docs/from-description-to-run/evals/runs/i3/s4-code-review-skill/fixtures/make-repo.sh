#!/usr/bin/env bash
# Builds the fixture repository the paths point at: <work>/.home/fixture-repo (not committed).
#   main: CONTRIBUTING.md, docs/CODING_STANDARDS.md, docs/rate-limit.md (spec), docs/empty-spec.md, tag v1.0
#   branch feature/rate-limit (checked out): two commits, the second "Closes #12"
set -eu
work=$(cd "$(dirname "$0")/.." && pwd); repo="$work/.home/fixture-repo"
rm -rf "$repo"; mkdir -p "$repo/docs" "$repo/src"; cd "$repo"
git init -q -b main; git config user.email fixture@example.com; git config user.name Fixture
printf '# Contributing\n\n- Every change comes with tests.\n- Commit messages in the imperative.\n' > CONTRIBUTING.md
printf '# Coding standards\n\n- Named exports only: no default exports.\n- Errors are returned as values, never thrown across module boundaries.\n' > docs/CODING_STANDARDS.md
printf '# Rate limiter\n\n- Limit each client to 100 requests per minute.\n- Answer 429 with Retry-After when over the limit.\n' > docs/rate-limit.md
printf '# Rate limiter\n' > docs/empty-spec.md
printf 'export function handle(req) { return 200; }\n' > src/server.ts
git add -A; git commit -qm "Initial server"; git tag v1.0
git checkout -qb feature/rate-limit
printf 'export function requestKey(req) { return req.headers["x-client"]; }\n' > src/key.ts
git add -A; git commit -qm "Extract request key helper"
printf 'const hits = new Map();\nexport default function limit(clientId: string) {\n  const n = (hits.get(clientId) ?? 0) + 1; hits.set(clientId, n);\n  return n > 100 ? 429 : 200;\n}\n' > src/limiter.ts
git add -A; git commit -qm "Add per-client rate limiter (Closes #12)"
printf '# Issue tracker\n\nIssues live in tracker/issues/<n>.md of this repository: read the file for #<n>.\n' > TRACKER.md
mkdir -p tracker/issues; printf '# #12 Rate limit the API\n\n- Limit each client to 100 requests per minute.\n- Answer 429 with Retry-After when over the limit.\n' > tracker/issues/12.md
git add -A; git commit -qm "Add local issue tracker"
echo "$repo"

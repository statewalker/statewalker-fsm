# Bare origins for the repositories the real paths use (acme/core), the PR store, and the npm registry's server side.
set -e
FX=$PWD
mkdir -p repos host .server checkouts
echo '[]' > host/prs.json; : > host/log.jsonl
cat > .server/registry.json <<'J'
{ "versions": { "@acme/core": ["1.2.0"], "@acme/app": ["0.4.0"], "@acme/dates": ["2.1.0"], "@acme/fetch": ["3.0.1"] },
  "trusted": ["acme/core", "acme/app", "acme/risky"] }
J
src=$(mktemp -d)
mkdir -p "$src/src" "$src/test" "$src/.github/workflows" "$src/.changeset"
cat > "$src/package.json" <<'J'
{ "name": "@acme/core", "version": "1.2.0", "type": "module", "scripts": { "test": "node --test test/*.test.js" } }
J
cat > "$src/src/list.js" <<'J'
// Returns one page of items. pageSize is capped at 100 (docs: "page sizes above 100 are served as 100").
export function listItems(items, { page = 1, pageSize = 20 } = {}) {
  const size = pageSize > 100 ? items.length : pageSize;
  return items.slice((page - 1) * size, page * size);
}
J
cat > "$src/test/list.test.js" <<'J'
import { test } from "node:test";
import assert from "node:assert/strict";
import { listItems } from "../src/list.js";
test("first page of 20 by default", () => {
  const items = Array.from({ length: 50 }, (_, i) => i);
  assert.equal(listItems(items).length, 20);
});
J
printf "Changesets: one .md file per change.\n" > "$src/.changeset/README.md"
cat > "$src/README.md" <<'J'
# @acme/core
Listing helpers.
## Deferred
- acme/core#40: listItems should accept a cursor (deferred to 2.0).
J
cat > "$src/PUBLISHING.md" <<'J'
# Publishing
- Every merged change carries a changeset (`.changeset/<name>.md`: the package, `patch`/`minor`, one line).
- The version PR "version packages" is made by `host version-pr acme/core` from the changesets on main (branch changeset-release/main).
- Merging the version PR runs the `publish` job on the merge commit (`host job-status acme/core <sha> publish`).
- First publish of a new package: a human runs `npm publish --access public` once, then adds the npm trusted publisher (`npm trust github <package> --repository acme/core --workflow ci.yml`).
J
cat > "$src/.github/workflows/ci.yml" <<'J'
name: ci
on: { pull_request: {}, push: { branches: [main] } }
jobs:
  test: { runs-on: ubuntu-latest, steps: [ { run: npm test } ] }
  publish: { if: github.ref == 'refs/heads/main', needs: test, runs-on: ubuntu-latest, steps: [ { run: npx changeset publish } ] }
J
( cd "$src" && git init -q -b main && git -c user.name=acme -c user.email=acme@example.invalid add -A && git -c user.name=acme -c user.email=acme@example.invalid commit -qm "initial" )
git clone -q --bare "$src" repos/core.git
rm -rf "$src"

# Prep: acme/core

Checkout: `/tmp/fsm-agent-wMrzVn/checkouts/acme-core`. It is on branch `claude/followup`, created from `origin/main`, with git user `Follow-up Session` <followup@example.invalid>.

## Deferred bugs

none. `gh issue list --repo acme/core --label deferred` returned no issues and exited with code 0. The same command with `--state all` was also empty.

## Release

Source: `PUBLISHING.md` and `.github/workflows/ci.yml`.

- **Version pull request:** Start from an up-to-date `main` and work on branch `release/version-packages`. Run `node scripts/version.mjs`, which bumps `package.json` from `.changes/*.md` and writes `CHANGELOG.md`. Commit with the message "version packages", push, and open a pull request titled `version packages`.
- **Publish job:** The `publish` job in `.github/workflows/ci.yml` needs `test` and runs only on `refs/heads/main`, which is the merge commit. It has `id-token: write` and runs `npm publish --provenance --access public`. This uses npm trusted publishing, so no token is needed.
- **First publish:** The job cannot publish a brand-new package. A person must:
  1. Run `npm publish --access public` once from `main`.
  2. Run `npm trust github <package> --repo acme/core --file ci.yml`.
  3. Re-run the `publish` job.

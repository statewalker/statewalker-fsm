# How to add a changeset and release packages

This section describes how a contributor records a version bump, and what CI does after the change is merged to `main`.

## Recording a version bump

1. Run `pnpm changeset`.
2. The prompt asks which packages changed, the bump type for each package, and a summary.
3. Choose the bump type using the guide below.
4. Write the summary. It becomes the `CHANGELOG.md` entry, so write it for users of the package.
5. Commit the generated markdown file in `.changeset/` together with the change.

The file has this format. The example is from `docs/releasing.md`:

```
---
"@statewalker/vcs-core": minor
"@statewalker/vcs-utils": patch
---

Add streaming support for large blob operations.
```

Write one changeset per logical change.

## Choosing a bump type

- **patch**: bug fixes, docs, and internal refactoring.
- **minor**: new features. On `0.x` packages, breaking changes also use `minor`.
- **major**: breaking changes to the public API of a `1.x` or later package.

## Automatic changesets

If no contributor-written changeset exists, the release planner writes a `patch` changeset for every package whose published contents changed since npm's `latest` tag. A `minor` bump is used on `0.x` packages when a dependency moved to another breaking line.

Do not run `changeset version`, `changeset publish`, or publish to npm from a local checkout. The exception is the first version of a new package, which the maintainer publishes by hand with 2FA.

## Changeset configuration

`.changeset/config.json` sets:

- `"commit": false` and `"format": false`
- `"access": "public"` and `"baseBranch": "main"`
- `"updateInternalDependencies": "patch"`
- `"changelog": "@changesets/cli/changelog"`
- `"privatePackages": {"version": false, "tag": false}`
- empty `fixed`, `linked` and `ignore` lists

## What CI does on merge to main

The workflow is defined in `.github/workflows/ci.yml`.

- **`tested-record`** runs only on pull requests from this repository. After a green run, it records tested-package hashes in `.tested/` and pushes them to the pull request branch. It does not run for `changeset-release/` or `dependabot/` branches.
- **`version`** runs only on a push to `main`, after `ci` and `commands-tests` succeed. It checks out the repository with `fetch-depth: 0`, fetches the `statewalker/statewalker-ci` release scripts, runs `pnpm install --frozen-lockfile` and `pnpm run --if-present build`, and runs `release-changesets.mjs` to write the missing changesets. It then runs `changesets/action@v2` with `pnpm exec changeset version`, using the commit message and pull request title `chore: version packages`. The action opens or updates that pull request with a `statewalker-release` GitHub App token rather than `GITHUB_TOKEN`, so CI runs on the pull request. Its output `pending` is `has-changesets`.
- **`pack`** runs when `version` reports `pending == 'false'`, which is after the version pull request has been merged. For each `packages/*/` directory whose `package.json` is not private, it skips versions already on npm (checked with `npm view`), and otherwise runs `pnpm pack`. The tarballs are uploaded as the artifact `packages`.
- **`publish`** runs in the `npm` environment, which admits only `main`. It has `contents: write` and `id-token: write` permissions. It uses npm 11.19.0, which is pinned, because trusted publishing needs 11.5.1 or later. Packages are published in dependency order:

  ```
  npm publish "./$t" --provenance --access public --tag "$tag"
  ```

  The tag is `latest` by default, `next` for prereleases (versions containing `-`), and `backport` for versions older than npm's `latest`. Versions already on npm are skipped. A failing package is reported, and its dependents are held back. No npm token is stored in GitHub; authentication uses OIDC trusted publishing. The job also tags each release on GitHub.

Merging the `chore: version packages` pull request therefore publishes the changed packages to npm with provenance, as `docs/releasing.md` describes.

A trusted publisher can only be added to an existing package. A new package's first version must be published by hand before the version pull request that releases it is merged.

Dependency updates arrive as Dependabot pull requests and as lockfile-only pull requests from the `Update @statewalker` workflow. They go through the same CI and release flow.

## Published and private packages

The following 15 packages have `"private": false` and are published to npm:

- `@statewalker/vcs-core` (0.18.0)
- `@statewalker/vcs-utils` (0.14.0)
- `@statewalker/vcs-utils-node` (0.15.1)
- `@statewalker/vcs-working-tree` (0.18.0)
- `@statewalker/vcs-commands` (0.20.0)
- `@statewalker/vcs-transport` (0.20.0)
- `@statewalker/vcs-transport-adapters` (0.20.0)
- `@statewalker/vcs-transport-lfs` (0.14.0)
- `@statewalker/vcs-transport-xet` (0.14.0)
- `@statewalker/vcs-transport-httpeers` (0.17.0)
- `@statewalker/vcs-store-files` (0.18.0)
- `@statewalker/vcs-store-mem` (0.18.0)
- `@statewalker/vcs-store-kv` (0.18.0)
- `@statewalker/vcs-store-sql` (0.18.0)
- `@statewalker/vcs-workspace` (0.20.0)

The following 3 packages in `packages/` have `"private": true`:

- `@statewalker/vcs-testing` (0.1.1)
- `@statewalker/vcs-testing-gitea` (0.1.0)
- `@statewalker/vcs-integration-tests` (0.1.0)

`docs/releasing.md` also lists `site/` and everything in `apps/` as private. Their `package.json` files were located by glob, but their `private` fields were not read, so that statement is not confirmed here.

`docs/publishing.md` says that all public `@statewalker/vcs-*` packages are published to npm from CI. It notes that `jsr.json` files exist in eight packages, but nothing publishes to JSR from this repository.

## Sources

- `docs/releasing.md`
- `docs/publishing.md`
- `.changeset/README.md`
- `.changeset/config.json`
- `.github/workflows/ci.yml`
- `packages/vcs-commands/package.json`
- `packages/vcs-core/package.json`
- `packages/vcs-integration-tests/package.json`
- `packages/vcs-store-files/package.json`
- `packages/vcs-store-kv/package.json`
- `packages/vcs-store-mem/package.json`
- `packages/vcs-store-sql/package.json`
- `packages/vcs-testing-gitea/package.json`
- `packages/vcs-testing/package.json`
- `packages/vcs-transport-adapters/package.json`
- `packages/vcs-transport-httpeers/package.json`
- `packages/vcs-transport-lfs/package.json`
- `packages/vcs-transport-xet/package.json`
- `packages/vcs-transport/package.json`
- `packages/vcs-utils-node/package.json`
- `packages/vcs-utils/package.json`
- `packages/vcs-working-tree/package.json`
- `packages/vcs-workspace/package.json`

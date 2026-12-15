# Repository scripts and quality commands

The root `package.json` defines the scripts that build, test, lint, format and check the repository. Run them with `pnpm` from the repository root. For setup, see [Getting started](getting-started.md).

## Build and test

- `pnpm build` runs `pnpm -r run build` in every workspace member. Packages are built with rolldown, then `tsc` emits declarations. Browser demos use Vite.
- `pnpm test` runs `pnpm -r run test`, which runs vitest in each package and app that has a `test` script.
- `pnpm test:app` runs `turbo run test:app`, the Playwright browser tests. Turbo builds first, because `turbo.json` makes `test:app` depend on `build`. `pnpm test` does not run these. Install browsers once with `pnpm --filter @statewalker/vcs-demo-browser-app exec playwright install`.
- `pnpm typecheck` runs `pnpm -r run typecheck`. Package `exports` point at `dist/`, so a build is needed first. Without it, the README shows a `TS2307` error.
- `pnpm typecheck:tests` runs `pnpm -r run typecheck:tests`.
- `pnpm test:nightly` runs `test:browser` in `@statewalker/vcs-utils` and `@statewalker/vcs-demo-browser-app`, one workspace at a time.
- `pnpm test:changed` and `pnpm test:status` run `scripts/tested.mjs` (see below).

## Lint and format

Biome is configured in `biome.json`.

- `pnpm lint`: `biome check --write .`. Rewrites files.
- `pnpm lint:check`: `biome check . && node scripts/check-changesets.mjs && node scripts/check-pack-contents.mjs`. Report only.
- `pnpm lint:fix`: `biome check --write --unsafe .`. Rewrites files, including unsafe fixes.
- `pnpm format`: `biome format --write .`. Rewrites files.
- `pnpm format:check`: `biome format .`. Report only.
- `pnpm format:fix`: `biome check --write --unsafe .`, the same command as `lint:fix`.

The formatter uses two-space indentation and a line width of 100, with double quotes and semicolons.

## Dependencies and releases

- `pnpm deps:check` runs `./scripts/update-deps.sh --check-only` to list outdated dependencies.
- `pnpm deps:update` runs `./scripts/update-deps.sh`. `pnpm deps:update:safe` adds `--test --build`. `pnpm deps:update:interactive` runs it with `--interactive`.
- `pnpm changeset` runs `changeset` from `@changesets/cli`. See [How to add a changeset and release packages](how-to-release-packages.md).

`scripts/update-deps.sh` accepts these options:

- `-i`, `--interactive`: review changes before they are applied.
- `-c`, `--check-only`: only check for outdated dependencies.
- `-t`, `--test`: run tests after updating.
- `-b`, `--build`: run the build after updating.
- `-h`, `--help`: print help.

Its help text gives the examples `$0`, `$0 -c` and `$0 -i -t -b`.

## One package with --filter

Use `pnpm --filter <package> <script>` to run a script in one workspace package. The README example is:

```
pnpm --filter @statewalker/vcs-core test
```

## Helper scripts in scripts/

- `scripts/update-deps.sh` is the dependency update script described above.
- `scripts/tested.mjs` runs incremental tests. A package is retested only when its input hash has changed since it last passed. Commands are `status` (with `--json`), `run [--all]` (with `--no-bail`), `run --record` and `record` (for CI), and `hash [dir]`. Options include `--package=<dir>`, `--exclude=<dir>` (both repeatable) and `--source=worktree|head`. Passes are cached under `node_modules/.cache/tested`.
- `scripts/t-coverage.mjs` reports how much of git's test suite (`t/`) is ported as native tests. Ported tests cite their source in the test title. Options are `--git-src <dir>`, `--git-version <tag>` (default `v2.56.1`), `--format md|json`, `--all` and `--out <file>`. Scope exclusions are read from `scripts/t-coverage-scope.json`.
- `scripts/debug-gc-flow.ts` simulates the GC flow and logs sizes at each step. It reads a hardcoded repository under `apps/example-git-lifecycle/test-lifecycle-repo/.git`.
- `scripts/analyze-pack.ts` analyzes a pack file. It reads a hardcoded pack in that same repository.
- `scripts/bench-repack.mjs` benchmarks delta search for `git repack -a -d -f`, using the built `dist/` bundles. Usage:

```
node scripts/bench-repack.mjs <work-dir> [--commits 3000] [--runs 11] [--configs git,dense] [--baseline <dir with packages/*/dist>] [--keep]
```

  The configurations are `git`, `dense` and `baseline`. The work directory is removed unless `--keep` is given.

Other files in `scripts/` are not described here.

## Sources

- `README.md`
- `package.json`
- `turbo.json`
- `biome.json`
- `scripts/update-deps.sh`
- `scripts/t-coverage.mjs`
- `scripts/tested.mjs`
- `scripts/debug-gc-flow.ts`
- `scripts/analyze-pack.ts`
- `scripts/bench-repack.mjs`

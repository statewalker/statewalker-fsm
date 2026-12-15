# Getting started: from an empty folder to a first commit

This tutorial takes you from an empty folder to a first commit. You install the toolchain, build the workspace, run the quick-start example, and then write a small TypeScript program that creates a repository and commits a file.

## Before you begin

You need Node.js 24. The repository pins pnpm 10.16.1 in its `packageManager` field, so you enable corepack rather than installing pnpm separately.

## Steps

1. Use Node.js 24 and enable corepack:

   ```sh
   corepack enable
   ```

2. Install the workspace dependencies:

   ```sh
   pnpm install
   ```

3. Build every package and app:

   ```sh
   pnpm build
   ```

   `pnpm build` runs `pnpm -r run build` across every workspace member that has a `build` script. This covers the packages (rolldown, then `tsc` for declarations), the browser demos (Vite) and the docs site. See [Repository scripts and quality commands](commands-pnpm-scripts.md) for the other scripts.

4. Run the tests if you want to check the build:

   ```sh
   pnpm test
   ```

   `pnpm test` runs vitest in every package and app that has a `test` script. The Playwright browser tests run separately with `pnpm test:app`.

5. Run the quick-start example:

   ```sh
   pnpm --filter @statewalker/vcs-example-01-quick-start start
   ```

   The example creates an in-memory repository, makes two commits and prints the log.

## Reading the quick-start output

The example's `src/main.ts` calls `createMemoryHistory()` and `history.initialize()`, then sets `HEAD` to `refs/heads/main` with `history.refs.setSymbolic("HEAD", "refs/heads/main")`. It stores a blob, a tree containing `README.md` (`FileMode.REGULAR_FILE`) and a first commit with `parents: []`. It then sets `refs/heads/main` and creates a second commit whose parent is the first. It ends with `history.close()`.

A sample run prints lines like these:

```text
Repository initialized!
Blob stored: 3fb837f
Tree stored: e0a607d
Commit created: 20a8f97
Branch updated: refs/heads/main
HEAD points to: 20a8f97
Commit message: "Initial commit"
Commit tree: e0a607d
Second commit: a76b208
Commit history:
  - Add features section (parent: 20a8f97)
  - Initial commit (initial)
Quick Start completed successfully!
```

Your commit ids will differ, because commits include the current time. Blob and tree ids are the same on every run, because they depend only on content.

The repository exists only while the process runs. When the process exits it is gone, and no `.git` directory is written. `load()` returns `undefined` for an unknown id rather than throwing.

## Write a minimal program

The README gives a short TypeScript program that creates an in-memory repository, writes `README.md`, stages it and commits. It imports `Git` from `@statewalker/vcs-commands`, `createMemoryHistory` from `@statewalker/vcs-core`, and the `createMemory...` working-tree helpers from `@statewalker/vcs-working-tree`.

```ts
const history = createMemoryHistory();
await history.initialize();
await history.refs.setSymbolic("HEAD", "refs/heads/main");

const staging = createMemoryGitStaging();
const checkout = createMemoryCheckout({ staging });
const worktree = createMemoryWorktree({ blobs: history.blobs, trees: history.trees });
const git = Git.fromWorkingCopy(createMemoryWorkingCopy({ history, checkout, worktree }));

await worktree.writeContent("README.md", new TextEncoder().encode("# Hello\n"));
await git.add().addFilepattern(".").call();
const commit = await git.commit().setMessage("Initial commit").call();
console.log(commit.id);
```

The import names in this snippet were not checked against the package sources, so confirm them against the packages before you rely on them. The notes give no command for running this program on its own. The quick-start example runs its entry point with `tsx src/main.ts`, which is one way to run a TypeScript file.

## Next steps

- [Architecture and layers](architecture.md) describes how `vcs-core`, `vcs-working-tree`, `vcs-commands` and `vcs-store-mem` fit together.
- [Numbered examples and demo applications](example-apps.md) lists the eleven numbered tutorials. The quick-start README points to `02-porcelain-commands` for the high-level add and commit API and to `03-object-model` for object types.

## Sources

- `README.md`
- `ARCHITECTURE.md`
- `apps/examples/01-quick-start/src/main.ts`
- `apps/examples/01-quick-start/README.md`

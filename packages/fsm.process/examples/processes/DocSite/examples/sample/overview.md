# Overview

webrun-vcs is the repository for StateWalker VCS, which the README describes as "Git, written in TypeScript against web APIs". It is a pure-TypeScript implementation of Git that runs without a native `git` binary.

It reads and writes Git's objects, packs, indexes and refs byte for byte, for SHA-1 and SHA-256 and for files and reftable ref storage. It runs Git's porcelain and plumbing commands with Git's output. It speaks the fetch and push protocols (v0, v1 and v2) as client and server, over smart and dumb HTTP, `git://`, ssh, `ext::` and any `MessagePort`, and it handles Git LFS.

The same code runs in browsers, workers and Node.js. Library code uses only web (WinterTC) APIs, and Node appears only in the adapters of `vcs-utils-node`. Storage is pluggable: memory, a `.git` directory over any `FilesApi`, SQL, or a key-value store. A separate orchestration package combines the VCS with rclone-style file synchronisation.

## Monorepo shape

The repository is a pnpm workspace with four main areas:

- `packages/` holds the library packages.
- `apps/` holds runnable examples, demos and benchmarks. All of them are private.
- `docs/` holds the repository guides as Markdown. They are published through the website.
- `site/` holds the project website, published from `main`, with live examples that run the packages in the browser. See `site/README.md`.

Other root files include `ARCHITECTURE.md`, `scripts/`, `pnpm-workspace.yaml` (workspace globs and dependency catalogs), `turbo.json` (the task graph for `test:app`), `biome.json` and `LICENSE` (MIT).

The layers, from top to bottom, are described in [Architecture and layers](architecture.md).

## Packages

| Package | Purpose |
| --- | --- |
| `@statewalker/vcs-core` | Git object model (blobs, trees, commits, tags), refs, pack files, `History`. |
| `@statewalker/vcs-working-tree` | Index and staging, checkout, worktree, status, ignore rules, merge and rebase state, `WorkingCopy`. |
| `@statewalker/vcs-commands` | Porcelain `Git` API: add, commit, branch, merge, rebase, stash, fetch, push, clone and more. |
| `@statewalker/vcs-transport` | Git protocol client and server: smart and dumb HTTP, `git://`, ssh, `ext::`, any duplex or `MessagePort`. Includes the git daemon and the served HTTP handler. |
| `@statewalker/vcs-transport-adapters` | Connects `History` and storage to the transport's repository interfaces. |
| `@statewalker/vcs-transport-lfs` | Git LFS batch protocol with `basic` transfer, the `filter=lfs` driver and locks. |
| `@statewalker/vcs-transport-xet` | Hugging Face Xet read client, and `webrun-chunks` LFS transfer at `/webrun-chunks`. |
| `@statewalker/vcs-transport-httpeers` | Git smart HTTP and Git LFS between the peers of an httpeers mesh. |
| `@statewalker/vcs-store-files` | Git `.git` layout over a `FilesApi`: files and reftable refs, SHA-256, alternates, linked worktrees, gc and repack. |
| `@statewalker/vcs-store-mem` | In-memory storage. |
| `@statewalker/vcs-store-sql` | SQL storage, with a sql.js adapter included (peer: `sql.js`). |
| `@statewalker/vcs-store-kv` | Storage over a key-value store such as IndexedDB or LocalStorage. |
| `@statewalker/vcs-workspace` | Publish, update, checkpoint and restore: file sync combined with Git history. |
| `@statewalker/vcs-utils` | SHA-1 (sha1dc) and SHA-256, CRC32, compression, text and binary diff, delta encoding, POSIX regex, streams, and `MessagePort` and `FilesApi` helpers. |
| `@statewalker/vcs-utils-node` | Node.js adapters: the Node `FilesApi`, sockets as `MessagePort`s, hook runner, gpg and ssh signer and verifier, host environment. |
| `@statewalker/vcs-testing` | Shared test suites for storage backends. Private. |
| `@statewalker/vcs-testing-gitea` | A pinned Gitea, started as a test oracle for smart HTTP and LFS. Private. |
| `@statewalker/vcs-integration-tests` | Cross-package tests built from the example apps. Private. |

Public packages ship built ESM and `.d.ts` files in `dist/`, which `exports` points at, and TypeScript sources in `src/`. The package edges are listed in `docs/package-dependencies.md`, which is generated from each `package.json`. Internal dependencies use `workspace:^`; external ones come from the pnpm catalog in `pnpm-workspace.yaml`.

## Design rationale

- Objects, packs and protocol messages are byte-compatible, so repositories work with standard Git tools.
- History, working tree and commands are separate packages. `vcs-core` knows only immutable objects and refs.
- File sync (`@statewalker/webrun-files-sync`) and the Git packages do not depend on each other. Only `vcs-workspace` combines them.
- Storage is a set of small interfaces: object, ref and staging stores.
- Large files bypass the object store through LFS and xet.

To build and run the code, follow [Getting started](getting-started.md). Host and transport details are in [Host environment, transports and serving](host-and-transports.md).

## Sources

- `README.md`
- `docs/package-dependencies.md`
- `packages/vcs-core/README.md`
- `packages/vcs-commands/README.md`
- `packages/vcs-transport/README.md`
- `packages/vcs-utils-node/README.md`
- `packages/vcs-workspace/README.md`
- `packages/vcs-working-tree/README.md`

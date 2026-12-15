# Architecture and layers

The repository is split into packages arranged in layers. Each layer depends only on the layers below it. For how the host and transports connect to the stack, see [Host environment, transports and serving](host-and-transports.md).

## Layers

From top to bottom:

- `vcs-workspace`: file sync and versioning (publish, update, checkpoint, restore).
- `vcs-commands`: the `Git` facade, porcelain and plumbing commands, and served repositories.
- Storage backends: `vcs-store-files` (the `.git` layout over a `FilesApi`), `vcs-store-mem` (in memory), and `vcs-store-sql` and `vcs-store-kv` (SQL and key-value).
- `vcs-transport`: protocol clients and servers, connectors, and MessagePort duplexes. Its sub-packages are `vcs-transport-adapters`, `-lfs`, `-xet` and `-httpeers`.
- `vcs-working-tree`: index, checkout, worktree, conversion, status, and events.
- `vcs-core`: objects, packs, refs, History, and the tree FilesApi.
- `vcs-utils`: hashing (sha1dc, SHA-256), compression, diff, delta, regex, ports, and FilesApi helpers.
- `vcs-utils-node`: Node adapters (FilesApi, sockets as MessagePorts, hooks, signing, host environment).

The layer roles are stated as follows. `vcs-core` knows immutable objects and refs and nothing about an index. `vcs-working-tree` adds mutable local state. `vcs-commands` holds the multi-step workflows. A server that only stores and serves needs a storage backend plus `vcs-transport`; `servedRepositoryOf` adds `vcs-commands`.

`History` in `vcs-core` has `blobs`, `trees`, `commits`, `tags` and `refs`; it is the immutable side of a repository. `WorkingCopy` in `vcs-working-tree` bundles `History`, `Checkout`, `Worktree`, the stash, the configuration and linked worktrees. `vcs-workspace` is the only place file sync and git meet. `@statewalker/webrun-files-sync` knows nothing of git.

## Dependency graph

The graph in `docs/package-dependencies.md` reads "depends on" along each arrow:

- `workspace` → working-tree, core, transport, utils
- `commands` → core, working-tree, transport, store-files, store-mem, utils
- `transport` → core, utils
- `transport-adapters` → core, transport, utils
- `transport-lfs` → utils
- `transport-xet` → transport-lfs
- `transport-httpeers` → core, transport, transport-lfs, utils
- `store-files`, `store-mem`, `store-sql`, `store-kv` → core, working-tree, utils
- `working-tree` → core, utils
- `core` → utils
- `utils-node` → utils
- `utils` → none

`vcs-utils` and `vcs-utils-node` must not depend on `vcs-testing`, not even as a development dependency, because `vcs-testing` depends on `vcs-core`, which depends on `vcs-utils`.

The runtime dependencies of the eight core packages, read from each `package.json`, match this graph:

| Package | Version | In-repo runtime dependencies | Other runtime dependencies |
| --- | --- | --- | --- |
| `@statewalker/vcs-workspace` | 0.20.0 | vcs-working-tree, vcs-core, vcs-transport, vcs-utils | `@statewalker/webrun-files-sync`, `@statewalker/webrun-content-store`, `@statewalker/webrun-files` |
| `@statewalker/vcs-commands` | 0.20.0 | vcs-core, vcs-store-files, vcs-store-mem, vcs-transport, vcs-utils, vcs-working-tree | `@statewalker/webrun-rpc` |
| `@statewalker/vcs-store-files` | 0.18.0 | vcs-core, vcs-utils, vcs-working-tree | none |
| `@statewalker/vcs-transport` | 0.20.0 | vcs-core, vcs-utils | `@statewalker/webrun-http-streams`, `@statewalker/webrun-rpc`, `@statewalker/webrun-streams` |
| `@statewalker/vcs-working-tree` | 0.18.0 | vcs-core, vcs-utils | none |
| `@statewalker/vcs-core` | 0.18.0 | vcs-utils | `@statewalker/webrun-storage` |
| `@statewalker/vcs-utils` | 0.14.0 | none | `@noble/hashes`, `@statewalker/webrun-files`, `@statewalker/webrun-files-mem`, `pako` |
| `@statewalker/vcs-utils-node` | 0.15.1 | vcs-utils | `@statewalker/webrun-files`, `@statewalker/webrun-files-node`, `@statewalker/webrun-rpc` |

No `package.json` in this set lists `@statewalker/vcs-utils-node` as a runtime dependency; it appears only in devDependencies.

## Principles

- **Web APIs only.** Library and application code (`packages/*/src`, `apps/*/*/src`) uses only WinterTC APIs: Web Streams, Web Crypto, `fetch`, `MessageChannel`/`MessagePort`, `TextEncoder` and `CompressionStream`. There are no `node:*` imports. Tests may use Node. The exceptions are the Node `FilesApi`, the socket adapter, the hook runner and the signer in `vcs-utils-node`.
- **Every byte goes through a `FilesApi`.** Files, directories and symlinks use the `FilesApi` interface of `@statewalker/webrun-files`. On Node this is `createNodeFilesApi`; in a browser it is an in-memory one or one over OPFS. The composites are `createMountedFilesApi` and `createSymlinkFilesApi` (vcs-utils) and `createTreeFilesApi` (vcs-core), which presents a commit or tree as a read-only file tree.
- **Byte streams go through `MessagePort`s.** A `MessageChannel` connects two parts of one program; a worker or a WebSocket bridge connects two programs. On Node, `socketMessagePort`, `connectSocketPort` and `listenSocketPorts` in `vcs-utils-node` turn TCP and Unix-domain sockets into ports. That adapter is the only socket code in the repository.
- **Real git compatibility.** Objects, packs, indexes, refs, reftables, commit-graphs, bitmaps and protocol messages are byte-compatible with git. Commands reproduce git's output, exit statuses and error lines. Tests are "native twins" that compare against native git. Where git 2.43 and git 2.5x differ, commands take a compatibility setting, and deliberate differences are documented.

## Two examples

The first example builds an in-memory repository in the browser. It imports `Git` from `@statewalker/vcs-commands`, `createMemoryHistory` from `@statewalker/vcs-core`, and `createMemoryCheckout`, `createMemoryGitStaging`, `createMemoryWorkingCopy` and `createMemoryWorktree` from `@statewalker/vcs-working-tree`. It creates the history, initializes it, sets `HEAD` to `refs/heads/main`, and builds `Git.fromWorkingCopy(createMemoryWorkingCopy({ history, checkout, worktree }))`. It then writes `README.md`, runs `git.add().addFilepattern(".")`, and runs `git.commit().setMessage("Initial commit")`.

The second example is a Node tool. After the same first three lines, it runs the same code that runs in the browser. The difference is that the `FilesApi` is rooted at the host's `/` (`createNodeFilesApi({ rootDir: "/" })`) and a `GitHostEnvironment` is supplied. It opens the repository with `openRepositoryFromEnvironment` from `@statewalker/vcs-store-files`, using `createNodeGitHostEnvironment` and `createNodeHookRunner` from `@statewalker/vcs-utils-node`. It then calls `git.status().call()` and `status.isClean()`.

`GitHostEnvironment` (vcs-working-tree) is the single object for non-portable inputs: hooks, signer, verifier, fsmonitor and environment variables.

## Sources

- `ARCHITECTURE.md`
- `docs/package-dependencies.md`
- `packages/vcs-workspace/package.json`
- `packages/vcs-commands/package.json`
- `packages/vcs-store-files/package.json`
- `packages/vcs-transport/package.json`
- `packages/vcs-working-tree/package.json`
- `packages/vcs-core/package.json`
- `packages/vcs-utils/package.json`
- `packages/vcs-utils-node/package.json`

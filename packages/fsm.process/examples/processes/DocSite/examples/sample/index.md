# webrun-vcs

webrun-vcs is the repository for StateWalker VCS, which the README describes as "Git, written in TypeScript against web APIs". It is a pure-TypeScript implementation of Git that runs without a native `git` binary. It reads and writes Git's objects, packs, indexes and refs byte for byte, and it speaks the fetch and push protocols as client and server.

The library is for developers who need Git inside a browser, a worker or a Node.js program. The same library code runs in all three. Storage is pluggable: memory, a `.git` directory over a `FilesApi`, SQL, or a key-value store. A separate package, `@statewalker/vcs-workspace`, combines the VCS with file synchronisation.

The repository is a pnpm workspace. Its library packages are in `packages/`, its runnable examples and demos are in `apps/`, and its repository guides are in `docs/`. The project website is in `site/`.

## Contents

- [Overview](overview.md): what the project is, the monorepo layout and the list of packages.
- [Architecture and layers](architecture.md): the package layers, the dependency graph and the rules on web APIs and `FilesApi`.
- [Host environment, transports and serving](host-and-transports.md): how non-portable behaviour is supplied, which protocol versions are spoken, and how a repository is served.
- [Getting started: from an empty folder to a first commit](getting-started.md): installing the toolchain, building, running the quick-start example and writing a first program.
- [Numbered examples and demo applications](example-apps.md): the eleven numbered tutorials, the demo applications and the benchmarks, with their run commands.
- [How to keep a folder in sync with a Git history](how-to-workspace-sync.md): publishing, updating and checkpointing a folder, and syncing it over a network.
- [How to add a changeset and release packages](how-to-release-packages.md): recording a version bump and what CI does after a merge to `main`.
- [Repository scripts and quality commands](commands-pnpm-scripts.md): the root `pnpm` scripts for build, test, lint, format and dependency updates.
- [The vcs-git command-line sandbox](commands-vcs-git.md): the stale `vcs-git` demo CLI, its commands and its exit codes.
- [Working on the repository with coding agents](agents-guide.md): the project guidance that coding agents read from `CLAUDE.md`.

## Where to start

Newcomer, who wants to run the code:

1. [Getting started: from an empty folder to a first commit](getting-started.md)
2. [Numbered examples and demo applications](example-apps.md)
3. [Architecture and layers](architecture.md)

Contributor, who changes the packages:

1. [Architecture and layers](architecture.md)
2. [Repository scripts and quality commands](commands-pnpm-scripts.md)
3. [How to add a changeset and release packages](how-to-release-packages.md)

Agent user, who works on the repository with a coding agent:

1. [Working on the repository with coding agents](agents-guide.md)
2. [Architecture and layers](architecture.md)
3. [Repository scripts and quality commands](commands-pnpm-scripts.md)

# Working on the repository with coding agents

Coding agents that work in this repository start with `CLAUDE.md`. It is the entry point for the project's agent guidance. It sets out the project context, the conventions every change must follow, and the steps that close a session. The detailed guides live in the `.claude/` folder. This page covers the parts of `CLAUDE.md` that were read and the files it points to. The later sections of `CLAUDE.md`, from Common Pitfalls onward, are not summarized here.

## Project context

`CLAUDE.md` names `webrun-vcs` as a pure-TypeScript Git implementation with read and write support, organized as a pnpm monorepo. For the layers, see [Architecture and layers](architecture.md). The stack is TypeScript on Node.js 24, pnpm 10 workspaces through corepack, Vitest, Biome 2 and Rolldown. Internal dependencies use `workspace:^`. External dependencies use the pnpm catalog, referenced as `catalog:` and defined in `pnpm-workspace.yaml`.

## Naming and portable APIs

File and folder names use kebab-case, such as `my-component.ts` and `utils/date-formatter.ts`. The naming guide in `.claude/code/naming-conventions.md` adds that TypeScript identifiers keep their usual case: camelCase for variables, PascalCase for classes and types. A rename uses `git mv`, updates the imports, and runs the build.

Library and app code under `packages/*/src` and `apps/*/*/src` uses only APIs present in browsers and on servers. File access goes through `FilesApi`, and the code uses Web Streams, Web Crypto and `fetch`. Imports of `node:*` modules are errors there, reported by Biome's `noNodejsModules` rule. Tests may use Node, for example to drive native git.

The exceptions are listed in `biome.json`. The rule is turned off for `packages/vcs-testing-gitea/**`, `packages/vcs-utils-node/src/files/posix-node-files-api.ts`, `packages/vcs-utils-node/src/files/replace-file.ts` and `packages/vcs-utils-node/src/files/node-signer.ts`. A further override covers `git-host-environment.ts`, `node-hook-runner.ts` and `socket-message-port.ts` in the same folder. In those three files, `node:fs`, `node:fs/promises`, `fs` and `fs/promises` are errors, with the message "Read files through a FilesApi; node:fs is for the Node FilesApi only". Other `node:*` modules, such as `node:os`, are not restricted there.

`CLAUDE.md` words the rule more narrowly. It names only the Node FilesApi files and the signer as exceptions. It also states that `git-host-environment.ts` may import `node:os` but not `node:fs`, and that any other `node:fs` use fails lint. The `node:os` allowance is a statement in `CLAUDE.md`, and `biome.json` does not enforce it.

## Module structure

Each source folder has an `index.ts` that serves as its public API. Index files use `export *` and not named exports. Other folders import through that index, as in `../delta/index.js`. Files in the same folder may import each other directly, and every import path ends in `.js`. Tests import from `../../src/index.js` or from a module folder. The migration checklist in `CLAUDE.md` is to create `index.ts`, use wildcard exports, import from the folder index, use `.js` extensions, and test the build. The same rules appear in `.claude/code/module-structure.md`.

## Testing and code quality

When an agent edits an existing test file, it inserts or appends the change and never overwrites the whole file. A test ported from git's `t/` directory names its source script and the exact quoted title, for example `t0008-ignores.sh: "local ignore inside a sub-directory"`. A paraphrased title does not count. `pnpm t-coverage` counts these citations, and CI's `git t/ coverage` workflow writes the report to the run summary.

After a refactor or a multi-file edit, the agent runs `tsc --noEmit` and fixes every TypeScript error before it reports completion.

## Documentation style

Documentation follows `.claude/documentation/writing-style.md`. It favors narrative prose, examples before explanations, and active voice. It avoids bullet lists in running text, emojis and special characters, and the words "basically", "simply", "just" and "easy". Example application READMEs follow `.claude/documentation/example-readme-style.md`. Internal links in `/src` documentation omit the `.md` extension, as described in `.claude/documentation/link-formatting.md`. External URLs keep it.

## Session protocol

Work is not complete until `git push` succeeds. Before a session ends, the agent runs the quality gates, commits and pushes:

```
pnpm test && pnpm lint:fix && pnpm format:fix
git add . && git commit -m "..."
git push
```

The steps are defined in `.claude/workflows/session-protocol.md`. That file adds `git pull --rebase` before the commit, and it ends with `git status`, which must show "up to date with origin". A PostToolUse hook runs `tsc --noEmit` after each edit, and Biome formatting runs at session end. For the scripts, see [Repository scripts and quality commands](commands-pnpm-scripts.md).

## Notes and tasks

Notes go in `notes/src/YYYY-MM-DD/CC-[project]-subject.md`, as set out in `.claude/workflows/note-organization.md`. The counter `CC` resets to `01` each day, and the project tag and subject are kebab-case. For checklist or epic documents, the agent completes every item and re-reads the checklist before it reports done. Plan mode is for multi-file features and architecture changes, and subagents handle independent parallel subtasks.

## Pull requests

Pull requests branch from `main` and use descriptive names such as `feat/X` or `fix/Y`. Titles stay under 70 characters, and the description includes a test plan.

## Reference guides and lint-claude-md

`.claude/sources.md` lists the reference implementations: JGit (Java) for pack, delta and transport internals, Fossil (C) for delta and diff patterns, and isomorphic-git (JS) for browser-compatible API design.

The `lint-claude-md` command is defined in `.claude/commands/lint-claude-md.md`. It is a command prompt that the agent follows, not a script. It asks the agent to check `CLAUDE.md` and the `.claude/*` files for consistency. The checks are these: every `[Full Guide]` link in `CLAUDE.md` resolves to an existing file, `.claude/sources.md` exists, no TODO or FIXME markers appear in `.claude/*` files, and `CLAUDE.md` contains the sections Project Overview, Conventions, Code Quality, Testing, Workflows, Common Pitfalls and Self-Maintenance. Issues are reported with file paths and line numbers.

## Sources

- `CLAUDE.md`
- `.claude/commands/lint-claude-md.md`
- `.claude/workflows/session-protocol.md`
- `.claude/workflows/note-organization.md`
- `.claude/code/naming-conventions.md`
- `.claude/code/module-structure.md`
- `.claude/documentation/writing-style.md`
- `.claude/documentation/link-formatting.md`
- `.claude/documentation/example-readme-style.md`
- `.claude/sources.md`
- `biome.json`

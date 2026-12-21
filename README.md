# StateWalker FSM

## What it is

A pnpm workspace with four npm packages for hierarchical finite state machines (HFSM) in
TypeScript: the runtime, a configuration validator, a statechart layout and rendering
library, and a browser viewer. Each package is published on its own and can be used
without the others.

## The packages and how they depend on each other

| Package | What it does | npm |
| --- | --- | --- |
| [`@statewalker/fsm`](packages/fsm) | HFSM runtime: nested states, event-driven transitions, per-state behaviour, dump/restore of a running process. Async (`FsmProcess`, `startProcess`) and sync (`FsmProcessSync`, `startProcessSync`) engines over one traversal algorithm; runnable examples in `packages/fsm/examples`. Zero dependencies. | [npm](https://www.npmjs.com/package/@statewalker/fsm) |
| [`@statewalker/fsm-validator`](packages/fsm-validator) | Checks HFSM configurations against 25 lexical, structural and semantic rules, formats reports, and exports prompt texts for AI agents that write HFSM configs. Zero dependencies. | [npm](https://www.npmjs.com/package/@statewalker/fsm-validator) |
| [`@statewalker/fsm-charts`](packages/fsm-charts) | Lays out a configuration as a statechart (vendored dagre), writes SVG/HTML and CSS, and highlights states on the rendered chart. Zero dependencies; lodash is passed in by the caller. | [npm](https://www.npmjs.com/package/@statewalker/fsm-charts) |
| [`@statewalker/fsm-viewer`](packages/fsm-viewer) | Browser viewer: draws a process, follows its active state stack (async `FsmProcess` or sync `FsmProcessSync`), reports clicks on states and events. | [npm](https://www.npmjs.com/package/@statewalker/fsm-viewer) |
| [`@statewalker/fsm.process`](packages/fsm.process) | The FSM process engine (spec [statewalker-root#650](https://github.com/statewalker/statewalker-root/issues/650)): process libraries built into process bundles, fully persistent runs in git-compatible run repositories, people and agents answering through A2UI surfaces, a debugger and an explorer API; on Node, in the browser and in Cloudflare Durable Objects. | [npm](https://www.npmjs.com/package/@statewalker/fsm.process) |
| [`@statewalker/fsm.process.view-shadcn`](packages/fsm.process.view-shadcn) | React views of the engine: the explorer's and the debugger's panels. | [npm](https://www.npmjs.com/package/@statewalker/fsm.process.view-shadcn) |
| [`@statewalker/fsm.process-dap`](packages/fsm.process-dap) | A Debug Adapter Protocol adapter over the engine API: debug process runs from VS Code and other DAP clients (the stdio bin `fsm-process-dap`). | [npm](https://www.npmjs.com/package/@statewalker/fsm.process-dap) |
| [`@statewalker/fsm.process-lsp`](packages/fsm.process-lsp) | A Language Server Protocol server for process definitions (`fsm-process-lsp`, stdio): diagnostics from the engine's `validateLibrary`, completion of state, event and process names. | [npm](https://www.npmjs.com/package/@statewalker/fsm.process-lsp) |

```
packages/
  fsm            (no deps)  <---------+
  fsm-charts     (no deps)  <------+  |
  fsm-viewer     ------------------+--+   depends on fsm-charts and fsm
  fsm-validator  (no deps)  <---------  fsm.process  <---  fsm.process.view-shadcn
                                        (and fsm)               (and fsm-charts, fsm-viewer)
                                            ^
                                            +---  fsm.process-lsp
                                            +---  fsm.process-dap
```

The applications on the engine are not here: the explorer and the debugger (formerly
`apps/fsm-process-explorer` and `apps/fsm-process-debugger`) run on statewalker-platform as its
processes application, `org.statewalker.app.processes`
([apps/processes](https://github.com/statewalker/statewalker-platform/tree/main/apps/processes),
statewalker/statewalker-fsm#470). `apps/fsm-process-vscode` is the VS Code extension over the
LSP server and the DAP adapter.

All eight are public. The site of the first four, with the examples running in the page, is
[fsm.statewalker.com](https://fsm.statewalker.com) (`site/`, see [`site/README.md`](site/README.md)). Package sources live in `packages/*/src`, tests in
`packages/*/test`. Each package builds with tsdown to `dist/` and publishes both `dist/`
and `src/`.

## How to run it

Requirements: Node.js 24 and pnpm 10 through corepack. The pnpm version is pinned in the
root `package.json` (`packageManager`).

1. `corepack enable`
2. `pnpm install`
3. `pnpm build` - builds every package. `fsm`, `fsm-validator` and `fsm-charts` run their
   tests before bundling, so a failing test fails the build.
4. `pnpm test` - runs vitest in every package. Tests read the workspace packages from their
   sources (the `source` export condition, `vitest.workspace-sources.ts`), so `pnpm test` needs
   no build first.
5. `pnpm test:dist` - after `pnpm build`: imports every built `exports` entry of every public
   package in a fresh Node process and runs every bin with `--help`
   (`scripts/check-dist-load.mjs`). The tests read sources, so only this sees what the bundler
   made of them.
6. `pnpm lint:check` and `pnpm format:check` - the same Biome checks CI runs.

One package only: `pnpm --filter @statewalker/fsm test`.

## Why it is the way it is

- **The packages share a repository but not a runtime.** `fsm`, `fsm-validator` and
  `fsm-charts` each define the configuration shape they need instead of importing it, so
  validating or drawing a configuration does not pull in the runtime. Only `fsm-viewer`,
  which drives a live process, depends on `fsm`.
- **`turbo.json` is a nested config** (`extends: ["//"]`). It is meant to be composed into
  a larger workspace that has a root `turbo.json`. Standalone, the root scripts use
  `pnpm -r` instead of turbo.
- **Biome skips vendored code.** `biome.json` excludes `packages/fsm-charts/src/dagre`,
  `src/graphlib` and `src/lodash-es` (vendored JavaScript) and the HTML test fixtures. Biome is the only linter.

## What will surprise you

- **`turbo run build` fails in a standalone clone.** Turbo has no root config to extend:

  ```
  x Failed to parse turbo.json.
  `->   x Found an unknown key `extends`.
  ```

  Use `pnpm build`.
- **`fsm-validator` has no subpath imports.** It exports only the package root; see its
  README for the exact error. `fsm-charts` exports the root and `./config`, `./dom`,
  `./html`, `./layout` and `./runtime`.

## Releases

Packages are published to npm from CI with changesets: a job opens a "chore: version
packages" pull request for packages whose packed contents differ from npm, and merging it
publishes them. Record a change with `pnpm changeset`, which writes a Markdown file to
`.changeset/` describing the affected packages and the version bump.

## Reference

### Commands

| Command | What it runs |
| --- | --- |
| `pnpm build` | `pnpm -r run build` |
| `pnpm test` | `pnpm -r run test` (vitest) |
| `pnpm test:dist` | `node scripts/check-dist-load.mjs [package…]`: every built entry and bin loads in plain Node (after `pnpm build`) |
| `pnpm typecheck` | `pnpm -r run typecheck` (`tsc --noEmit` in each package, sources and tests; run after `pnpm build`) |
| `pnpm lint` | `biome check --write .` |
| `pnpm lint:check` | `biome check .` |
| `pnpm format` | `biome format --write .` |
| `pnpm format:check` | `biome format .` |

### CI

`.github/workflows/ci.yml` calls a shared reusable workflow that runs: a gitleaks secret
scan, frozen install, the release-path and dependency-reference checks, the required
`library` baseline (every required root script exists, every test file is typechecked),
lint, format, build, typecheck, test (then `pnpm test:dist`, this repository's `test-command`), export, dist-import and pack checks, publint and
attw on the packed packages, and the API diff against npm.

### Files

| Path | Purpose |
| --- | --- |
| `pnpm-workspace.yaml` | Workspace globs (`packages/*`, `apps/*`: the VS Code extension, `site`) and the dependency catalog |
| `biome.json` | Lint and format config for the whole repository |
| `turbo.json` | Nested turbo config, used only inside a larger workspace |
| `packages/fsm-validator/agent-rules/` | Rule specification and AI agent instructions (Markdown and JSON) |
| `LICENSE` | MIT |

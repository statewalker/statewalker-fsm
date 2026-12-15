# fsm-process-vscode

The VS Code client of [`@statewalker/fsm-process.lsp`](../../packages/fsm-process.lsp): diagnostics
from the engine's validation and completion of state, event and process names in a process
library's `process.json` and `process.fsm.json` (statewalker-root#648, "VS Code first").
Private: not published to the Marketplace yet.

## How to run it

1. `pnpm install`, then `pnpm --filter fsm-process-vscode build` (writes `dist/extension.cjs`).
2. Make the server reachable. **Until statewalker-fsm#339 is fixed, the built server cannot
   start** (the built `fsm-process.core` throws when loaded), so run it from this repository's
   sources: set `fsmProcess.server.command` to
   `["npx", "tsx", "--conditions=source", "/path/to/statewalker-fsm/packages/fsm-process.lsp/src/node/bin.ts", "--stdio"]`.
   Once #339 is fixed: install `@statewalker/fsm-process.lsp` in the workspace you open (its
   `node_modules/.bin/fsm-process-lsp` is used first) or globally (`fsm-process-lsp` on the
   PATH), and leave the setting empty.
3. Open this folder in VS Code and press F5 (Run Extension), or package it with
   `npx @vscode/vsce package --no-dependencies` after the build.

The extension activates in a workspace that contains a `process.fsm.json` or `process.json`, sends
those documents to the server, and tells it of changes to the library's other files.

## Files

| Path | Purpose |
| --- | --- |
| `src/extension.ts` | `activate`/`deactivate`: the `vscode-languageclient` client over stdio |
| `src/options.ts` | which command starts the server, which documents it gets (tested without VS Code) |

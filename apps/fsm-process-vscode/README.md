# fsm-process-vscode

The VS Code client of [`@statewalker/fsm-process.lsp`](../../packages/fsm-process.lsp): diagnostics
from the engine's validation and completion of state, event and process names in a process
library's `process.json` and `process.fsm.json` (statewalker-root#648, "VS Code first").
Private: not published to the Marketplace yet.

## How to run it

1. `pnpm install`, then `pnpm --filter fsm-process-vscode build` (writes `dist/extension.cjs`).
2. Make the server reachable: install `@statewalker/fsm-process.lsp` in the workspace you open
   (its `node_modules/.bin/fsm-process-lsp` is used first) or globally (`fsm-process-lsp` on the
   PATH), or set `fsmProcess.server.command` to the command, for example
   `["node", "/path/to/fsm-process.lsp/dist/node/bin.js", "--stdio"]`.
3. Open this folder in VS Code and press F5 (Run Extension), or package it with
   `npx @vscode/vsce package --no-dependencies` after the build.

The extension activates in a workspace that contains a `process.fsm.json` or `process.json`, sends
those documents to the server, and tells it of changes to the library's other files.

## Files

| Path | Purpose |
| --- | --- |
| `src/extension.ts` | `activate`/`deactivate`: the `vscode-languageclient` client over stdio |
| `src/options.ts` | which command starts the server, which documents it gets (tested without VS Code) |

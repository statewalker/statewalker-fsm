# fsm-process-vscode

The VS Code extension of FSM processes. Private: not published to the Marketplace or Open VSX.
It holds no logic of its own; it starts two servers as processes:

- **Definitions** (statewalker-root#648): the client of
  [`@statewalker/fsm-process.lsp`](../../packages/fsm-process.lsp): diagnostics from the engine's
  validation and completion of state, event and process names in a process library's
  `process.json` and `process.fsm.json`.
- **Debugging** (statewalker-root#646): the debug type `fsm-process`, run by the stdio adapter
  `fsm-process-dap` of [`@statewalker/fsm-process.dap`](../../packages/fsm-process.dap). What a
  launch or an attach does, how breakpoints are named and what the custom requests are is the
  adapter's README.

## How to run it

1. `pnpm install`, then `pnpm --filter fsm-process-vscode build` (writes `dist/extension.cjs`).
2. Make the language server reachable. **Until statewalker-fsm#339 is fixed, the built server
   cannot start** (the built `fsm-process.core` throws when loaded), so run it from this
   repository's sources: set `fsmProcess.server.command` to
   `["npx", "tsx", "--conditions=source", "/path/to/statewalker-fsm/packages/fsm-process.lsp/src/node/bin.ts", "--stdio"]`.
   Once #339 is fixed: install `@statewalker/fsm-process.lsp` in the workspace you open (its
   `node_modules/.bin/fsm-process-lsp` is used first) or globally (`fsm-process-lsp` on the
   PATH), and leave the setting empty.
3. Make the debug adapter reachable: the workspace folder's
   `node_modules/@statewalker/fsm-process.dap/dist/bin.js` (install the package there, or build it
   here with `pnpm --filter @statewalker/fsm-process.dap build`), or the script the setting
   `fsmProcess.adapter` names. `fsmProcess.node` is the Node executable that runs it (Node 24).
4. Open this folder in VS Code and press F5 (Run Extension), or package it with
   `npx @vscode/vsce package --no-dependencies` after the build.

The language client starts in a workspace that contains a `process.fsm.json` or `process.json`; the debugger is
there in any workspace. A debug configuration (Run → Add Configuration → "FSM process: Launch"):

```jsonc
{
  "type": "fsm-process",
  "request": "launch",
  "name": "Debug Expense",
  "library": "${workspaceFolder}/processes",
  "home": "${workspaceFolder}/.fsm-process",
  "process": "Expense",
  "stopOnEntry": true
}
```

Breakpoints go in the Breakpoints view as function breakpoints (`state:Review`, `event:approved`,
…); a variable's context menu offers "Break on Value Change".

## Files

| Path | Purpose |
| --- | --- |
| `src/extension.ts` | `activate`/`deactivate`: the debug adapter factory, then the `vscode-languageclient` client over stdio |
| `src/options.ts` | which command starts the language server, which documents it gets (tested without VS Code) |
| `src/adapter-command.ts` | which command starts the debug adapter (tested without VS Code) |

## Why it is the way it is

- **Servers run as their own processes.** The debug adapter's launch builds process libraries with
  the native esbuild and holds run leases; neither belongs in VS Code's extension host.
- **The debugger is registered before the language client starts**, and a language server that
  fails to start only shows an error: debugging works without it.
- **`engines.vscode` matches `@types/vscode`**, which `vsce package` requires.
- **Private.** Publishing (a publisher account, a name that cannot be taken back) is the human's
  decision.

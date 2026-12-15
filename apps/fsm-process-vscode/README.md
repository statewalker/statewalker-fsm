# FSM process debugger for VS Code

A minimal VS Code extension (private, not on a marketplace): it contributes the debug type
`fsm-process` and runs the stdio debug adapter `fsm-process-dap`
([`@statewalker/fsm-process.dap`](../../packages/fsm-process.dap)) as a Node process. It has no
debugger logic of its own: what a launch or an attach does, how breakpoints are named and what the
custom requests are is the adapter's README.

## How to run it

1. `pnpm install` and `pnpm --filter fsm-process-vscode build` (writes `dist/extension.js`).
2. Start VS Code with the extension: `code --extensionDevelopmentPath=apps/fsm-process-vscode
   <folder>`, where `<folder>` holds a process library (`processes/`).
3. The adapter: the folder's `node_modules/@statewalker/fsm-process.dap/dist/bin.js` (install the
   package there, or build it in this repository with `pnpm --filter @statewalker/fsm-process.dap
   build`), or the script the setting `fsmProcess.adapter` names. `fsmProcess.node` is the Node
   executable that runs it (Node 24).
4. Add a configuration (Run → Add Configuration → "FSM process: Launch") and start it:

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

## Why it is the way it is

- **The adapter runs as its own process.** The launch builds process libraries with the native
  esbuild and holds run leases; neither belongs in VS Code's extension host. The extension only
  says which command to run (`src/adapter-command.ts`, tested without VS Code).
- **Private.** Publishing to the VS Code Marketplace or Open VSX (a publisher account, a name
  that cannot be taken back) is the human's decision; packaging is `npx @vscode/vsce package`
  in this folder once the adapter is published.

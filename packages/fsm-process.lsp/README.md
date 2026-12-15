# @statewalker/fsm-process.lsp

A Language Server Protocol server for FSM process definitions (the process libraries of
`@statewalker/fsm-process.core`). Decided and built in
[statewalker-root#648](https://github.com/statewalker/statewalker-root/issues/648).

## What it does

- **Diagnostics from the build's validation.** Each edit, save or file change runs
  `validateLibrary` (the same function `fsm-process validate` and the build run) over the edited
  document's whole library: the files on disk, with every open document's unsaved text laid over
  them. Every issue becomes a diagnostic with `source: "fsm-process"`, `code` = its rule (`F1`,
  `P2`, `fsm/M2`, …) and its own severity (`error`, `warning`; any other is shown as information).
- **Completion** in `process.fsm.json`: state names in a transition's source and target, event
  names in its event (the source state's, its ancestors' and the engine's own `failed`,
  `childFailed`, `timedOut`, `cancel`), and the library's processes in a spawn's `process`.

Not yet: inline values from a run being debugged (they wait for the debugger connection;
statewalker-root#648).

## Usage

```sh
npm install -g @statewalker/fsm-process.lsp
fsm-process-lsp --stdio
```

The server speaks LSP on stdin/stdout (`--stdio` is accepted and implied). Point an editor's LSP
client at it for `process.json` and `process.fsm.json` files (language `json`), for example in
Neovim:

```lua
vim.lsp.start({ name = "fsm-process", cmd = { "fsm-process-lsp", "--stdio" } })
```

A document belongs to the library that holds its process folder: the nearest folder above it with
a `process.json` or `process.fsm.json` is the process folder, and its parent is the library.

In code (any LSP connection, any place the library lives):

```ts
import { startServer } from "@statewalker/fsm-process.lsp";
import { nodeHost } from "@statewalker/fsm-process.lsp/node";

startServer(connection, nodeHost()); // then connection.listen()
```

`diagnosticsOf(issues, files)` and `completionsAt(files, file, offset)` are the same functions
without a connection.

## Why it is the way it is

- **No rule is named here.** An issue's place comes from its `path` alone: a library file
  (`Travel/process.json`) puts it on that file; a state path (`["Travel", "Choose"]`) on that
  state in the chart, narrowed to the first name the message quotes (`"bus"`) found among that
  state's own strings, else its `key`; anything else on the process's manifest or chart, else the
  library's first file, so no issue is dropped. New rules and warnings of `validate` show up
  without a change to the server.
- **The host is a parameter.** `ServerHost` (locate a document's library, read a library, a
  file's URI) keeps the server portable; `./node` is the host over the disk and the stdio entry.

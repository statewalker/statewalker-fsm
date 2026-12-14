---
"@statewalker/fsm-process.core": minor
"@statewalker/fsm-process.view.react": minor
---

The explorer and the debugger reach an engine on a host, not only in the page's Worker (statewalker/statewalker-root#768).
- **New channels** on a connection (`adapters/wire/channels.ts`): `explorer`, `debugger:run:<run>` and `debugger:process:<name>`, beside `a2ui:<run>` and `api`. `serveConnection` takes `explorer`, `debugger` and `files` (a run's file transfers on its `a2ui:<run>` channel) and refuses a channel it is not given; the run object refuses the explorer and debugger channels. Bytes in envelopes travel as `{"$bytes": base64}`.
- **One connection contract**, `EngineConnection` (`explorer()`, `views(run)`, `debugger(target)`, `close()`), with `workerConnection(worker)` and `webSocketConnection(url)`. `locateEngine(page)` reads where the engine is: `?engine=`, else the `engine.json` a host serves beside the page (`encodeEngineFile`, `readEngineFile`), else the page's Worker. `connectEngine(location, makeWorker)` connects.
- **The Node engine server**, `serveEngine({ host, app, port, webSockets })` in the node entry: an app's files, the engine file, and the engine's channels on `/connect` (the WebSocket server is the caller's).
- **view.react**: `connectionHost(connection)`, the explorer's host over a connection.

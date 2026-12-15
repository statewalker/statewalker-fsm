---
"@statewalker/fsm-process.core": minor
---

The debugger's projection as plain functions over an actor's engine API (`readDebugger`,
`readTimeline`, `debuggerAction`, `applyDebuggerEffect`), and `bindActor`, so a host with its own
view objects serves the debugger's panels without copying `createDebuggerViews`.

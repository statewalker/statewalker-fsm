---
"@statewalker/fsm.process.view-shadcn": minor
---

The debugger's History list downloads an instance's files as they were at an entry (statewalker/statewalker-fsm#360). Where the host opens archives (`DebuggerHost.openArchive`, the same as `ExplorerHost.openArchive`), each entry has a "Files" button. It streams the engine's archive of `run:<instance>?at=<stamp>` and saves it with `saveStream`.

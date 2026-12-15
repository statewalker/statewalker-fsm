---
"@statewalker/fsm-process.core": patch
---

The OPFS run store never shows a file before its content (statewalker/statewalker-fsm#267): a new
file is written whole to a hidden sibling and moved into place with the native `move()`, so a
reader in any context no longer sees it empty while its first write is open (a job record read
mid-creation failed with `Unexpected end of JSON input`). A run-store port test pins it for every
store.

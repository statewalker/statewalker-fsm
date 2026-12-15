---
"@statewalker/fsm-process.core": patch
---

The build reads process code's exports and proposed events from its tokens (#306): P2 counts only literals in event position (what a trigger's own function returns, through ternaries, `&&`, `||`, `??` and the local helpers it returns the call of, and an `event:` field), not strings in nested callbacks, arguments, comments or other strings; P3 no longer counts `export function` inside a string as an export.

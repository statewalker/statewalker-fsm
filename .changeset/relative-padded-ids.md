---
"@statewalker/fsm-process.core": minor
---

Run repository layout 2 (statewalker-fsm#243): files store no instance id their folder already
gives (log lines, snapshots, a spawn's job record, a hashed folder's `instance.id`), so the bytes a
run stores grow linearly with its nesting depth. A process may declare `childIdWidth` in its
`process.json` (1–9, default 1): its children's id segments are zero-padded to that width
(`root.0001`) and sort in creation order. Layout 1 runs are read and resumed as they are; a
resume moves them to layout 2 before writing anything.

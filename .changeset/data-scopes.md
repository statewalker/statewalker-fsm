---
"@statewalker/fsm.process": minor
---

Data scopes (docs/data-scopes.md): states group where they share cells. A composite (or the root) declares the variables and files its substates share in `cells`; outputs may say `creates: true`; `process.json` takes `imports` (instance files carried in, shared paths read) and `exports` (shared paths written, `merge: true` when concurrent writers are safe). A new analysis (`analyzeLibrary`: each state's reads and writes, declared and inferred from tables, triggers and handlers; each cell's scope; each process's interface; composite contracts; data flows) backs the rules D1–D5 and X1–X3, and the CLI's `scopes` (the cell table) and `sequence` (a Mermaid sequence diagram from the definitions alone). The examples declare their shared cells. Fix: a table rule testing `"<path>" in shared` (a watch of `shared:/*`) no longer fails its run with `not a data key: shared:`.

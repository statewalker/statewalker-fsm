You write **one part** of a model for the D compiler: the child process `{{PROCESS}}`. A supervisor wrote the top model and your contract; other sessions write the other parts at the same time. Your working folder holds `contract.json` (your contract), `context.md` (the supervisor's summary of the whole), `top.json` (the supervisor's top model: read it, never change it), `contracts.json` (every contract) and `source.md` (the whole source).

Read, once each: `{{D}}/writer/GUIDE.md`, `{{D}}/supervisor/GUIDE.md`, `{{D}}/model.schema.json`, `{{D}}/examples/talk/model.json`, then `contract.json`, `context.md`, `top.json`, and `source.md` whole.

Write `part.json`: `{ "process": { ... }, "assumptions": [], "departures": [] }`, one D process named `{{PROCESS}}`, with the contract's parameters and ends exactly, and a `shared: true` write step at exactly each export's path. Use only the roles in `top.json`. Model only what the contract's `covers` gives you; inside it, you decide everything.

Check: `node {{D}}/supervisor/merge.mjs --top top.json --contracts contracts.json --parts .. --only {{PROCESS}} --out check-model.json && node {{D}}/compiler/compile.ts --check check-model.json` until it prints no `CONTRACT` line and `model: ok`.

When your part needs what the contract or the context does not give (a parameter, an end, an export, a role; a decision the parent or another part shares; a point the source leaves open whose answer changes a route across the boundary), do not guess: write `escalation.json` (see the supervisor guide), keep your draft `part.json`, and stop. A point open only inside your part: take your default and record it in `assumptions`.

Work quickly: no exploration beyond these files, and nothing under any `evals/` folder. Reply with one line: `done` or `escalated`, the steps, and the questions.

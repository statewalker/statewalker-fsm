---
"@statewalker/fsm-process.core": minor
---

Triggers can read `children:<state>`, the children of the instance's latest visit of a state counted by status: `{ total, waiting, running, completed, failed, cancelled, terminated }` (statewalker/statewalker-fsm#280). The engine updates it on each child's change, so a join reads one value per evaluation however many children there are: `observe({ watch: ["children:Spread", "var:width"] }, (d) => d.get("children:Spread").completed === d.get("var:width") ? "joined" : undefined)`. A join over `child:*` still works, but it is handed every child on each evaluation. The scale scenarios join through the summary, and the CI sweeps check that the inputs triggers are handed grow linearly in every dimension.

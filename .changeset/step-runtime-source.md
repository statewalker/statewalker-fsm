---
"@statewalker/fsm.process": minor
---

The step runtime (`ctx.step`) can be shipped to an isolate as source: `stepRuntimeSource()` defines
`workflowStep(port)` from the runtime's own functions (`workflowStepWith`, `stepRulesWith`), and
runs the same from an engine built with kept names or minified (statewalker/statewalker-fsm#474). A
step port may answer `takeEvent` asynchronously, and bring its clock up to date (`sync`).

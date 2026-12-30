---
"@statewalker/fsm.process": patch
---

The CLI agent adapter keeps the latest valid `submit_outputs` call: a later empty or invalid one no longer replaces it, and the agent is told why a call was refused. The CLI's own valid output wins over a submission that is invalid or empty (#540).

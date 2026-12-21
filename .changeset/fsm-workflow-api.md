---
"@statewalker/fsm.process": minor
---

Cloudflare Workflows' API on the FSM engine's own records (statewalker/statewalker-root#884).
- **`ctx.step` in state handlers.** `do`, `sleep`, `sleepUntil` and `waitForEvent`, with workerd's step config, retries, backoff, timeouts, errors and replay. Records live in the instance's step journal (`instances/<instance>/steps.json`); waits run on the engine's clock, and a handler that only waits rests.
- **`fsmWorkflow(engine, { process, actor })`.** A Workflow binding over the engine's runs: `create`, `get`, `status`, `pause`, `resume`, `terminate`, `restart` and `sendEvent`. `sendEvent` answers an open input request by its id.
- **`RunHandle.sendEvent`.** Sends an event to the step API's waits.
- **The `workflows` module.** The API's types and rules, and the step runtime `createWorkflowStep`.

---
"@statewalker/fsm.process": patch
---

Three new `validate` warnings, from the fsm-process-from-description evaluations. A4: an agent state that can be visited again (a send-back or a loop) and declares file outputs lists `Read`, since Claude Code's `Write` refuses to overwrite a file the agent has not read (#420). P10: a leaf declares an event its trigger never returns, checked only when every value the trigger returns is a literal (#427; `returnedEvents` gives a trigger's events and whether they are all it returns). P11: a handler reads a variable its state declares neither as an input nor as an output (#436). `fsm-process validate --strict` fails on warnings too; without it, warnings never fail it. The examples declare what their handlers read and list `Read` on their re-visited agent states.

---
"@statewalker/fsm-process.core": patch
---

A data change recomputes only the timers of the instance it changed, not those of every live instance of every run (statewalker/statewalker-fsm#224). Each run keeps its members' next fire times, and the engine keeps its runs' (`Earliest`, `core/earliest.ts`). All of them are scanned again only when the earliest timer moves later.

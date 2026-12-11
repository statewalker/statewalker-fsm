---
"@statewalker/fsm-process.core": patch
---

The run lock's abandoned-lease scenario (`runLockSuite`) holds on slow runners
(statewalker/statewalker-fsm#196): the abandoned holder's loss is checked by its own handler right
after the lease expires, and its release is judged right after the takeover, while the new lease is
fresh. The scenario no longer waits a ttl in between, where a stalled event loop made the new holder
lose its own lease and the check blame the old one. What it checks is unchanged.

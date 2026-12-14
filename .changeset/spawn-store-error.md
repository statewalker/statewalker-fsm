---
"@statewalker/fsm-process.core": patch
---

A spawn job that cannot be written or started fails its spawning state (step check `spawn`, with the store's error) instead of leaving the run waiting forever (statewalker/statewalker-fsm#216). A job whose record the run store refuses fails with the store's error, and the change is reported even when its failure record cannot be stored.

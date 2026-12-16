---
"@statewalker/fsm.process": patch
---

`leaseRunLock` takes a `now` option, the clock its leases read (`Date.now` by default), so a test can stand for a stall past the renewal margin without a wall-clock window (#378).

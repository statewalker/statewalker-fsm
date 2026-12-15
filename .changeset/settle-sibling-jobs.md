---
"@statewalker/fsm-process.core": patch
---

A hosted run (`HostedRun.settle`, so `fsm-process start` and `answer`) no longer reports `waiting` while an agent call or a handler is at work in another instance: a request one child opened while a sibling's agent call runs is a wait only once that call is done (#361). New `engine.working(run)`: the instances with work in flight that do not wait for a person.

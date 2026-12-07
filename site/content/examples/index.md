---
title: Examples
description: "Seven state machines from packages/fsm/examples, each runnable in the page and as a Node script."
---

Each example is a Node script in
[`packages/fsm/examples`](https://github.com/statewalker/statewalker-fsm/tree/main/packages/fsm/examples)
(`node examples/01-traffic-light.ts` from `packages/fsm`). Its page runs the same
configuration here, drawn by the viewer, and shows the script.

| Example | Shows |
| --- | --- |
| [Traffic light](/examples/traffic-light/) | the sync engine by hand, a composite state, guarding events |
| [Sign-up wizard](/examples/signup-wizard/) | the sync runner, cleanup functions, a generator state, bubbling |
| [CSV parser](/examples/csv-parser/) | one event per character, a flat machine as a tokenizer |
| [Reconnecting client](/examples/async-reconnect/) | the async runner, timers in generators, back-off |
| [Pause and resume](/examples/pause-and-resume/) | dumping a running machine and restoring it elsewhere |
| [Order workflow](/examples/order-workflow/) | async steps calling services, a failure from any step |
| [One machine, two engines](/examples/one-machine-two-engines/) | the same handlers on the sync and the async runner |

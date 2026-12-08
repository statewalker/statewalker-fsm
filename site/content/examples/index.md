---
title: Examples
description: "State machines that run in the page: seven from packages/fsm/examples, also runnable as Node scripts, two more machines and an interactive schema."
---

Seven examples are Node scripts in
[`packages/fsm/examples`](https://github.com/statewalker/statewalker-fsm/tree/main/packages/fsm/examples).
Run one from `packages/fsm`:

```sh
node examples/01-traffic-light.ts
```

Its page runs the same configuration here, drawn by the viewer, and shows the script.

| Example | Shows |
| --- | --- |
| [Traffic light](/examples/traffic-light/) | the sync engine by hand, a composite state, guarding events; and a light that drives itself with timers |
| [Sign-up wizard](/examples/signup-wizard/) | the sync runner, cleanup functions, a generator state, bubbling |
| [CSV parser](/examples/csv-parser/) | one event per character, a flat machine as a tokenizer |
| [Reconnecting client](/examples/async-reconnect/) | the async runner, timers in generators, back-off |
| [Pause and resume](/examples/pause-and-resume/) | dumping a running machine and restoring it elsewhere |
| [Order workflow](/examples/order-workflow/) | async steps calling services, a failure from any step |
| [One machine, two engines](/examples/one-machine-two-engines/) | the same handlers on the sync and the async runner |

Three more pages use only `@statewalker/fsm`, with no framework and no build step:

| Example | Shows |
| --- | --- |
| [Light bulb](/examples/light-bulb/) | the smallest useful machine, with a statechart and descriptions that follow the active state |
| [Coffee machine](/examples/coffee-machine/) | a hierarchical machine: nested states, an interactive statechart, events that bubble from a leaf up to a parent |
| [Multi-layer schema](/examples/multi-layer-schema/) | one set of states across documentation, prototypes, designs, code and components |

For the concepts behind them, read [States, events and transitions](/documentation/concepts/)
and [Hierarchy and lifecycle](/documentation/concepts/hierarchy/).

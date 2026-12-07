---
title: Examples
description: "State machines that run in the page: seven from packages/fsm/examples, also runnable as Node scripts, and three smaller demos."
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

Three more machines use only `@statewalker/fsm`, with no framework and no build step, and each
runs on its page with its configuration and the code that wires behaviour to its states:

| Example | Shows |
| --- | --- |
| [Light bulb](/examples/light-bulb/) | the smallest useful machine: two states and a `toggle` event, with the engine and with the runner |
| [Traffic light that drives itself](/examples/traffic-light/#a-light-that-drives-itself) | a cyclic machine whose states raise timed events, so it advances on its own |
| [Coffee machine](/demo/coffee-machine/) | a hierarchical machine: nested states, an interactive statechart, events that bubble from a leaf up to a parent |

For the concepts behind them, read [States, events and transitions](/documentation/concepts/)
and [Hierarchy and lifecycle](/documentation/concepts/hierarchy/).

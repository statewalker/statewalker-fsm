---
title: Hierarchical state machines for TypeScript
description: Hierarchical finite state machines in TypeScript, with a runtime you can pause and resume, a validator, statecharts and a live viewer.
kind: landing
tagline: Declare a tree of nested states, attach behaviour to each one, drive it with events, and save the whole running machine as plain data.
cta: { text: Get started, link: /introduction/ }
links:
  - { text: See the examples, link: /examples/ }
  - { text: Try the playground, link: /playground/ }
---

## A machine, running in this page

This traffic light cycles Red, Green and Yellow on `tick`. The cycle is a composite state,
`Operating`, so a `fault` raised from any color reaches the root's rule and switches to
`Blinking`. Press the events the current state accepts and watch the chart and the trace.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { trafficLight } from "@site/lib/machines.ts";

display(liveMachine(trafficLight, { invalidation }).element);
```

## Two layers: pick your altitude

Event-driven control flow (UI wizards, connection lifecycles, long-running workflows) is
painful to express with ad-hoc booleans and callbacks. StateWalker lets you write that flow
declaratively as a nested state tree and hands the hard parts to the engine: descending into
sub-states, bubbling unhandled events up to a parent, running enter and exit hooks in the right
order, and serializing the whole machine so a process can be paused, persisted and resumed.

- [The `FsmProcess` engine](/documentation/core-library/engine/) is the low-level
  machine you drive by hand with `dispatch(event)` and lifecycle hooks. Use it when you want
  full control.
- [The `startProcess` runner](/documentation/core-library/runner/) attaches per-state handlers
  through a single `load` callback and binds the machine into a shared context object. Most
  consumers use this.

New here? Start with the [introduction](/introduction/): it leads to the
[installation](/introduction/installation/) and the [quick start](/introduction/quick-start/).

## Four packages, each usable alone

| Package | What it does |
| --- | --- |
| [`@statewalker/fsm`](/packages/fsm/) | The runtime: nested states, event-driven transitions, per-state behaviour, dump and restore of a running process; async and sync engines over one traversal algorithm. No dependencies. |
| [`@statewalker/fsm-validator`](/packages/fsm-validator/) | 25 lexical, structural and semantic checks for a configuration, before it runs, and prompt texts for AI agents that write configurations. |
| [`@statewalker/fsm-charts`](/packages/fsm-charts/) | Lays a configuration out as a statechart, writes SVG, HTML and CSS, and highlights states on the rendered chart. |
| [`@statewalker/fsm-viewer`](/packages/fsm-viewer/) | The browser viewer used on this site: draws a process, follows its active states, reports clicks on states and events. |

```sh
npm install @statewalker/fsm
```

The source is on [GitHub](https://github.com/statewalker/statewalker-fsm), under the MIT
license.

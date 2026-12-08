---
title: Traffic light
description: "The low-level sync engine: a composite state, a fault from any color, guarded events, and a light that drives itself with timers."
---

A traffic light cycles Red, Green and Yellow on `tick`. The cycle lives inside the composite `Operating` state, so a `fault` raised from any color reaches the root's rule and switches to `Blinking`; `repair` goes back to `Operating`, which enters `Red` again. With the raw engine an event no state accepts would finish the machine, so the script guards each event with `isStateTransitionEnabled`.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { trafficLight } from "@site/lib/machines.ts";

display(liveMachine(trafficLight, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/01-traffic-light.ts"
```

## A light that drives itself

The light above waits for you to press `tick`. A real traffic light drives *itself*: it holds each color for a while, then advances on its own. This version cycles `Red → Green → Yellow → Red` with no outside input: each state, on entry, schedules its own `next` event and cancels it on exit. The `next` button advances it by hand.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { trafficLightView } from "@site/lib/demos.ts";
import { selfDrivingTrafficLight } from "@site/lib/demo-machines.ts";

// How long each color holds, in milliseconds:
const HOLD: Record<string, number> = { Red: 2500, Green: 2000, Yellow: 1000 };

const light = trafficLightView();
const machine = liveMachine(selfDrivingTrafficLight, {
  invalidation,
  label: "the self-driving traffic light",
  aside: light.element,
  setup: (process, send) =>
    process.onStateCreate((state) => {
      state.onEnter(() => {
        light.set(state.key);
        const id = setTimeout(() => send("next"), HOLD[state.key] ?? 1500);
        state.onExit(() => clearTimeout(id));
      });
    }),
});
display(machine.element);
```

### The configuration

A plain cycle: each color advances to the next on the same `next` event.

```ts
import type { FsmStateConfig } from "@statewalker/fsm";

const config: FsmStateConfig = {
  key: "TrafficLight",
  transitions: [
    ["", "*", "Red"],
    ["Red", "next", "Green"],
    ["Green", "next", "Yellow"],
    ["Yellow", "next", "Red"],
  ],
};
```

### Self-driving states with startProcess

No one dispatches `next` from outside: each state emits it after holding for a while. The [runner](/documentation/core-library/runner/) makes this natural: a `load` handler can return a **generator**, and every value it yields is dispatched back into the machine. The generator is stopped when the state exits, so the timer never leaks.

```ts
import { startProcess } from "@statewalker/fsm";

const HOLD: Record<string, number> = { Red: 2500, Green: 2000, Yellow: 1000 };

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

await startProcess({}, config, (stateKey) => {
  const hold = HOLD[stateKey];
  if (!hold) return [];

  // On entry, wait, then yield "next", which drives the transition.
  return [async function* () {
    await wait(hold);
    yield "next";
  }];
});
```

Each color, on entry, starts its generator: it sleeps for its hold time and yields `next`. That event fires the transition to the following color, whose generator starts in turn: a machine that runs forever with no external clock. Because the generator is `return()`-ed on exit, a color that is left early (say you added a manual override) cancels its pending `next` cleanly.

### Driving it by hand

Without the runner, the same idea is a `setTimeout` in `onEnter` and a `clearTimeout` in `onExit`, which is what powers the live light above:

```ts
process.onStateCreate((state) => {
  state.onEnter(() => {
    const id = setTimeout(() => process.dispatch("next"), HOLD[state.key] ?? 1500);
    state.onExit(() => clearTimeout(id));
  });
});
await process.dispatch("");
```

### Next

- [Coffee machine](/examples/coffee-machine/): nested states and events that bubble up the hierarchy.
- [The startProcess runner](/documentation/core-library/runner/): the full generator contract.

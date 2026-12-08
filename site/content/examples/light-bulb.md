---
title: Light bulb
description: "Code, statechart and documentation driven by one process: a light bulb whose page follows its state."
---

One process drives three things on this page: code that changes the page, the statechart, and a
description that follows the active state. The machine is the smallest worth writing: two
states, `Off` and `On`, and a `toggle` event that flips between them.

## Try it

Press **toggle**: the handlers light the bulb, the chart highlights the active state, the
description below it changes with the state, and the trace logs each state entered and left.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { lightBulbView } from "@site/lib/demos.ts";
import { lightBulb } from "@site/lib/demo-machines.ts";

const bulb = lightBulbView();
// State-specific handlers performing real actions on the page.
const handlers: Record<string, () => void | (() => void)> = {
  On: () => bulb.set(true),
  Off: () => bulb.set(false),
};
const descriptions = html`<div>
  <h2>[LightBulb] Light bulb</h2>
  <p>This statechart describes the behaviour of a light bulb with two main states: "On" and "Off".</p>
  <h3>[On] The light is on!</h3>
  <p>The light is on! Don't forget to switch it off when you leave the room.</p>
  <h3>[Off] The light is off</h3>
  <p>The light is switched off. Press <code>toggle</code> to switch it on.</p>
</div>`;
const machine = liveMachine(lightBulb, {
  invalidation,
  descriptions,
  aside: bulb.element,
  setup: (process) =>
    process.onStateCreate((state) => {
      const handler = handlers[state.key];
      if (!handler) return;
      let cleanup: void | (() => void);
      state.onEnter(() => {
        cleanup = handler();
      });
      state.onExit(() => cleanup?.());
    }),
});
display(machine.element);
```

## Configuration and handlers

```ts
import { FsmProcess, type FsmStateConfig } from "@statewalker/fsm";

const config: FsmStateConfig = {
  key: "LightBulb",
  transitions: [
    ["", "*", "Off"],        // initial: enter Off
    ["Off", "toggle", "On"], // Off + toggle → On
    ["On", "toggle", "Off"], // On  + toggle → Off
  ],
};

const process = new FsmProcess(config);
process.onStateCreate((state) => {
  state.onEnter(() => console.log(`<${state.key} event="${state.process.event}">`));
  state.onExit(() => console.log(`</${state.key}> <!-- event="${state.process.event}" -->`));
});
await process.dispatch(""); // enter Off
```

The descriptions are plain HTML: each heading reads `[StateKey] Title`, and the page shows the
text under the heading of the deepest active state.

## Next

- [Quick start](/introduction/quick-start/): the same light bulb, built step by step with the `startProcess` runner.
- [The engine, step by step](/documentation/core-library/engine/): the same light bulb with the `FsmProcess` engine.
- [Coffee machine](/examples/coffee-machine/): a hierarchical machine with the same parts.

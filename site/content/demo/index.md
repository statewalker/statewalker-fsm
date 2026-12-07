---
title: Light bulb demo
description: "Code, statechart and documentation driven by one process: a light bulb whose page follows its state."
---

This example shows how the StateWalker FSM library orchestrates three aspects of one system:

- **code**: real code works with the DOM of this page and performs state-specific actions on it;
- **statechart**: a drawing of the states and the transitions between them;
- **description**: documentation that follows the current state of the modelled system.

## Configuration and handlers

```ts
const processConfig = {
  key: "LightBulb",
  transitions: [
    ["", "*", "Off"],
    ["Off", "toggle", "On"],
    ["On", "toggle", "Off"],
  ],
};
```

```ts
const process = new FsmProcess(processConfig);
process.onStateCreate((state: FsmState) => {
  state.onEnter(async () => {
    console.log(`<${state.key} event="${state.process.event}">`);
  });
  state.onExit(async () => {
    console.log(`</${state.key}> <!-- event="${state.process.event}" -->`);
  });
});
```

## The running process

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
display(bulb.element);
display(machine.element);
```

For a hierarchical machine with the same parts, see the [coffee machine](/demo/coffee-machine/).

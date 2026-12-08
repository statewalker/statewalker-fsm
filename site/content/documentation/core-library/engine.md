---
title: The engine, step by step
description: "Build a light bulb with the FsmProcess engine: configure it, attach behaviour to its states and start it."
---

Build a light bulb with the `FsmProcess` engine in four steps:

- Step 0: [Install the library](#step-0-installation)
- Step 1: [Define the configuration of the process](#step-1-configuration)
- Step 2: [Instantiate the process](#step-2-instantiate-the-process)
- Step 3: [Associate behaviour with individual states](#step-3-associate-behaviour-with-individual-states)
- Step 4: [Start the process](#step-4-start-the-process)

The result:

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { lightBulbView } from "@site/lib/demos.ts";
import { lightBulb } from "@site/lib/demo-machines.ts";

const bulb = lightBulbView();
const machine = liveMachine(lightBulb, {
  invalidation,
  aside: bulb.element,
  setup: (process) =>
    process.onStateCreate((state) => {
      if (state.key === "On") {
        state.onEnter(() => bulb.set(true));
        state.onExit(() => bulb.set(false));
      }
    }),
});
display(machine.element);
```

## Step 0: Installation

```sh
npm install @statewalker/fsm
```

You can also import the library from a CDN:

```ts
import { FsmProcess } from "https://unpkg.com/@statewalker/fsm";
```

```ts
// or
import { FsmProcess } from "https://cdn.jsdelivr.net/npm/@statewalker/fsm";
```

## Step 1: Configuration

```ts
import type { FsmStateConfig } from "@statewalker/fsm";

const processConfig: FsmStateConfig = {
  key: "LightBulb",
  transitions: [
    ["", "*", "Off"],
    ["Off", "toggle", "On"],
    ["On", "toggle", "Off"],
  ],
};
```

Each transition is a triple of keys:

1. The previous state; empty string for initial states
2. The event triggering this transition
3. The target state; empty string for exit states

See [States, events and transitions](/documentation/concepts/) for the details.

## Step 2: Instantiate the process

```ts
import { FsmProcess } from "@statewalker/fsm";

const process = new FsmProcess(processConfig);
```

## Step 3: Associate behaviour with individual states

Here we define what each state does. See the [API reference](/documentation/core-library/api/)
for every hook.

```ts
import type { FsmState } from "@statewalker/fsm";

// Called each time the process creates a state
process.onStateCreate((state: FsmState) => {
  // Called when the process enters the state
  state.onEnter(async () => {
    console.log(`<${state.key} event="${state.process.event}">`);
  });

  // Called when the state is finished
  state.onExit(async () => {
    console.log(`</${state.key}> <!-- event="${state.process.event}" -->`);
  });
});
```

## Step 4: Start the process

Dispatch an event to take the initial transition. Any event works, since the initial rule
matches `*`; the other pages use the empty event:

```ts
await process.dispatch(""); // enter the initial state
```

## Everything together

The example below has two independent sets of state handlers: one logs, the other changes the
page. A button's click listener dispatches `toggle`.

```ts
import { FsmProcess, type FsmState, type FsmStateConfig } from "@statewalker/fsm";

// Step 1: Define the process configuration.
const processConfig: FsmStateConfig = {
  key: "LightBulb",
  transitions: [
    // The initial transition; valid for all types of events
    ["", "*", "Off"],
    // A toggle will switch the light on
    ["Off", "toggle", "On"],
    // A toggle will switch the light off
    ["On", "toggle", "Off"],
  ],
};

// Step 2: Instantiate the process
// At this stage the process can not do anything.
const process = new FsmProcess(processConfig);

// Step 3: Add behaviour for individual states.
// Two independent sets of handlers: one logs the transitions, the other changes the page.

// The logger
process.onStateCreate((state: FsmState) => {
  state.onEnter(async () => {
    console.log(`<${state.key} event="${state.process.event}">`);
  });
  state.onExit(async () => {
    console.log(`</${state.key}> <!-- event="${state.process.event}" -->`);
  });
});

// Fire a transition when the user clicks the button
const lightBulbButton = document.querySelector("#light-bulb-example .light-bulb-switch")!;
lightBulbButton.addEventListener("click", () => {
  process.dispatch("toggle");
});

// State-specific changes to the page
const lightBulbContainer = document.querySelector("#light-bulb-example")!;
const handlers: Record<string, () => void | (() => void)> = {
  // Add a CSS class when the "On" state is entered
  On: () => lightBulbContainer.classList.add("active"),
  // Reset it when the bulb is switched off
  Off: () => lightBulbContainer.classList.remove("active"),
};
process.onStateCreate((state) => {
  const handler = handlers[state.key];
  if (!handler) return;

  let cleanup: void | (() => void);
  state.onEnter(() => {
    cleanup = handler();
  });
  state.onExit(() => {
    cleanup?.();
  });
});

// Step 4: start the process!
await process.dispatch("");
```

---
title: Coffee machine
description: "A hierarchical coffee machine: nested states, an interactive statechart and descriptions that follow the active state."
---

A coffee machine waits for a selection, checks that the drink is available, prepares it and
dispenses it. `WaitForSelection`, `PrepareDrink`, `DispenseDrink` and `ShowError` are composite
states: each has its own small machine inside, and an event its current child does not handle
bubbles up to it. Press the events the current state accepts, or click a transition on the
chart; the description below the chart follows the active state.

```js cell
const direction = view(
  Inputs.radio(
    new Map([
      ["Top to bottom", "tb"],
      ["Left to right", "lr"],
      ["Bottom to top", "bt"],
      ["Right to left", "rl"],
    ]),
    { label: "Graph direction", value: "lr" },
  ),
);
```

```js cell
const restart = view(Inputs.button("Restart"));
```

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { coffeeMachine } from "@site/lib/demo-machines.ts";

restart;
const descriptions = html`<div>
  <h2>[CoffeeMachine] Coffee machine</h2>
  <p>This state machine describes the behaviour of a coffee machine.</p>
  <h3>[WaitForSelection] Wait for selection</h3>
  <p>Wait for the user's selection of a coffee. The initial sub-state.</p>
  <h3>[DisplayWelcomeScreen] Welcome screen</h3>
  <p>A big welcome message! Touch the screen to see the drinks.</p>
  <h3>[DisplayOptions] Drink options</h3>
  <p>Shows a menu with different drinks: tea, milk, coffee.</p>
  <h3>[CheckAvailability] Check availability</h3>
  <p>The machine checks that the selected kind of coffee is available.</p>
  <h3>[PrepareDrink] Prepare the drink</h3>
  <p>Preparing the selected drink.</p>
  <h3>[ShowError] Show an error</h3>
  <p>Something went wrong. Tell the client about the error and let them return to the drink selection menu.</p>
  <h3>[DispenseDrink] Dispense the drink</h3>
  <p>The prepared drink is pouring into the cup.</p>
</div>`;
display(liveMachine(coffeeMachine, { invalidation, direction, descriptions }).element);
```

## The configuration

```ts
import type { FsmStateConfig } from "@statewalker/fsm";

const config: FsmStateConfig = {
  key: "CoffeeMachine",
  transitions: [
    ["", "*", "WaitForSelection"],
    ["WaitForSelection", "select", "CheckAvailability"],
    ["CheckAvailability", "ok", "PrepareDrink"],
    ["CheckAvailability", "error", "ShowError"],
    ["PrepareDrink", "done", "DispenseDrink"],
    ["DispenseDrink", "taken", "WaitForSelection"],
    ["ShowError", "acknowledge", "WaitForSelection"],
  ],
  states: [
    {
      key: "WaitForSelection",
      transitions: [
        ["", "*", "DisplayWelcomeScreen"],
        ["DisplayWelcomeScreen", "touch", "DisplayOptions"],
        ["DisplayOptions", "select", ""],
        ["DisplayOptions", "timeout", "DisplayWelcomeScreen"],
      ],
      states: [{ key: "DisplayWelcomeScreen" }],
    },
    { key: "CheckAvailability" },
    {
      key: "PrepareDrink",
      transitions: [
        ["", "*", "HeatWater"],
        ["HeatWater", "done", "BrewCoffee"],
      ],
      states: [
        {
          key: "HeatWater",
          transitions: [
            ["", "*", "CheckTimer"],
            ["CheckTimer", "timeout", "CheckTimer"],
            ["CheckTimer", "done", ""],
          ],
        },
      ],
    },
    {
      key: "DispenseDrink",
      description: "State where the machine is dispensing the prepared drink.",
      transitions: [
        ["", "*", "WaitForPickup"],
        ["WaitForPickup", "taken", ""],
      ],
    },
    {
      key: "ShowError",
      description: "State where the machine is showing an error message.",
      transitions: [
        ["", "*", "DisplayErrorMessage"],
        ["DisplayErrorMessage", "acknowledge", ""],
      ],
    },
  ],
};
```

Transitions are declared on the parent of the states they connect: the root routes between
the phases, and each phase routes between its own steps. `["DisplayOptions", "select", ""]`
finishes `WaitForSelection`, and the root's `["WaitForSelection", "select", "CheckAvailability"]`
takes the same `select` on to the next phase.

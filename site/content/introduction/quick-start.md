---
title: Quick start
description: "Build a light bulb with the startProcess runner, then a media player whose states nest and whose events bubble up."
---

Let's build a light bulb that toggles between `Off` and `On`. It is about the smallest machine that still shows every core idea: a configuration of states and transitions, a runner that runs it, and per-state behaviour that fires as the machine moves. Then we nest states inside a media player.

If you have not installed the package yet, see [Installation](/introduction/installation/): `npm install @statewalker/fsm`.

## The machine, live

Here is the machine we are about to build. Press **toggle** to dispatch the `toggle` event and watch the active state move between `Off` and `On`:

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
      state.onEnter(() => {
        if (state.key === "On") bulb.set(true);
        if (state.key === "Off") bulb.set(false);
      });
    }),
});
display(machine.element);
```

## Step 1: describe the machine

A machine is a plain object. Give the root a `key`, then list the transitions as `[from, event, to]` triples. The empty string `""` marks the *initial* transition (which state to enter first); `"*"` is a wildcard that matches any state or event.

```ts
import type { FsmStateConfig } from "@statewalker/fsm";

const config: FsmStateConfig = {
  key: "LightBulb",
  transitions: [
    ["", "*", "Off"],        // start in Off
    ["Off", "toggle", "On"], // toggle turns it on
    ["On", "toggle", "Off"], // toggle turns it off
  ],
};
```

That is the entire model. There is no code in it yet: it is data you could serialize, diff, or generate. The `FsmStateConfig` type makes TypeScript read each transition as a triple. See [States, events and transitions](/documentation/concepts/) for the full semantics.

## Step 2: run it with startProcess

The `startProcess` runner attaches behaviour to states. You give it a shared `context` object, the `config`, and a `load` callback. Each time the machine enters a state, `load(stateKey, event)` returns the handlers to run for that state. A handler receives the context and may return a cleanup function that runs on exit.

```ts
import { startProcess } from "@statewalker/fsm";

const handle = await startProcess(
  {},        // shared context object
  config,
  (stateKey) => {
    if (stateKey === "On") {
      return [() => {
        console.log("Light is ON");
        return () => console.log("…leaving On");
      }];
    }
    if (stateKey === "Off") {
      return [() => console.log("Light is OFF")];
    }
    return [];
  },
);

// The machine has entered "Off". Drive it from your own code:
await handle.dispatch("toggle"); // Off → On
```

Inside a handler, you dispatch events through the context: `startProcess` binds a dispatch function under the `KEY_DISPATCH` key, so any handler can move the machine forward. Here a button toggles the light:

```ts
import { KEY_DISPATCH, startProcess } from "@statewalker/fsm";

const button = document.querySelector("button")!;
const context: Record<string, any> = {};
await startProcess(context, config, () => [
  (context) => {
    button.onclick = () => context[KEY_DISPATCH]("toggle");
    return () => { button.onclick = null; };
  },
]);
```

When you are done, `handle.shutdown()` unwinds every active state, running each state's cleanup in reverse order. The [startProcess runner](/documentation/core-library/runner/) page covers the full handler contract, including *generators* that yield events to drive the machine themselves.

## Step 3: nest states

States can contain states. This media player has a composite `Active` state with `Playing` and `Paused` inside it, and one `stop` rule on the root:

```ts cell echo
import type { FsmStateConfig } from "@statewalker/fsm";

const player: FsmStateConfig = {
  key: "Player",
  transitions: [
    ["", "*", "Idle"],
    ["Idle", "play", "Active"],
    ["*", "stop", "Idle"],
  ],
  states: [
    {
      key: "Active",
      transitions: [
        ["", "*", "Playing"],
        ["Playing", "pause", "Paused"],
        ["Paused", "play", "Playing"],
      ],
    },
  ],
};
```

The synchronous runner, `startProcessSync`, takes the same arguments and has settled by the time `dispatch` returns. This cell runs four events and records each state entered and left:

```ts cell echo
import { KEY_STATES, startProcessSync } from "@statewalker/fsm";

const lines: string[] = [];
const context: Record<string, unknown> = {};
const handle = startProcessSync(context, player, (key) => [
  () => {
    lines.push(`enter ${key}`);
    return () => lines.push(`exit ${key}`);
  },
]);
for (const event of ["play", "pause", "play", "stop"]) {
  handle.dispatch(event);
  lines.push(`after "${event}": ${(context[KEY_STATES] as string[]).join(" › ")}`);
}
display(html`<pre class="fsm-log" tabindex="0">${lines.join("\n")}</pre>`);
```

`stop` has no rule in `Playing` or `Active`, so it bubbles up to the root's `* → Idle` rule, and `Playing`, then `Active`, exit on the way. The same configuration, driven from the buttons:

```ts cell
import { liveMachine } from "@site/lib/live.ts";

display(liveMachine(player, { invalidation }).element);
```

## What you built

A finite state machine whose behaviour is defined declaratively and whose transitions are explicit. The same `config` runs in the browser, Node.js, Bun or Deno: it has no DOM or platform assumptions. Adding a state means adding a `key` and a transition, not threading a new flag through existing code.

If you want full control, skip the runner and drive the `FsmProcess` engine yourself: [the engine, step by step](/documentation/core-library/engine/) builds the same light bulb with it.

## Next steps

- [Concepts overview](/concepts/): the state stack, bubbling, the two engines and the runners.
- [Hierarchy and lifecycle](/documentation/concepts/hierarchy/): nest states and control enter and exit ordering.
- [The startProcess runner](/documentation/core-library/runner/): the full handler contract and event-yielding generators.
- [Examples](/examples/): nine machines that run in the page, from a light bulb to an order workflow.

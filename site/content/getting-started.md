---
title: Getting started
description: "Install @statewalker/fsm, declare a machine, attach behaviour per state and drive it with events."
---

```sh
npm install @statewalker/fsm
```

The package has no dependencies and one entry point. It runs in browsers, Node.js and
workers.

## 1. Declare the machine

A configuration is a plain object: a `key`, `[from, event, to]` transitions, and nested
`states`. `""` as `from` is the initial state, `""` as `to` the final one, and `"*"` matches any
state or any event.

```ts cell echo
const player = {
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

## 2. Attach behaviour and run it

The runner calls `load(stateKey)` on every state entry. A handler may return a cleanup
function, which runs when the state exits. The synchronous runner has settled by the time
`dispatch` returns.

```ts cell echo
import { KEY_STATES, startProcessSync } from "@statewalker/fsm";

const lines: string[] = [];
const context: Record<string, unknown> = {};
const handle = startProcessSync(context, player, (key) => () => {
  lines.push(`enter ${key}`);
  return () => lines.push(`exit ${key}`);
});
for (const event of ["play", "pause", "play", "stop"]) {
  handle.dispatch(event);
  lines.push(`after "${event}": ${(context[KEY_STATES] as string[]).join(" › ")}`);
}
display(html`<pre class="fsm-log" tabindex="0">${lines.join("\n")}</pre>`);
```

`stop` has no rule in `Playing` or `Active`, so it bubbles up to the root's `* → Idle` rule,
and `Playing`, then `Active`, exit on the way.

## 3. Watch it

The same configuration, drawn by [`@statewalker/fsm-viewer`](/packages/fsm-viewer/) and driven
from the buttons:

```ts cell
import { liveMachine } from "@site/lib/live.ts";

display(liveMachine(player, { invalidation }).element);
```

## Where next

- [Concepts](/concepts/): the state stack, bubbling, the two engines and the runners.
- [Examples](/examples/): seven machines, each runnable here and as a Node script.
- [`@statewalker/fsm`](/packages/fsm/): the full reference.

---
title: Playground
description: "Write a configuration and run it in the page: its statechart, its events and its trace."
---

Edit the configuration (JSON) and the machine below restarts with it. Transitions may also be
written as chains, `"Idle -play-> Active -stop-> Idle"`: `toFsmStateConfig` from
[`@statewalker/fsm-charts`](/packages/fsm-charts/) normalizes them.

```js cell
import { serializeProcessConfig } from "@statewalker/fsm-charts";

const source = view(
  Inputs.textarea({
    label: "Configuration",
    rows: 16,
    width: "100%",
    monospace: true,
    submit: "Run",
    value: serializeProcessConfig({
        key: "Door",
        transitions: ["-*-> Closed", "Closed -open-> Opened -close-> Closed", "Closed -lock-> Locked -unlock-> Closed"],
      }),
  }),
);
```

```ts cell
import { toFsmStateConfig } from "@statewalker/fsm-charts";
import { liveMachine } from "@site/lib/live.ts";

let config;
try {
  config = toFsmStateConfig(JSON.parse(source));
} catch (error) {
  config = undefined;
  display(html`<p role="alert">Not JSON: ${(error as Error).message}</p>`);
}
if (config) display(liveMachine(config, { invalidation }).element);
else display(html`<p>The configuration needs a string <code>key</code>.</p>`);
```

The [validator](/validate/) checks a configuration against 25 rules before it runs.

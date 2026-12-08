---
title: Configuration builder
description: "Write a configuration in YAML and see its statechart at once; export it as JSON."
---

:::note[See also]
- [States, events and transitions](/documentation/concepts/): the main concepts of hierarchical finite state machines
- [Naming conventions](/documentation/concepts/naming-conventions/): how to name states and events
- [Configuration schema](/documentation/concepts/fsm-state-schema/): the formal definition of a configuration
:::

The builder makes it simple to define and test a workflow: write the state transition rules
in YAML and see the statechart at once. Start from one of the examples, edit it, and the chart
redraws; the machine runs, so you can also press its events. The JSON configuration is below,
ready to copy or download. To check a configuration against the validator's rules, paste the
JSON into [Validate a configuration](/validate/); to run JSON directly, use the
[playground](/playground/).

```js cell
import { coffeeMachine, lightBulb, loadRepository, smartCoffeeMachine } from "@site/lib/demo-machines.ts";

const examples = [
  {
    ...lightBulb,
    name: "Smart Light Bulb",
    description: "A smart light bulb that can be toggled on and off remotely.",
  },
  loadRepository,
  { ...coffeeMachine, name: "Coffee Machine" },
  smartCoffeeMachine,
];
const example = view(
  Inputs.select(new Map(examples.map((d) => [d.name ?? d.key, d])), { label: "Example" }),
);
```

```js cell
import YAML from "yaml";

// YAML with each transition on one line: sequences of scalars in flow style.
function yamlOf(value) {
  const doc = new YAML.Document(value);
  YAML.visit(doc, {
    Seq(_, node) {
      if (node.items.every((item) => YAML.isScalar(item))) node.flow = true;
    },
  });
  return doc.toString();
}

const content = view(
  Inputs.textarea({
    label: "Configuration (YAML)",
    rows: 20,
    width: "100%",
    monospace: true,
    value: yamlOf(example),
  }),
);
```

```ts cell
import YAML from "yaml";
import { liveMachine } from "@site/lib/live.ts";

let config;
try {
  config = YAML.parse(content);
  if (!config || typeof config.key !== "string") throw new Error("The configuration needs a string key.");
  display(liveMachine(config, { invalidation }).element);
} catch (error) {
  config = undefined;
  display(html`<p role="alert">${(error as Error).message}</p>`);
}
```

## The JSON configuration

```ts cell
import { serializeProcessConfig } from "@statewalker/fsm-charts";
import { downloadLink } from "@site/lib/demos.ts";

if (config) {
  const json = serializeProcessConfig(config);
  display(html`<pre class="fsm-log fsm-report" tabindex="0" aria-label="The JSON configuration">${json}</pre>`);
  display(html`<p>${downloadLink(json, "config.json", "Download the JSON configuration", { type: "application/json", invalidation })}</p>`);
} else {
  display(html`<p>Fix the YAML above to get its JSON.</p>`);
}
```

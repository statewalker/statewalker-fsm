---
title: Multi-layer schema
description: "One set of states across documentation, prototypes, designs, code and components, highlighted layer by layer."
---

Pick a state and a layer: the schema highlights that state across every layer, and darker
still in the layer you picked.

```js cell
const highlight = view(
  Inputs.form({
    state: Inputs.select(["Dashboard", "Edit", "Login", "Unknown"], { label: "State", value: "Edit" }),
    layer: Inputs.select(
      new Map([
        ["Documentation (doc)", "doc"],
        ["UI prototype (ui-proto)", "ui-proto"],
        ["UI design (ui-design)", "ui-design"],
        ["Code (code)", "code"],
        ["Components (comp)", "comp"],
      ]),
      { label: "Layer", value: "ui-proto" },
    ),
  }),
);
```

```ts cell
import { loadLayeredSchema } from "@site/lib/demos.ts";

const schema = await loadLayeredSchema("/components/fsm-multilayer.svg");
const figure = html`<figure class="fsm-schema">${schema.svg}<figcaption>The four states of an application across its five layers.</figcaption></figure>`;
display(figure);
```

```ts cell
schema.setStatesColor({ color: "#9ca3af" });
schema.setStatesColor({ state: highlight.state, color: "#1e3a8a" });
schema.setStatesColor({ state: highlight.state, layer: highlight.layer, color: "#dc2626" });
```

The schema ([download the SVG](/components/fsm-multilayer.svg)) draws one application's
states across the layers that implement it.

## States

- **Dashboard**: the main application view
- **Edit**: editing
- **Login**: authentication
- **Unknown**: a fallback for undefined conditions

## Layers

### Documentation (doc)
State-specific documentation, workflows and guides.

### UI prototype (ui-proto)
Low-fidelity prototypes and wireframes of each state's screen.

### UI design (ui-design)
High-fidelity designs and visual specifications.

### Code (code)
The business logic and transitions.

### Components (comp)
Reusable UI components and their state-specific configurations.

Each state is one row across the layers, so a change to `Login` shows which document,
prototype, design, code and component it touches.

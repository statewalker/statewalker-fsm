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

The `fsm-multilayer.svg` file ([download](/components/fsm-multilayer.svg)) contains a visual representation of StateWalker FSM's layered architecture, demonstrating how finite state machines can be organized across multiple abstraction layers.

## Schema Overview

The schema illustrates a multi-dimensional approach to FSM design where the same logical states exist across different implementation layers, each serving a specific purpose in the development and execution lifecycle.

### States

The schema defines four primary states:

- **Dashboard** - The main application view state
- **Edit** - The editing/modification state  
- **Login** - The authentication state
- **Unknown** - A fallback state for undefined conditions

### Layers

The architecture consists of five distinct layers:

#### 1. Documentation Layer (`doc`)
Provides state-specific documentation, workflows, and developer guides for each state.

#### 2. UI Prototype Layer (`ui-proto`) 
Contains low-fidelity prototypes and wireframes representing the user interface for each state.

#### 3. UI Design Layer (`ui-design`)
Houses high-fidelity designs, visual specifications, and styling information for each state.

#### 4. Code Layer (`code`)
Implements the actual business logic, state transitions, and functional behavior.

#### 5. Component Layer (`comp`)
Manages reusable UI components and their state-specific configurations.

## Layered Architecture Benefits

This multi-layer approach provides several advantages:

- **Separation of Concerns**: Each layer handles a specific aspect of the application
- **Independent Development**: Teams can work on different layers simultaneously
- **Modular Testing**: Individual layers can be tested and validated independently
- **Scalable Maintenance**: Changes in one layer don't necessarily impact others
- **Visual Debugging**: The schema enables visual representation of workflow states across all layers

## Interactive Features

The schema supports interactive highlighting through the `setStatesColor` function, allowing developers to:

- Highlight specific states across all layers
- Focus on particular layers for detailed analysis
- Visualize state transitions and dependencies
- Debug workflow issues through color-coded representation

This visual approach makes it easier to understand complex state relationships and debug multi-layer applications.

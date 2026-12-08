---
title: "Introduction"
description: "What StateWalker FSM is, why its states nest, and what the library gives you."
---

StateWalker FSM is a small TypeScript library for building event-driven logic as finite state machines. Instead of scattering behaviour across boolean flags and conditional statements, you describe your process as a set of states and the transitions between them. When a user logs in, the machine moves from `LoggedOut` to `LoggingIn`, then to `LoggedIn`. When a form is submitted, it transitions from `Validating` to either `ShowingErrors` or `Submitting`. Every behaviour becomes an explicit transition rather than an implicit side effect.

The whole machine is one plain object. You can see the entire flow in the configuration, test states in isolation, and add features by extending the state graph rather than weaving new conditions into existing code. The same definition runs anywhere JavaScript runs.

## Why hierarchical?

Real processes rarely fit a flat list of states. A checkout has states, but so does the payment step nested inside it. StateWalker states are *hierarchical*: a state can contain its own child states with their own transitions. Entering a composite state automatically descends into its initial child; an event a child doesn't handle bubbles up to the parent. Each level's transition table stays small and local.

## What you get

- Nested states, with events that bubble up to the parent that handles them.
- No dependencies; the same machine runs in browsers, Node.js, Bun and Deno.
- Dump a running machine to a plain object and restore it later.

Drive the machine directly with the [`FsmProcess` engine](/documentation/core-library/engine/), or let the [`startProcess` runner](/documentation/core-library/runner/) attach per-state behaviour for you. Both ship in the same package.

## Get started

1. [Installation](/introduction/installation/): add `@statewalker/fsm` to your project.
2. [Quick start](/introduction/quick-start/): build a light bulb, then a machine with nested states.

Once you have the basics, the [concepts overview](/concepts/) explains the model in depth.

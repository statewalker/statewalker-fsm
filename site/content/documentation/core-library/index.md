---
title: The core library
description: "The @statewalker/fsm library: the FsmProcess engine, the startProcess runner, serialization, tracing and the API."
---


The `@statewalker/fsm` core library provides a simple and concise API to define processes as a series of transitions between individual states, with the ability to associate specific behaviors to state activations and deactivations.

* [Getting Started](/documentation/core-library/getting-started/) -- create your first state machine with the low-level `FsmProcess` engine.
* [The startProcess Runner](/documentation/core-library/runner/) -- attach per-state behaviour through one `load` callback; the way most consumers use the library.
* [Serialization](/documentation/core-library/serialization/) -- dump a running machine to a plain object and restore it later.
* [Tracing & Logging](/documentation/core-library/tracing/) -- watch the machine move without editing any handler.
* [API Reference](/documentation/core-library/api/) -- the complete exported surface.
* [The `@statewalker/fsm` package](/packages/fsm/) -- the package README, with the runtime's full reference.
* [GitHub: Source code](https://github.com/statewalker/statewalker-fsm) -- explore the library implementation.

Some features:
- Completely self-contained library
- No external runtime dependencies
- Minimal bundle size impact
- Written in TypeScript
- Works with any JavaScript environment -- browser, Node.js and Deno compatible

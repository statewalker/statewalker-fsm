---
title: The core library
description: "The @statewalker/fsm library: the FsmProcess engine, the startProcess runner, serialization, tracing and the API."
---

The runtime package, `@statewalker/fsm`: an engine, a runner, dump and restore, and tracing.

- [The engine, step by step](/documentation/core-library/engine/): create your first state machine with the low-level `FsmProcess` engine.
- [The startProcess runner](/documentation/core-library/runner/): attach per-state behaviour through one `load` callback; the way most consumers use the library.
- [Serialization](/documentation/core-library/serialization/): dump a running machine to a plain object and restore it later.
- [Tracing and logging](/documentation/core-library/tracing/): watch the machine move without editing any handler.
- [API reference](/documentation/core-library/api/): the main exports; the [package README](/packages/fsm/) lists all of them.
- [Source code on GitHub](https://github.com/statewalker/statewalker-fsm).

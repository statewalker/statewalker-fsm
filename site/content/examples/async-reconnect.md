---
title: Reconnecting client
description: "The async runner: connecting, back-off with timers in generators, and closing from any state."
---

A client connects to a flaky server. `Connecting` runs an async generator that tries the connection and yields `connected` or `failed`; `Backoff` waits and yields `retry`, or `giveUp` after too many attempts, which ends the machine; `Connected` reconnects when the link drops. Generators are `return()`-ed when their state exits, so a pending wait never fires into the wrong state.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { client } from "@site/lib/machines.ts";

display(liveMachine(client, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/04-async-reconnect.ts"
```

---
title: Pause and resume
description: "Dump a running machine, with its per-state data, and restore it in another process."
---

A checkout runs on the sync engine, and each state records its data with `dump` hooks (the cart's items). The snapshot goes through JSON, as it would through a database or a message queue, and a new async `FsmProcess`, on a server for instance, restores it with its `restore` hooks and finishes the flow. Dumps are plain data, interchangeable between `FsmProcessSync` and `FsmProcess`.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { checkout } from "@site/lib/machines.ts";

display(liveMachine(checkout, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/05-pause-and-resume.ts"
```

---
title: One machine, two engines
description: "The same synchronous handlers on the sync runner and on the async runner, with the same result."
---

A turnstile takes coins and lets people through, and can be taken out of service. Its handlers are synchronous, so they run unchanged on `startProcessSync` and on `startProcess`, and the script checks that both runners visit the same states in the same order.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { turnstile } from "@site/lib/machines.ts";

display(liveMachine(turnstile, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/07-one-machine-two-engines.ts"
```

---
title: Order workflow
description: "An async workflow whose steps call services, with a failure from any step."
---

An order goes `Validate`, `Charge`, `Ship` on the low-level async engine (`FsmProcess`). Each step's `onEnter` is async: it calls a service, then dispatches the outcome, which is queued and applied once the step settles. A failing call does not reject `dispatch`: the process's `onStateError` handler turns it into `failed`, which any step takes to `Rejected`.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { orderWorkflow } from "@site/lib/machines.ts";

display(liveMachine(orderWorkflow, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/06-async-order-workflow.ts"
```

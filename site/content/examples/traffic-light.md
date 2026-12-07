---
title: Traffic light
description: "The low-level sync engine: a composite state, a fault from any color, and guarded events."
---

A traffic light cycles Red, Green and Yellow on `tick`. The cycle lives inside the composite `Operating` state, so a `fault` raised from any color reaches the root's rule and switches to `Blinking`; `repair` goes back to `Operating`, which enters `Red` again. With the raw engine an event no state accepts would finish the machine, so the script guards each event with `isStateTransitionEnabled`.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { trafficLight } from "@site/lib/machines.ts";

display(liveMachine(trafficLight, { invalidation }).element);
```

## The script

```ts src="packages/fsm/examples/01-traffic-light.ts"
```

---
title: Sign-up wizard
description: "The sync runner driving a UI wizard: per-state handlers, cleanup, a generator state and bubbling."
---

Three steps (`Name`, `Email`, `Confirm`) inside a `Form`, then `Saving`, which persists the answers and yields `saved`. `saved` finishes the form and the root's `Form → Done` rule fires; `cancel` from any step bubbles to the root's `* → Cancelled`. `back` on the first step has no rule, and the runner ignores it.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { wizard } from "@site/lib/machines.ts";

// `saved` is Saving's own event, as in the script: the page raises it after a pause and offers
// no button for it.
const savesItself = (process, send) =>
  process.onStateCreate((state) => {
    if (state.key !== "Saving") return;
    state.onEnter(() => {
      const id = setTimeout(() => send("saved"), 800);
      state.onExit(() => clearTimeout(id));
    });
  });
display(liveMachine(wizard, { invalidation, hidden: ["saved"], setup: savesItself }).element);
```

## The script

```ts src="packages/fsm/examples/02-signup-wizard.ts"
```

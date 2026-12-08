---
title: Concepts overview
description: "The active state stack, initial and final states, wildcards, event bubbling, the async and sync engines and the runners."
---

## The machine is a stack of active states

A process keeps a **stack** of active states from the root down to the current leaf.
Dispatching an event resolves a transition, exits the states that leave, and enters the
states that become active, always resting on a leaf. Entering a composite state enters its
initial child.

The turnstile below has a composite `InService` state (`Locked` and `Unlocked` inside it) and a
`Maintenance` state beside it. Press `coin`, then `service`: `Unlocked` exits, then
`InService`, before `Maintenance` is entered. The trace shows each enter as an opening tag
and each exit as a closing one.

```ts cell
import { liveMachine } from "@site/lib/live.ts";
import { turnstile } from "@site/lib/machines.ts";

display(liveMachine(turnstile, { invalidation }).element);
```

## Transitions and their wildcards

Transitions are `[from, event, to]` tuples, declared on the parent of the states they
connect:

| Written | Means |
| --- | --- |
| `["", "*", "Idle"]` | the initial state is `Idle`, whatever event entered the parent |
| `["Saving", "saved", ""]` | `saved` in `Saving` finishes the parent state |
| `["*", "cancel", "Cancelled"]` | `cancel` from any child goes to `Cancelled` |
| `["Unlocked", "*", "Locked"]` | any event in `Unlocked` goes to `Locked` |

## An unhandled event bubbles up

When the current leaf has no rule for an event, it exits and its parent's rules are checked
for the same event, and so on up the tree. That is how an event handled only by an outer
state fires from deep inside, and why an event **nobody** handles unwinds the whole machine.
The runners (`startProcess`, `startProcessSync`) and this site's buttons only dispatch an
event some active state accepts (`isStateTransitionEnabled`), so a stray event is ignored.

In the sign-up wizard, `cancel` is declared once, on the root, yet works from every step of
the form:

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

## Two engines, one traversal

|  | async (handlers may return promises) | sync (plain functions) |
| --- | --- | --- |
| **Engine**, driven with `dispatch(event)` and lifecycle hooks | `FsmProcess`, `FsmState` | `FsmProcessSync`, `FsmStateSync` |
| **Runner**, per-state handlers from one `load` callback | `startProcess` → `ProcessHandle` | `startProcessSync` → `ProcessHandleSync` |

Both engines are built from the same pure traversal steps, so they visit states in the same
order, and a dump taken from one can be restored into the other. Use the async flavour when a
handler awaits I/O, the sync one otherwise.

## Read on

- [States, events and transitions](/documentation/concepts/): the configuration format in detail.
- [Hierarchy and lifecycle](/documentation/concepts/hierarchy/): initial children, shared
  sub-machines and the order of enter and exit hooks.
- [The startProcess runner](/documentation/core-library/runner/) and the
  [API reference](/documentation/core-library/api/): handlers, generators that yield events, dump
  and restore.

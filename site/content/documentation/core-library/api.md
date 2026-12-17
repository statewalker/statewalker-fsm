---
title: API reference
description: "The exported surface of @statewalker/fsm: configuration, FsmProcess, FsmState, startProcess, transition queries and tracing."
---

The main exports of the package root. The [package README](/packages/fsm/) lists all of them.

```ts
import {
  FsmProcess, FsmState,
  startProcess, KEY_DISPATCH, KEY_TERMINATE, KEY_STATES, KEY_EVENT,
  getStateTransitions, isStateTransitionEnabled,
  setProcessTracer, setStateTracer, setProcessPrinter,
} from "@statewalker/fsm";
```

There are two entry points: the low-level [`FsmProcess`](#fsmprocess) engine and the higher-level [`startProcess`](#startprocess) runner built on top of it. Each has a synchronous twin ([below](#synchronous-engine-and-runner)). Types are exported alongside their values.

---

## Configuration

### `FsmStateConfig`

The declarative shape you pass to `FsmProcess` or `startProcess`. One plain object describes an entire hierarchical machine, so it stays serializable and inspectable.

```ts
type FsmStateConfig = {
  key: string;
  transitions?: [from: string, event: string, to: string][];
  states?: FsmStateConfig[];
} & Record<string, unknown>;
```

- `key` — the state's name, unique among its siblings.
- `transitions` — `[from, event, to]` triples between this state's **direct** children. `""` is the initial (`from`) or final (`to`) pseudo-state; `"*"` is a wildcard state or event.
- `states` — nested child configs. Entering a state descends into its initial child.

The index signature lets you attach arbitrary metadata (a `description`, a label, anything). The engine ignores extra fields; they travel with the config for your own tooling. Named constants for the sentinels are exported too: `STATE_INITIAL` / `STATE_FINAL` (`""`), `STATE_ANY` / `EVENT_ANY` (`"*"`), `EVENT_EMPTY` (`""`).

**Transition resolution.** For a `(state, event)` pair the engine tries the most specific rule first, then falls back through the wildcards: `(state, event)` → `(*, event)` → `(state, *)` → `(*, *)`. If nothing matches, the state exits to its parent (as if the target were `""`). Within a running machine, an event unhandled by the current leaf bubbles up the parent chain.

---

## `FsmProcess`

The running machine — owner of the active-state stack and the traversal.

```ts
const process = new FsmProcess(config);
```

### Properties

- `state?: FsmState` — the current leaf state (undefined before start / after finish).
- `event?: string` — the event of the last dispatch.
- `config: FsmStateConfig` — the config it was built from.

### Methods

- **`dispatch(event: string): Promise<boolean>`** — feed an event to the machine and run the enter/exit cycle until it rests on a leaf. Dispatch `""` once to enter the initial state. If a dispatch is already running (e.g. a handler dispatches synchronously), the event is queued and applied when the current run settles — runs never nest. Returns `false` once the machine has finished, `true` otherwise.
- **`shutdown(event?: string): Promise<void>`** — force-exit the whole stack (root last), running every state's `onExit`. Ends the machine.
- **`dump(...args): Promise<FsmProcessDump>`** — snapshot the machine to `{ status, event, stack }`, where `stack` is root→leaf and each entry carries whatever its `dump` hooks recorded. See [Serialization](/documentation/core-library/serialization/).
- **`restore(dump, ...args): Promise<this>`** — rebuild the machine from a dump, recreating each state (firing `onStateCreate`) and replaying its `restore` hooks. Restore into a fresh, not-yet-started process.

### Callbacks

Each registration returns a disposer that unregisters it.

- **`onStateCreate(handler: (state: FsmState) => void | Promise<void>)`** — the primary extension point. Fires once for every state the machine creates; attach that state's `onEnter` / `onExit` hooks here.
- **`onStateError(handler: (state: FsmState, error: unknown) => void | Promise<void>)`** — fires whenever a state handler throws.

---

## `FsmState`

One live node in the active-state stack. Created by the engine on entry, discarded on exit, so handlers can capture per-activation closures instead of sharing machine-wide state.

### Properties

- `key: string` — this state's key.
- `parent?: FsmState` — the enclosing state, or undefined for the root.
- `process: FsmProcess` — the owning machine.

### Callbacks

Each returns a disposer.

- **`onEnter(handler: (state) => void | Promise<void>)`** — run when the state is entered. Async handlers are awaited before the machine proceeds.
- **`onExit(handler: (state) => void | Promise<void>)`** — run when the state exits. Several `onExit` handlers on one state run in reverse registration order.
- **`onStateError(handler: (state, error) => void | Promise<void>)`** — handle an error thrown by another handler on this state; also bubbles to the process.
- **`dump(handler: (state, data, ...args) => void | Promise<void>)`** — write this state's fields into `data`, the state's entry in the snapshot; `args` are those given to `process.dump(...args)`.
- **`restore(handler: (state, data, ...args) => void | Promise<void>)`** — read this state's fields back from `data`.

> There is no `getData` / `setData` on `FsmState`. Per-state data that must survive a dump lives in the `dump` / `restore` handlers' `data` bag; transient per-activation data lives in your handler closures.

---

## `startProcess`

The ergonomic runner. Builds an `FsmProcess`, installs behaviour from one `load` callback, and binds the machine into a shared `context`.

```ts
const handle = await startProcess(context, config, load, startEvent = "");
```

- `context` — a shared object your handlers read and write; the machine binds itself into it (see keys below).
- `config` — the `FsmStateConfig`.
- `load(state: string, event: string | undefined): StageHandler[] | Promise<StageHandler[]>` — returns the handlers to run for a state on entry.
- `startEvent` — the initial event dispatched to enter the machine (default `""`).

It returns a [`ProcessHandle`](#processhandle). `startFsmProcess` is an exported alias of `startProcess`.

### `StageHandler`

```ts
type StageHandler<C> = (context: C) =>
  | void
  | (() => void | Promise<void>)                 // cleanup, registered as onExit
  | AsyncGenerator<string> | Generator<string>   // events to dispatch back
  | Promise<void | (() => void | Promise<void>)>;
```

A handler runs on entry with the shared context. Its **return value** wires up the rest:

- return nothing — no teardown;
- return a function — registered as this state's `onExit` cleanup;
- return a generator — run concurrently; each yielded string is dispatched back into the machine (self-driving / reactive states), and the generator is `return()`-ed automatically on exit.

### Context keys

`startProcess` binds the machine into `context` under these exported keys, so any handler reaches the running machine uniformly:

- **`KEY_DISPATCH`** — `(event: string) => Promise<void>`, dispatches an event (guarded — ignores events with no matching transition).
- **`KEY_TERMINATE`** — `() => Promise<void>`, shuts the machine down.
- **`KEY_STATES`** — the current state-key stack (root→leaf), refreshed on every transition.
- **`KEY_EVENT`** — the last dispatched event.

### `ProcessHandle`

```ts
interface ProcessHandle {
  dispatch(event: string): Promise<void>; // guarded, like KEY_DISPATCH
  shutdown(): Promise<void>;
  dump(...args): Promise<FsmProcessDump>;
  restore(dump, ...args): Promise<void>;
}
```

The caller's handle: dispatch events, stop the machine, and snapshot or rehydrate it without holding the underlying `FsmProcess`.

---

## Synchronous engine and runner

The same API without promises, for handlers that never await. Everything has happened by the time a call returns.

- **`FsmProcessSync`**, **`FsmStateSync`** — the engine and its states; `dispatch`, `shutdown`, `dump` and `restore` return their results directly.
- **`startProcessSync(context, config, load, startEvent = "")`** — the runner; `load(state, event)` returns `StageHandlerSync[]`, handlers that return nothing, a cleanup function or a sync generator. It returns a **`ProcessHandleSync`** with `dispatch`, `shutdown`, `dump` and `restore`.

A dump taken from one engine restores into the other. The [concepts overview](/concepts/#two-engines-one-traversal) compares the two.

### Other exports

- **`whenIdle(): Promise<void>`** on `FsmProcess` — resolves once no dispatch or shutdown is running.
- **`eventFilter?: (event: string) => boolean`** on both engines — checked as each queued event is taken; a rejected event is dropped. The runners set it to `isStateTransitionEnabled`.
- **`STATUS_*`** — the traversal's status constants, as found in a dump's `status`.

---

## Transition queries

Read-only helpers over the graph — for a UI that needs to know which events can fire right now.

- **`getStateTransitions(state?: FsmState): [from, event, to][]`** — the transitions reachable from `state`, collected by walking up the parent chain. The nearest state's rule for an event wins, so an inner override masks an outer fallback. Ordered outer→inner.
- **`isStateTransitionEnabled(process: FsmProcess, event: string): boolean`** — would `event` trigger any transition in the current state? Use it to enable/disable controls or to skip dead events.

---

## Tracing

See [Tracing and logging](/documentation/core-library/tracing/) for the full guide.

- **`setProcessTracer(process, print?)`** — trace every state: emits `<key event="…">` on enter and `</key>` on exit, so nested states read as nested tags. Returns a disposer that stops every state it traced, the active ones included.
- **`setStateTracer(state, print?)`** — trace a single state's lifecycle. Returns a disposer.
- **`setProcessPrinter(process, config?)`** — attach a printer that indents each line by state depth. `PrinterConfig` accepts `prefix`, `print` (defaults to `console.log`), and `lineNumbers`.
- **`getProcessPrinter(process)` / `getPrinter(state)`** — retrieve the process's printer, or `console.log` when none is attached. Printers are per process; to send one state's trace elsewhere, pass `print` to `setStateTracer`.

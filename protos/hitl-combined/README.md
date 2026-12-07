# D. Combined: state data as the source, mirrored into a slot, intents as commands

PROTOTYPE - throwaway. One of four answers to [statewalker-root#603](https://github.com/statewalker/statewalker-root/issues/603);
the scenario and the checks are in [`../hitl-approaches.md`](../hitl-approaches.md).

```sh
pnpm test        # tests/checks.test.ts: the five checks
pnpm typecheck
pnpm check       # Biome
```

## How it fits together

```
expense.ts (process)          engine.ts                     adapter.ts                 views
 Collect.enter: declare ─▶  state data per address  ──▶  keyed slot                ─▶ TextView
 Review.check, .trigger      run/instance/state/key        "fsm-process:state-data"  ─▶ A2uiView ─▶ A2UI messages
                             versioned, in the snapshot    value = data + answer()      (A2uiClient stands in
 trigger(ctx) ─ event ─▶     write(): first accepted wins   decline() intents[].call()   for a renderer)
   FsmProcess.dispatch       refusals: stale | invalid |  commands: one declaration
                             not-writable | gone           per intent, listener writes
                                  │
                             remote.ts: subscribe / snapshot / changed / removed / write / accepted / refused
                             over a MessagePort ─▶ RemoteStateData ─▶ mirrorStateData ─▶ same slot, same views
```

- **Engine** (`engine.ts`) runs the process on `FsmProcess`. On `onStateCreate` it attaches each
  state: `onEnter` gives the state a context (`declare`, `get`, `vars`), `onExit` removes the
  state's data, `dump`/`restore` carry it. The root state's snapshot carries the run id, the
  instance counter and the process variables. `snapshot()` is `JSON.stringify(fsm.dump())`.
- **State data** (`state-data.ts`): an entry per `run/instance/state/key` with `blocks`, an
  optional `request` (envelope: `id`, `kind`, `message`, `schema`, `default`, `display`,
  `addressee`, `status`, `answer`, `answeredBy`, `answeredAt`) and `intents`. A write names the
  version it saw. Checks run synchronously in `write()`, so of two writes sent in the same turn the
  first is accepted and the second is refused (`stale`, or `gone` once the state has exited).
  `invalid` comes from the schema check or the state's `check` (cross-field rules), `not-writable`
  from a closed request or an answerer of the wrong kind (`addressee: { kind: "person" }`).
- **Triggers**: after an accepted write, the owning state's `trigger(ctx)` reads the data and
  returns the next event; the engine dispatches it.
- **Adapter** (`adapter.ts`): `mirrorStateData(source, slots, { commands, registry })` registers
  each entry in the slot on entry, replaces it on each version, disposes it on exit; each slot
  value is `{ data, answer(value, by), decline(reason, by), intents: [{ name, label, call(input, by) }] }`.
  Each intent is also a `Command.required("fsm-process:intent:<address>#<name>")` declaration in a
  `CommandsRegistry` (label from the intent) with a listener that performs the write, withdrawn on
  exit. `observeEntries(slots, fn)` gives views the slot as a list of `set`/`removed` changes.
- **Views**: `TextView` (what a CLI prints, plus a log of answered/declined/withdrawn requests)
  and `A2uiView` (one surface per entry, components generated from the request's schema).
- **Remote** (`remote.ts`, about 100 lines): the JSON protocol over a `MessageChannel`. The client
  is a `StateDataSource`, so the remote side mirrors it into its own slot and attaches the very same
  views. The slot is the in-process face, the protocol the remote one.

## The checks

1. **Declare.** `Collect.enter` and `Review.enter` call `ctx.declare(key, { blocks, request, intents })`
   with the request as plain data: the schema is a JSON Schema object (`questionsSchema`,
   `approvalSchema`, flat objects of primitives and string enums: the subset Claude structured
   outputs and MCP elicitation share). The test checks the entry round-trips through JSON, that the
   slot holds the same object, and that the `cancel` intent is a command declaration whose call
   writes and moves the process to `Rejected`, after which the declaration is gone.
2. **Many places at once.** A text view and an A2UI view attach to one slot. The A2UI "user" fills
   the Collect form and clicks Submit (an A2UI action); both views move to Review. A reject without
   a comment is refused `invalid` and the refusal lands in the surface's data model at `/error`.
   Approve through the A2UI action: the text view's log says `answered by alice`, its screen no
   longer has the request; a later answer from the text view is refused `gone` (returned to it).
   A second test sends both answers in the same turn: one accepted, the other refused (`stale` or
   `gone`). A third: an `agent` answerer is refused `not-writable` for a request addressed to a person.
3. **Late joiner.** A text view and an A2UI view attached after Review opened render exactly what
   the first ones render (text compared as strings, A2UI compared as the renderer's surfaces). A
   remote client over a `MessageChannel` mirrored into a second `Slots` bus, with fresh views on
   it, renders the same too, answers through the protocol, and gets `gone` for a late answer.
4. **Stop and restart.** While Review waits, `engine.stop()` returns one JSON string; the old
   engine, slot and views are dropped. `Engine.restore(expense, json)` rebuilds the stack (FSM
   `restore` fires `onStateCreate`, the state's `restore` hook puts its data back, which the
   adapter mirrors into a fresh slot). Fresh views render text and surfaces identical to the old
   ones; the request is still open; approving reaches `Done`. A second test revises, restarts in
   the second Collect and finds the form prefilled from the request's `default`.
5. **A2UI.** The view emits `createSurface`, `updateComponents` (flat list, root `root`, children
   by id, bindings `{ path: "/answer/<field>" }`), `updateDataModel` (`/` with `answer` from the
   request's answer or default, then `/status`, `/error`) and `deleteSurface` when the entry goes.
   Components come from the schema: enum → `ChoicePicker` with its options, string/number →
   `TextField`, boolean → `CheckBox`, plus Submit/Decline buttons and one button per intent. The
   stand-in renderer (`a2ui-client.ts`) resolves the button's context bindings at click time and
   the view turns `action { surfaceId, name, context }` into `answer`/`decline`/intent writes.
   The protocol types are copied from `process-explorer-a2ui`.

All pass: `pnpm test` (9 tests), `pnpm typecheck`, `pnpm check`.

## Size

`wc -l src/*.ts`: 1133 lines, of which the core is 529 (`engine.ts` 248, `state-data.ts` 118,
`adapter.ts` 163), views 223 (`text-view.ts` 81, `a2ui-view.ts` 142), the scenario 125, the
remote protocol 101, and the A2UI support 155 (`a2ui-protocol.ts` 65 copied, `a2ui-client.ts` 90,
a renderer stand-in). Tests: 325 lines.

Concepts a **process author** learns (5): the FSM config; `declare(key, { blocks, request, intents })`;
the request envelope and its schema subset; `trigger(ctx)` returning an event; `check` for rules
the schema cannot hold (and `vars` for data carried between states).

Concepts a **view author** learns (3): the slot `fsm-process:state-data` and its value
(`data` + `answer` / `decline` / `intents[].call`); `observeEntries` (or the slot directly);
the `WriteResult` with its four refusals. A remote view author learns the seven JSON messages
instead, or uses `RemoteStateData` and gets the slot back.

## Adding things

- **A new request kind**: nothing outside the process. A kind is a string on the envelope; both
  views render from `schema`, so a new kind with a schema in the subset shows everywhere at once.
  A view wanting a special rendering for a kind switches on `request.kind`.
- **A new kind of view**: observe the slot (`observeEntries`), render `entry.data`, call
  `entry.answer`/`decline`/`intents[i].call` with the view's identity. No engine change. For a view
  in another process: `serveStateData(engine, port)` there, `RemoteStateData` + `mirrorStateData`
  here.

## What was awkward

- **Replacing a slot entry is dispose + register.** A keyed slot throws on a different value under
  the same id, so each new version shows a moment without the entry. Views reconcile once per
  microtask (`observeEntries`) to read it as one change. Then a request answered and withdrawn in
  the same turn read as "withdrawn"; `observeEntries` now remembers the last value it saw
  synchronously so a removal carries the answered version. A `replace(decl, id, value)` on the bus
  would remove both workarounds.
- **Cross-field rules don't fit the schema subset.** "Comment required unless approve" needs
  `if/then`, which MCP elicitation does not accept, so it is code (`check`), re-attached on restore
  because it is not data. A view cannot show it before the answer is sent; the refusal comes back as
  `invalid` with a detail string.
- **Two faces of an intent.** The intent is data (it is in the snapshot, its calls are recorded),
  and it is a command (a menu or an agent's tool list can find it). Commands carry no version, so a
  command call writes against the current version, while slot calls write against the version the
  view showed.
- **Stopping without exiting.** `FsmProcess.shutdown()` would run `onExit` and withdraw everything;
  stopping is therefore "dump and drop", and the engine refuses writes after `stop()` with `gone`.
- Triggers run only for the state that was written to; a trigger watching another state's data
  would need the engine to run all active triggers after every write.
- Not built: the table's "process code may call host commands through a port, results recorded".

## What it does better than the others

- **One source, many faces.** The data is plain JSON in the snapshot (restart is one string and
  nothing else), the slot gives in-process views live objects with write callbacks, the command
  registry gives menus and agents the intents, and the remote protocol gives other processes the
  same thing; the views do not know which one feeds their slot.
- **Concurrency is decided in one place.** Versioned writes with first-accepted-wins and named
  refusals hold whoever sends the write: an A2UI surface, a CLI, a remote client, a command.
- **Views are generic.** Nothing in a view is specific to the expense process or to a request kind.

# hitl-slots: approach C, "Slots"

PROTOTYPE - throwaway. One of four approaches compared in [`../hitl-approaches.md`](../hitl-approaches.md)
for [statewalker-root#603](https://github.com/statewalker/statewalker-root/issues/603).

The process runs on `@statewalker/fsm` (`FsmProcess`). On entry a state publishes its UI elements
on one keyed slot of a `@statewalker/shared-slots` bus, `uiElementsSlot`, keyed by the element's
address `<process>/<state>#<visit>/<name>`: display blocks, and input requests carrying their
declaration (kind, message, JSON Schema of the answer, default, audience) plus `answer(value, by)`
and `decline(reason, by)` callbacks. On exit it disposes them. An answer goes straight to the
publishing state: the callback validates it, asks the state (`Stage.answered` returns an event or a
refusal), withdraws the request and dispatches the event. Views observe the slot and diff its map
by address.

```
src/elements.ts   the slot and the element types (the contract between process and views)
src/schema.ts     the answer-schema subset and its validator
src/publish.ts    binds declarations to callbacks: validation, first-answer-wins, withdrawal
src/engine.ts     SlotsEngine: FsmProcess + stages, snapshot/restore
src/expense.ts    the scenario (what a process author writes)
src/text-view.ts  what a CLI prints: screen(), log, answer/decline by address
src/a2ui-view.ts  A2UI v0.9-shaped messages from the schema; actions back into answers
src/protocol.ts   A2UI types, copied from process-explorer-a2ui
```

`pnpm test` (11 tests), `pnpm typecheck`, `pnpm check` pass.

## The checks

1. **Declare** - met. Each stage's `ui(data)` returns plain declarations (`tests/1-declare.test.ts`
   round-trips them through JSON); both schemas are flat objects of primitive fields (the Claude
   structured outputs / MCP elicitation subset). One rule does not fit the subset: "comment
   required unless approve" needs `if`/`then`, so `Review.answered` checks it and refuses. The
   validator lives in `publish.ts`, so every answer is checked against the declared schema before
   the state sees it.
2. **Many places at once** - met, with a caveat. A text view and an A2UI view observe the same slot
   and both show the `approval` request; the A2UI view answers through a `submit` action; the text
   view logs `- withdrawn <address>` and drops it from its screen. A second answer is refused two
   ways: a view that looks the address up finds nothing (`is not an open request`, refused by the
   *view*); a view that held on to the element object calls a closure that is already settled
   (`is already answered`, refused by the *state*). The refusal is the call's return value, so it
   is visible to its sender only because the sender called a function in the same JS realm. The
   caveat: the text view cannot tell "answered" from "withdrawn" - a keyed slot cannot change the
   value under an id (a different value throws), so the state can only remove the element.
3. **Late joiner** - met for free. `observe` calls back at once with the current map, so a view
   attached late renders exactly what the others render (`screen()` and `surfaces()` equal); it just
   never sees the withdrawn surfaces.
4. **Stop and restart from one JSON string** - met, but this is where the approach strains. Slot
   values hold closures, so the slot itself cannot be serialized. What goes into the string: the
   process data, a visit counter per state, and the fsm dump, in which each active state's `dump`
   hook records the *declarations* of its still-open elements (answered requests left out) and its
   visit number. On `restore` the fsm fires each state's `restore` hook (not `onEnter`), which
   republishes those declarations through the same `publishElements`, rebinding the callbacks to
   the stage's `answered`/`declined`. The fresh views on a new bus render byte-identical text and
   equal A2UI surfaces, and answering `approve` reaches `Done`. The cost: a state must keep its
   declarations as data next to the live slot entries and split "declare" (on entry) from "bind
   callbacks" (on entry and on restore). That is a small copy of approach A's state data, kept only
   for the snapshot; the slot stays the live channel. Not in the string: anything a view holds (a
   half-filled A2UI form), since that lives in the views, not the process.
5. **A2UI** - met. Per element the view sends `createSurface` (slot `requests` or `display`),
   `updateComponents` (flat list, root `root`: `Column` of a message `Text`, one field per schema
   property - `ChoicePicker` for an enum, `TextField` with `textFieldType` number/url/shortText,
   `CheckBox` for a boolean - and a `Row` of Submit/Decline `Button`s whose action context binds
   `{ path: "/<field>" }`), and `updateDataModel` with the request's default. An
   `action { surfaceId, name, context }` becomes `answer` (strings read back as the schema's types)
   or `decline`; withdrawal sends `deleteSurface`. `tests/support.ts#press` plays the client:
   applies the user's edits to the data model and resolves the button's bindings.

Also covered: `revise` re-enters `Collect` prefilled under a new address (`Collect#2`), so a stale
answer to `Collect#1` cannot land on the new request; the approval refuses an answerer of kind
`agent`; declining `questions` ends in `Rejected`, declining an approval is refused.

## Size

`wc -l src/*.ts`: 735 lines, of which 65 are the copied A2UI types and 126 the scenario; the
approach's machinery (elements, schema, publish, engine) is 320, the two views 224. Tests: 328.

Concepts a **process author** learns (5): the fsm config; `Stage` (`ui`, `answered`, `declined`);
the declarations (`DisplayDecl`, `RequestDecl`); `AnswerSchema`; `Outcome` (event or refusal).
Process data must be JSON, because it goes into the snapshot.

Concepts a **view author** learns (5): the `Slots` bus (`observe`, `get`); `uiElementsSlot` and the
address; `UiElement` (display or request); `answer`/`decline` with an `Answerer` and their
`AnswerResult`; diffing the observed map by address (the slot only says "something changed").

## Adding things

- **A new request kind**: nothing to register. A stage declares `requestKind: "<kind>"` with its
  schema; both views render any schema in the subset. Only a kind that wants a different look
  (approval as three buttons) makes views switch on `requestKind`. Rules outside the subset go into
  the stage's `answered`.
- **A new kind of view**: a class that observes `uiElementsSlot`, diffs by address, renders
  declarations and calls `answer`/`decline`. It must run in the engine's JS realm: the callbacks
  do not cross a `MessageChannel`, a worker or a network. A remote view needs a protocol in
  front of the slot (addresses, writes, refusals as messages) - which is approach A's client
  protocol, not built here.

## What was awkward

- **Closures vs. the snapshot.** The live UI is closures, the snapshot needs data, so every state
  keeps both and republishes on restore (`engine.ts`'s `dump`/`restore` hooks). Forgetting the
  restore path loses the UI silently.
- **No in-place update.** A keyed slot entry cannot be replaced (different value under an id
  throws), so "answered", a progress change or a corrected default can only be shown as
  withdraw-then-publish, which views see as a new element; they cannot show *why* a request left.
- **Refusals are return values.** First-answer-wins is trivially right (one `settled` flag, single
  thread), but a refusal exists only for a synchronous caller in the same realm; there is no record
  of it anywhere else, and the answerer's identity (`by`) is whatever the view claims.
- **Answer now, transition later.** `answer` returns `{ ok: true }` before the async fsm has moved;
  callers and `snapshot()` wait for `idle()`. A snapshot taken in between would miss the request
  (it is out of `open()`) and the transition.
- **Addresses need a visit counter**, kept in the snapshot, or a revised `Collect` would reuse the
  first visit's address and a stale answer would land on the new request.
- Views diff the whole map on every change themselves; the bus gives no added/removed events.

## What it does better

Smallest path from a state to a screen: publish on entry, dispose on exit, and every view in the
process sees it, late joiners included, with no protocol, versions or subscriptions to write.
First-answer-wins and withdrawal are a flag and a disposer. Request kinds are open-ended (a string
plus a schema), and adding a view is one class. It fits in-process hosts (one page, one CLI) well;
it stops being enough as soon as the UI must be serialized or a view lives elsewhere, where the
missing piece is state data and a client protocol, i.e. approaches A or D.

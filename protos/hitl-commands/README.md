# HITL approach B: Commands

PROTOTYPE - throwaway. Approach B of [`../hitl-approaches.md`](../hitl-approaches.md): a running
`@statewalker/fsm` process asks for input by **calling a command** on a
`@statewalker/shared-commands` bus, one declaration per request kind; the answer is the call's
result. Views listen on the bus.

```
process definition (data) ──> Engine (FsmProcess)
                                 │ state entered: commands.call(AskApproval, envelope, { signal })
                                 │ state exited:  signal aborts (withdrawal)
                                 ▼
                         Commands bus ──────────────┬──────────────────────┐
                                 │ claims (prio 0)  │ observe (prio 10)    │ observe
                             RequestHub          TextView              A2uiView
                     keeps open calls; answers   render()           createSurface / ...
                     ListOpen, AnswerRequest,    answer()  ── AnswerRequest ──> hub ──> cmd.resolve
                     emits RequestClosed                    <── { accepted | refused, reason }
```

Files (`src/`): `requests.ts` (envelope, the three kind declarations `fsm:show/markdown`,
`fsm:ask/questions`, `fsm:ask/approval`, the three coordination commands, the answer
validator), `hub.ts` (the claimer), `observe.ts` (what every view does on the bus),
`engine.ts`, `process.ts` (the expense process as data), `text-view.ts`, `a2ui-view.ts`,
`protocol.ts` (A2UI types, copied).

## How the checks are met

All five pass (`tests/hitl.test.ts`), plus `tests/bus-limits.test.ts`, which shows on the bare
bus why the hub exists. `pnpm test`, `pnpm typecheck`, `pnpm check` pass.

1. **Declare.** `process.ts` is pure data (it survives `JSON.parse(JSON.stringify(...))`):
   transitions, per state a display block and an `ask` with its JSON Schema. The rule "comment
   required unless approve" is outside the MCP/structured-output subset, so it is carried beside
   the schema as data (`constraints: [{ requiredUnless: ... }]`). The test checks the payload
   the bus carries is the declared schema. Revise prefills the form through JSON Schema
   `default`.
2. **Many places at once.** Works, but not with the bus alone: one listener claims a call and a
   claim stops the lower-priority listeners (`bus-limits.test.ts`). So the **hub** claims every
   request call (priority 0, returns `true` and keeps the `Command`), and the views listen as
   observers at priority 10 (returning nothing). The A2UI action becomes an `AnswerRequest`
   call; the hub validates it, resolves the request call, and emits `RequestClosed`, on which
   the text view drops the request and notes `answered by alice`. A second answer is refused by
   the hub with a reason returned to the sender as the result of its `AnswerRequest` call. The
   bare bus would ignore it silently (`resolve` after settle is a no-op). Answers from an
   answerer whose kind the request is not addressed to, or that break the schema, are refused
   the same way.
3. **Late joiner.** The bus keeps no record of open calls (`bus-limits.test.ts`), so a view
   attaching later calls `ListOpen` on the hub (`observeRequests` does it after subscribing,
   de-duplicating by id). Its `render()` and the A2UI messages for the open surfaces equal the
   early views'.
4. **Stop and restart.** `engine.stop()` dumps the FSM to one JSON string and aborts the live
   calls (the old views see them withdrawn). Each state's dump records the envelopes it issued
   (ids, rendered markdown, prefilled schema); the root's dump records the values and the id
   counter. `Engine.restart(json, definition, newBus)` restores the FSM; the restore hooks
   **issue the same calls again** on the new bus (same ids, same payloads). Fresh views render
   exactly what the old ones did; answering reaches `Done`. What survives is not the call but
   its envelope: the restarted call is a new call that the engine awaits afresh. Nothing of
   the hub or the views is serialized: they are rebuilt from the re-issued calls.
5. **A2UI.** `surfaceMessages(envelope)` makes `createSurface`, `updateComponents` (flat list,
   `root` Column, `Text` title, `TextField` per string/number field with `{ path:
   "/answer/<key>" }`, `ChoicePicker` per enum, a `Button` whose action context is `{ answer: {
   path: "/answer" } }`) and `updateDataModel` (the defaults). `clientAction` plays the A2UI
   client (edits the data model, reads the bindings); `handleAction` turns the action into the
   answer. Answer or withdrawal sends `deleteSurface`.

## Size and concepts

Non-test source: 768 lines (`wc -l src/*.ts`): a2ui-view 181, engine 146, requests 135,
process 96, hub 68, text-view 54, observe 48, protocol 40.

- **Process author** (4): the process definition (transitions, `display`, `ask` with kind,
  JSON Schema, constraints, `addressedTo`, `prefill`, `onAnswer`); the engine (`start`,
  `stop` → JSON, `restart`). Underneath, if they write states by hand: a request is a
  `commands.call(decl, envelope, { signal })` whose result is the answer, aborted on exit, and
  the envelopes must be recorded in the state's dump to survive a restart.
- **View author** (7): the bus; the `RequestKinds` registry (one declaration per kind); the
  envelope; listening **without claiming** at `VIEW_PRIORITY`; `ListOpen` for what opened
  before; `RequestClosed`; `AnswerRequest` and its `accepted`/`refused` result.
  `observeRequests` wraps them into `opened`/`closed`/`answer`.

## Adding a request kind, adding a view

- **Kind:** one declaration in `requests.ts` and add it to `RequestKinds`; the hub and
  `observeRequests` listen to every kind in the registry. Views attached before the
  declaration was added do not see it (the registry's `onUpdate` is not wired). Each view needs
  a rendering for the kind's envelope; the kind-specific schema of the answer cannot be the
  declaration's `outputSchema` (it is per request, not per kind), so the hub validates.
- **View:** call `observeRequests(commands, { opened, closed })` and render envelopes; answer
  with `answer(...)`. Nothing on the engine side changes.

## What was awkward

- **The bus is the wrong shape for broadcast with one answer.** Every check except 1 and 5
  needs the **hub**, extra machinery that is a cost of this approach: a single claimer that
  keeps the open calls (a registry of open requests, which is what A's state data and C's slot
  are natively), plus three coordination commands. Views never touch the `Command` they
  observe except to read its payload; the "answer is the call's result" holds for the engine
  only.
- **Priority is load-bearing.** Observers must outrank the claimer or they never run; a view
  that accidentally returns a promise or `true` steals the call from every view below it.
- **Events as commands.** `RequestClosed` is a `silent` call that nobody claims: it stays
  pending forever, one leaked promise per close. Display blocks are calls that are never
  answered, withdrawn by abort.
- **Second answers are silent on the bus**; the refusal had to be built as a separate command.
- **Restart re-issues calls**, so it depends on the engine recording every envelope in the
  state dump and on the hub being up before the restore (a `required` call with no claimer
  rejects). Stopping without `shutdown` (only aborting) is needed so the FSM does not leave
  `Review`.
- Answer validation, constraints and `addressedTo` checks live in the hub, not in the
  declarations.

## What it does better

- The engine side is very small and direct: a state's request is one awaited call with an
  `AbortSignal`, the answer is its result, exit is abort. No subscription protocol.
- Request kinds are discoverable, typed declarations in a registry (label, description), the
  same mechanism the rest of the platform uses for menus and AI tool lists: an AI agent could
  be one more listener, or a request kind could be offered as a tool.
- Views are decoupled from the engine: they know the declarations and the envelope only.

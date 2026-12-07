# PROTOTYPE: HITL approach A, "State data"

Throwaway. One of four answers to [statewalker-root#603](https://github.com/statewalker/statewalker-root/issues/603)
(`../hitl-approaches.md` defines the scenario, the checks and this report).

The engine runs the `expense` process on `FsmProcessSync`. Every active state owns state data:
plain JSON objects, versioned, kept in one observable store. A display block is
`{ id, owner, version, type: "display", format: "markdown", text }`; an input request is the
envelope `{ id, owner, version, type: "request", kind, message, schema, rules?, default?, display?,
addressee?, status, answer?, declineReason?, answeredBy?, answeredAt?, writable: ["response"] }`
with `status` one of `open | answered | declined | expired | withdrawn`. Clients reach the store
only through a JSON protocol over a `MessagePort` (every message is a JSON string):

```
client → engine   { hello, client }  { subscribe, scope }  { write, requestId, id, address, baseVersion, value }
engine → client   { welcome }  { snapshot, objects }  { changed, object }  { removed, id }
                  { accepted, requestId, object }  { refused, requestId, reason: stale|invalid|not-writable|gone, current }
```

`value` is `{ action: "accept", value }` or `{ action: "decline", reason }`. The engine checks a
write in this order: the object exists (`gone`), it is a request and the address is writable and
the writer's kind matches the addressee (`not-writable`), `baseVersion` is current and the
request is open (`stale`), the answer passes the schema and rules (`invalid`). The first accepted
write wins because the engine handles one message at a time and bumps the version. Triggers are
store listeners: a request change matching a trigger's `when` proposes its event, which is
dispatched once the reply is sent. On exit a state's open requests become `withdrawn` (one
`changed`), then all its objects are `removed`.

```
src/
  definition.ts   ProcessDefinition: chart + per-state data declarations + triggers (all data)
  expense.ts      the scenario, declared as JSON-compatible data
  protocol.ts     envelope types and client protocol messages
  schema.ts       the answer validator (schema subset + `rules`)
  store.ts        StateDataStore: versioned, observable objects; tombstones for refusals
  engine.ts       Engine: FSM hooks (enter/exit/dump/restore), triggers, write rules, connect(port)
  client.ts       Client: hello/subscribe mirror and write() over a port
  text-view.ts    TextView: what a CLI prints, a frame per change, notices for its own writes
  a2ui-view.ts    A2uiView: state data → A2UI v0.9 messages, A2UI action → write; applyMessages
  a2ui-protocol.ts  copied from ../process-explorer-a2ui/src/a2ui/protocol.ts
tests/hitl.test.ts  the five checks (11 tests); tests/support.ts wires views and plays the renderer
```

## The checks

All pass (`pnpm test`: 11 tests; `pnpm typecheck`, `pnpm check` clean).

1. **Declare.** `expenseProcess` is a `ProcessDefinition` that survives `JSON.parse(JSON.stringify())`
   unchanged: no functions anywhere, triggers included (`{ request, when: { "answer.decision":
   "approve" }, event, assign }`). Schemas stay in the flat subset (string / number / integer /
   boolean properties, `enum`, `format`, `minimum`, `required`). "Comment required unless
   approve" does not fit that subset, so it is a separate declared rule
   (`rules: [{ require: "comment", unless: { decision: "approve" } }]`) that the engine enforces.
2. **Many places at once.** A `TextView` and an `A2uiView`, each on its own `MessageChannel`, both
   show the open `questions` request. The test plays the A2UI renderer: it fills the data model,
   resolves the Submit button's bindings into `action.context` and hands the `ClientAction` to the
   view, which writes. The text view gets `changed` (status `ANSWERED`, "answered by bob") before
   `removed`. Its own late answer is refused `gone`, and because the store keeps the last version
   of removed objects the refusal carries `current`, so its screen reads `refused (gone), it is
   answered`. Also tested: two concurrent answers, exactly one accepted; an invalid answer shown on
   the A2UI surface (`/error`); an `agent` writing a request addressed to `person` refused
   `not-writable`.
3. **Late joiner.** A third text view and A2UI view attached while `Review` waits: `render()` is
   identical to the first text view's, and the surfaces obtained by applying every A2UI message
   each view sent (`applyMessages`) are deep-equal, though the first view got there through
   incremental updates and the late one from a snapshot.
4. **Stop and restart.** `engine.serialize()` is one string: `{ format, process: fsm.dump() }`,
   where each state's dump `data` holds the objects it owns and the root's holds the variables and
   the id counter. The test closes every port, builds `Engine.restore(expenseProcess, json)`
   (the FSM's `restore` hooks put the objects back with their versions, no `onEnter` re-run),
   attaches fresh views: text output and A2UI surfaces equal the old views', the approval is still
   `open` at version 1, and approving through A2UI reaches `Done`. A second test covers `revise`
   → `Collect` prefilled (`default` from the `expense` variable).
5. **A2UI.** One surface per state data object (`surfaceId` = object id, `slot` = owner path):
   `createSurface`, `updateComponents` (flat list, root `root`, children by id), `updateDataModel`
   (`/answer` holds the default, `/status`, `/error`). Components come from the schema: `enum` →
   `ChoicePicker`, string → `TextField shortText`, number → `TextField number`, boolean →
   `CheckBox`; Submit's `action.context` binds each property `{ path: "/answer/<key>" }`. The view
   maps the context back to an answer (schema keys only, numeric text parsed). A withdrawn or
   removed object sends `deleteSurface` (tested with `cancel` while Review waits).

## Size and concepts

`wc -l src/*.ts`: 1072 lines, of which 65 are the copied A2UI types and 114 the scenario; the
mechanism itself (definition, protocol, schema, store, engine, client) is about 640, the two views
about 250. Tests: 319.

- A process author learns about 6 things: the FSM config, `StateDeclaration` (`data`,
  `triggers`), display and request declarations (schema, `rules`, `defaultFrom`, `addressee`,
  `display` hints), trigger `when`/`event`/`assign`, and `{{var}}` templates over variables.
- A view author learns about 5: `Client` (`connect(scope)`, `objects`, `listen`, `write`), the two
  object shapes and the request statuses, `WriteValue`, and the four refusal reasons.

**A new request kind** (say `choice` or `upload`) is a new `kind` string plus a schema: no engine
code. Views only need code if the kind wants a different widget than its schema implies; a kind
whose answer needs more than the flat subset (files, nested lists) needs schema and validator
work. **A new kind of view** is one more `Client` consumer: subscribe, render `objects`, call
`write`. It needs nothing from the engine and can live in another process, since the protocol is
JSON over a port.

## What was awkward

- The "answered" moment is brief: an accepted answer fires the trigger at once, so the state exits
  and the request is removed right after its `changed`. A view showing current state only sees
  "answered" in its scrollback (the text view keeps `frames`); there is no history in the store.
- Tombstones (last versions of removed objects) are not in the snapshot, so after a restart a
  late write to a request removed before it gets `gone` without `current`.
- Cross-field rules fall outside the schema subset; a second, home-grown rule language (`rules`)
  appeared, and every view must show it in its own way. A2UI has no place for it beyond a text.
- Triggers as data (`when` equality on paths) cover this scenario only; anything computed (an
  amount threshold, a deadline) needs either a richer expression language or code, and code in
  triggers breaks "the definition is JSON".
- `expired` is in the status type but nothing sets it: there is no clock-driven expiry.
- The A2UI renderer (binding resolution, user input) is simulated in `tests/support.ts`; no real
  renderer ran. One surface per object rather than per state: the display block and the request
  of a state are two surfaces, grouped only by `slot`.
- Writes are checked by version against what the client mirrored; a client that never saw the
  object writes with `baseVersion` 0 and gets `gone` or `stale`.
- The sync engine is used; async state handlers would need `FsmProcess` and an awaited write path.

## What it does better than the others

- **Restart is free.** The UI is data the FSM already dumps: one `JSON.stringify` of `fsm.dump()`
  is the whole running process including every open form, and fresh views rebuild from a
  `snapshot` exactly as late joiners do. Nothing (callbacks, pending promises, claims) has to be
  re-created.
- **Every view is equal and remote.** A text view, an A2UI view or an agent are all just clients
  of one JSON protocol; showing a form in several places is the default, and first-write-wins
  with explicit refusals (`stale`, `gone`, `invalid`, `not-writable` plus `current`) is decided in
  one place, the engine.
- **The process stays declarative.** Requests, displays and the transitions they cause are data,
  so they can be stored, diffed, shown in a chart viewer or generated by a model.
- **A2UI fits naturally.** State data objects map one-to-one onto surfaces, versions onto
  `updateDataModel`, removal onto `deleteSurface`; the schema drives the components.

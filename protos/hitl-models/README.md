# E. Observable models: D with form models, shared drafts and actions

PROTOTYPE - throwaway. A refinement of [D](../hitl-combined/) for [statewalker-root#603](https://github.com/statewalker/statewalker-root/issues/603);
the scenario and the checks are in [`../hitl-approaches.md`](../hitl-approaches.md).

```sh
pnpm test        # tests/checks.test.ts: the five checks plus checks 6-9
pnpm typecheck
pnpm check       # Biome
```

## For process authors

A state's `enter(ctx)` shows things, asks things and offers actions. Handlers return the event to
dispatch. Everything a state created is withdrawn when the state exits.

```ts
Collect: {
  enter(ctx) {
    ctx
      .ask("form", {
        kind: "questions",
        message: "Describe the expense",
        schema: questionsSchema,            // JSON Schema subset, as data
        default: ctx.vars.expense,          // prefill (revise)
        blocks: [{ kind: "markdown", text: "## New expense" }],
      })
      .onAnswer((answer) => {
        ctx.vars.expense = answer;
        return "answered";                  // the event
      });
    ctx.action("cancel", { label: "Cancel the expense" }, () => "cancel");
  },
},
Review: {
  enter(ctx) {
    ctx.ask("review", {
      kind: "approval",
      message: "Approve this expense?",
      schema: approvalSchema,
      addressee: { kind: "person" },
      rules: [{ require: "comment", unless: { field: "decision", in: ["approve"] },
                message: "comment is required unless approve" }],
    }).onAnswer((answer) => answer.decision as string);
  },
},
Upload: {
  enter(ctx) {
    const progress = ctx.show("progress", [{ kind: "progress", text: "0%", value: 0 }]);
    // later, from a task: progress.update([{ kind: "progress", text: "33%", value: 0.33 }]);
  },
},
```

```ts
ctx.show(key, blocks, { actions?: Record<name, { label, handler }> }): { model, update(blocks) }
ctx.ask(key, { kind, message, schema, default?, addressee?, rules?, blocks?, actions? })
  : { model: FormModel, update(blocks), onAnswer((answer, by) => event | undefined) }
ctx.action(name, { label }, (input, by) => event | undefined | Promise<...>): void
ctx.vars, ctx.run, ctx.instance, ctx.restoring
```

Every ask gets a `submit` action. Rules are data: `{ require, when?, unless?, message? }` with
`{ field, in: [...] }` conditions. After a restore, `enter` runs again with `ctx.restoring` true:
`show`/`ask`/`action` then return handles on the restored models (snapshot data wins) and only
rebind the handlers.

## For view authors

Views read one keyed slot, `fsm-process:state-data` (`modelSlot`), whose values are models. A
model is registered once when its state enters and disposed when it exits; it is never replaced:
changes come through `model.onUpdate`.

```ts
slots.observe(modelSlot, (models) => {
  for (const [address, model] of models) model.onUpdate(() => render(model));
});

model.blocks                                 // DisplayModel: address, key, version, blocks, actions
model.actions.cancel.run(input?, by?, version?)  // → Promise<WriteResult>
if (isForm(model)) {                         // FormModel: id, kind, message, schema, default,
  model.fields.title.set("Taxi", by);       //   addressee, rules, status, answer, answeredBy,
  model.fields.title.value / .error         //   fields, check(values) (pure: rules before sending)
  model.actions.submit.enabled / .status    //   idle | running | done | failed, .error
}
// WriteResult = { accepted: true, version } | { accepted: false, refusal: "stale" | "invalid" | "not-writable" | "gone", detail? }
```

Remote views: `serveModels(slots, port)` on the engine's side, `new RemoteModels(port, otherSlots)`
on the other. The client builds proxy models of the same classes in `otherSlots`; the same views
attach. `set` and `run` on a proxy send writes; the server's changes arrive through `fromJSON`.

A platform page: `toPlatformA2ui(model, by)` returns `{ messages, onAction, subscribe }`;
`messages` (A2UI v0.9-shaped) go to system.a2ui's `process(messages, { origin: "server", onAction })`,
`onAction` runs the model's action, `subscribe(process)` streams later changes.

## How it fits together

```
expense.ts                engine.ts (ModelBackend)              views
 enter(ctx): show/ask/  ─▶ models per address   ── register once ─▶ slot "fsm-process:state-data"
   action, handlers        run/instance/state/key                     ├─ TextView
                           setField: draft, last writer wins          ├─ A2uiView ─▶ A2UI messages
 onAnswer/handler ─event─▶ run: versioned, first accepted wins        │   (two-way: /fields/* → set)
   FsmProcess.dispatch     refusals: stale|invalid|not-writable|gone  └─ serveModels ─ MessagePort ─▶
                           snapshot = models' toJSON in FSM dump          RemoteModels: proxies in a
                                                                          second slot ─▶ same views
```

- `observable.ts`: the BaseClass pattern copied (`onUpdate`, `notify`, `toJSON`, `fromJSON`),
  plus `syncChildren` so a model's `fromJSON` updates its field and action models in place.
- `models.ts`: `DisplayModel`, `FormModel`, `FieldModel`, `ActionModel`, `modelFromJSON`,
  `modelSlot`. A model's `_backend` is the engine or a `RemoteModels` client.
- `schema.ts`: the schema subset and the rules, `formErrors(schema, rules, values)`.
- `engine.ts`: the process on `FsmProcess`, the state context, the writes.

**Drafts** (`field.set`): no version, no trigger; refused only when the model is gone, closed, or
the writer is not the addressee's kind. They bump the model's version and re-run
`revalidate()` (each field's `error`, each action's `enabled`), and clear a previous `failed`.
**Runs** (`action.run`): name the version the caller saw; checked synchronously (stale,
closed, addressee, schema and rules for `submit`), so of two runs sent in one turn the first wins.
`submit` merges `input` over the drafts, records `answer`, `answeredBy`, `answeredAt`, sets
`done` and calls `onAnswer`. A state-level action goes `running` → `done` around its (maybe
async) handler. A refusal while the model is open sets the action `failed` with `error` =
`"<refusal>: <detail>"`; every view shows it.

## The checks

1. **Declare.** `ask` stores the request as data on a `FormModel` (`schema`, `rules`,
   `addressee`, `default`); the test checks `JSON.parse(JSON.stringify(model))` equals
   `model.toJSON()` and that the slot holds the engine's model object. The `cancel` state-level
   action runs its handler, reaches `Rejected`, and both Collect models leave the slot.
2. **Many places at once.** A text view and an A2UI view on one slot. The A2UI user types into the
   fields (two-way binding → `field.set`) and clicks Submit (an A2UI action → `submit.run` with the
   surface's `/version`); both views move to Review; the text view logs `answered by alice`. After
   approve, a late `submit` from the text view is refused `gone`. Two submits in one turn: one
   accepted, the other refused. An agent is refused `not-writable` for drafts and runs.
3. **Late joiner.** A text and an A2UI view attached in Review (after a draft) render exactly
   what the first ones render; so do a text and an A2UI view on a remote slot fed over a
   `MessageChannel`, which then answer; a later remote run gets `gone`.
4. **Stop and restart.** `engine.stop()` returns one JSON string (the FSM dump with each state's
   models and drafts). `Engine.restore` rebuilds the models, registers them, re-runs `enter` in
   restoring mode to rebind `onAnswer` and action handlers. Fresh views render identical text and
   surfaces; approving reaches `Done`. A restart in the second Collect (after revise) keeps the
   prefill and its `onAnswer` still works.
5. **A2UI.** `createSurface`, `updateComponents` (flat, root `root`, children by id),
   `updateDataModel` (`/` first, then only the changed paths: `/fields/<name>`, `/errors`,
   `/actions`, `/version`, `/blocks`, `/status`), `deleteSurface` on exit. Fields are bound
   inputs at `/fields/<name>` (enum → `ChoicePicker`, boolean → `CheckBox`, else `TextField`),
   one Button per action with `enabled: { path: "/actions/<name>/enabled" }` and
   `context: { version: { path: "/version" } }`. `toPlatformA2ui` is exercised against the
   stand-in renderer: drafts stream in through `subscribe`, the click goes through `onAction`.
6. **Display-only progress.** A one-state process shows a progress block and updates it three
   times through the `show` handle; the text view and the A2UI surface show each value; the
   surface has only `block-0` (no inputs, no buttons) and each update is two `updateDataModel`s
   (`/version`, `/blocks`), no `updateComponents`.
7. **Drafts everywhere.** Typing a title in the A2UI surface shows at once in the local text view,
   and after the port round trip in a remote text view and a remote A2UI surface, with the form
   still open. Two edits of one field (local "Taxi", remote "Train") end with "Train" in the
   engine, the text view and both surfaces.
8. **Restart mid-draft.** Title and amount typed, then stop/restore: fresh views render the same
   text and surfaces, `/fields` holds the typed values, typing the receipt and submitting works.
9. **Rules drive `enabled`.** With no decision, or `reject` without a comment, `submit.enabled`
   is false in the engine, the A2UI data model and the remote proxy, the comment's error is at
   `/errors/comment`, and the stand-in renderer refuses to click; a comment, or `approve`, enables
   it. A CLI forcing the run gets `invalid` with the rule's message, and every view shows
   `failed: invalid: comment is required unless approve`; a remote agent's run shows
   `failed: not-writable: for person` everywhere.

All pass: `pnpm test` (15 tests), `pnpm typecheck`, `pnpm check`.

## Size

`wc -l src/*.ts`: 1520 lines. Core 761 (`engine.ts` 415, `models.ts` 176, `observable.ts` 94,
`schema.ts` 76), views 325 (`a2ui-view.ts` 231 including `toPlatformA2ui`, `text-view.ts` 94),
remote 152, scenario 108, A2UI support 174 (`a2ui-protocol.ts` 65 copied, `a2ui-client.ts` 109, a
renderer stand-in). Tests: 491 lines. D was 1133; the growth is the model classes, the per-path
A2UI diffs and the remote proxies.

Concepts a **process author** learns (5): the FSM config; `ask`/`show`/`action` and their
handles; handlers returning events; the schema subset and rules as data; `enter` re-running on
restore. A **view author** learns (3): the slot of models; the four model classes and
`onUpdate`; `set`/`run` and the `WriteResult` refusals. A remote view author learns nothing more
(`RemoteModels` gives the slot back).

## Weaknesses

- **Every draft bumps the version, and runs are versioned.** A submit after someone else typed
  is `stale`, which is arguably right (you would submit values you did not see) but surprising. A
  remote surface that types and clicks at once submits with the version from before its own
  draft came back, so it is `stale` until the round trip (the tests settle first). Separating a
  draft counter from the answer version, or submitting the values the surface shows, would fix
  it.
- **`enter` runs twice across a restore.** Handlers must be rebound, so `enter` re-runs with
  `ctx.restoring`; options passed on that run are ignored (the snapshot wins) and any side effect
  in `enter` (writing `vars`, starting a task) runs again unless guarded. Handles captured by
  background work are lost at a restart.
- **Action status is shared.** A refusal one person caused shows `failed` to everyone, until the
  next draft clears it; `running` is visible only for async state-level handlers (`submit` is
  synchronous).
- **Chatty wire.** Every keystroke is a version bump and a full-model `changed` message; proxies
  are not optimistic (a remote surface's own field is overwritten by its echo, which matters only
  if the user typed again meanwhile).
- **A2UI liberties.** Two-way binding is reported by the stand-in renderer as
  `{ surfaceId, path, value }` (`onDataChange`), not a v0.9 message; `enabled` on `Button` and the
  `version` in the action context are this prototype's conventions. `toPlatformA2ui`'s
  `onAction` argument shape is a guess (no platform dependency); it accepts either a
  `ClientAction` or its inner `action`.
- **Rules are a tiny DSL** (`require` + `when`/`unless` field-in-values). Anything richer is code
  again, or a bigger language. Required-field errors show before the user touched anything.
- **State-level actions live on a separate `actions` model** (its own surface), not next to the
  form they relate to.
- **No command registry.** D published intents as `shared-commands` declarations; E does not
  (actions are on the models). An agent's tool list would have to read the slot.

## What it does better than D

- **No dispose/register churn.** The slot holds one stable object per address; views subscribe
  to `onUpdate` and need no microtask batching or "last seen version" bookkeeping to tell
  answered from withdrawn (the removed model still says `answered`).
- **Rules before sending.** Rules are data on the model, so `enabled` and field errors are known
  before a run; the refusal path is the fallback, not the UI.
- **Drafts are shared state.** What one person types shows in every view, local and remote, and
  survives a restart, because drafts are field values in the snapshot.
- **One model, three places.** The engine's models, the remote proxies and the platform adapter
  all use the same classes; a view does not know which it holds.

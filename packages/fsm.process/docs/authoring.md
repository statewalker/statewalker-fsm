# Writing process code

The rules for a process's code (`handlers/`, `triggers/`, `exits/`, `cleanups/`), from the
fully-persistent runs of statewalker-root#687. The engine keeps nothing a run needs in memory: it
writes a checkpoint at every leaf entry and during each exit, and may unload a run at any of them.
A reload, on this host or another, rebuilds the run from the store and runs the code of its active
states **again**. So all process code is **idempotent**: running it again, over the data it left,
changes nothing. The conformance suite's replay-everything mode checks it (the package README,
"The replay-everything mode").

The whole path from a written process to a running one (chart, validation, code, forms, build,
launch) is in [from-description-to-run](from-description-to-run/README.md).

## What idempotent means for each kind of code

| Code | Runs | Idempotent means |
|---|---|---|
| Handler (`handlers/`, named after its state) | at the visit's start, and again after every reload while the state is active | it **makes the data so**: it sets variables and writes whole files, opens its forms, offers its actions, requests its jobs and records its cleanups, under fixed keys. Run again, it finds them done and changes nothing. |
| Trigger (`triggers/`, named after its leaf) | whenever the data it watches changes, at its wake-up times, and once on every load | a **pure observation**: the same data gives the same answer, however often it is asked. It reads only what it declares, keeps no memory of its own and writes nothing. |
| Exit handler (`exits/`, named after its state) | when the state exits; again if the run was reloaded during that exit | it makes the data so for the state's end; run twice, the second run changes nothing. |
| Cleanup kind (`cleanups/`, named after its kind) | for each cleanup the visit recorded, when its state exits; again if the run was reloaded before the cleanup was marked done | it removes or undoes what the cleanup names; run again, it finds it done. |

In practice:

- **Set, never increment or append.** `ctx.variables.count = items.length`, not `count += 1`;
  `ctx.files.write("log.md", whole)`, not read-then-append. A counter that must grow is data the
  trigger produces: `{ event, assign: { count: n + 1 } }` commits once, with its step.
- **Fixed keys.** Forms, actions, jobs, spawns, shown content and cleanups are named by keys the
  code fixes (`ctx.job("notify", …)`, `ctx.onExit("tmp", …)`). The same key and request finds the
  same record; never build a key from a counter or the time.
- **The time.** `ctx.now()` is the engine's clock, which moves between runs. Store a time once
  (`ctx.variables.startedAt ??= ctx.now()`), or let a trigger observe the visit's entry
  (`d.get("state:enteredAt")`) and the clock (`d.reached(t)`).
- **No effects outside the run.** A call to the world (a notification, an HTTP call, an agent) is
  a recorded job, `ctx.job(key, { kind, input })`: the engine starts it once per key and input,
  records its outcome, and decides after a crash by its recovery policy. A handler never calls
  the world itself.
- **No memory in the module.** Module-level variables, `globalThis` and closures over earlier
  calls are not reloaded: a reload, or another host, starts without them.
- **Triggers write nothing.** A trigger's view is a copy of what it watches; it returns an event
  (or a `Proposal` whose `assign` sets variables in the step it commits) and never reaches the
  run's files, variables or a handler's context.

## Forms and actions

A handler opens the forms its state declares (`asks` in the chart) and returns; it never waits for
a person. The visit's trigger observes the answer and binds it:

```ts
// handlers/main/review.ts
export function Review(ctx) {
  ctx.form("ok", { message: `Approve ${ctx.variables.expense.title}?` });
  ctx.action("withdraw", { label: "Withdraw" });
}
// triggers/review.ts
import { observe } from "@statewalker/fsm.process/triggers";
export const Review = observe({ watch: ["form:ok", "form:actions"] }, (d) => {
  if (d.get("form:actions")?.actions?.withdraw?.run) return "withdrawn";
  const ok = d.get("form:ok");
  if (ok?.status === "answered") return { event: ok.answer.value.decision, assign: { by: ok.answeredBy.id } };
  if (ok?.status === "declined" || ok?.status === "expired") return "declined";
});
```

`ctx.form(id)` opens the form, or returns the one this visit opened before, as it is now:
calling it again is the idempotent form. An answer, a decline, an expiry (a deadline) and an
action's run are data the trigger reads; the step it proposes assigns what it needs.

**Forms are declarative for every leaf.** A leaf with `asks` and no handler needs no handler to
open them: the engine opens each form on entry, whether the leaf has an events table or a trigger
in `triggers/`, with the `${}` messages and field descriptions, the `defaults` and the `write`s
and `spawn` of [form states](#events-tables-no-trigger-code). Its trigger then only decides
events from the answers. On a revisit (a self-loop such as `invalid`, a send-back), each form's
message gets the reason the previous visit ended with (the proposal's `facts.reason`) appended,
unless the message shows `${state.reason}` itself. A handler, when the leaf has one, opens its
forms itself, and the engine does none of this.

A trigger form leaf can leave the re-ask to the engine: it routes `reask` back to itself
(`["Review", "reask", "Review"]`, the event declared). Once its forms are answered or declined,
none still open, and its trigger proposes nothing, the engine proposes `reask` with the reason
"The answer was not accepted.", counted in `<State>_rounds` (reset when another event leaves);
`rounds` (`{ "max": 3, "onExhausted": "gaveUp" }`, its `event` instead of `reask`) bound the
askings. Neither checks the visit's outputs. Without that transition, a trigger proposing nothing
leaves the leaf waiting; a trigger may also return its own self-loop event with a reason.
A form leaf (asks, no prompt) need not declare outputs (P4), and a composite's asks need a
handler (H1): the engine opens only a leaf's.

## Triggers: `observe` and `subscribe`

- **`observe({ watch }, view => event | Proposal | undefined)`**: what the data is now. Use it for
  "the form is answered", "the child ended", "the deadline passed" (`watch: ["clock"]`,
  `d.reached(t)`).
- **`subscribe({ watch }, { init, on })`**: something happened since the last look. `init(view)`
  gives the first cursor from the data as the visit found it; `on(view, seen)` returns
  `{ event?, seen }`. The cursor is stored with the visit, so a change made while the run was
  unloaded is seen after the reload. `watchFolder("/inbox", { added: "received" })` is one.
- **Declare every read.** `watch` lists the keys (`var:<name>`, `file:/<path>`,
  `shared:/<path>`, `form:<id>`, `job:<key>`, `child:<instance>`, folder patterns
  `file:/<folder>/*`, kinds `var:*`, `form:*`, `job:*`, `child:*`, and `clock`). A read outside
  it throws and fails the visit. `state:enteredAt`, `state:visit` and `state:key` are always
  readable. Below a watched `var:` key a trigger reads paths (`var:order.total`), but a file is
  read only when its own key is watched: neither `shared:/gate` nor `shared:/gate/*` lets it read
  `shared:/gate/<name>.json`. Read a file whose name is computed in a handler.
- Triggers are synchronous and pure; a trigger exported as a function is a build error (P8).

## Events tables: no trigger code

A leaf may list its events in the chart instead of exporting a trigger: `events` as an ordered
list of rules, each with a condition in [CEL](https://cel.dev) (the Common Expression Language,
evaluated by `@marcbachmann/cel-js` in the host engine). The built-in table trigger fires the
first event whose `when` holds. This is how agent states, form states and decisions over
variables are written without `triggers/` code ([the Proposal example](../examples/processes/Proposal/README.md)
has none, and [Newsletter](../examples/processes/Newsletter/README.md) declares its forms' texts, its spawns and its writes too):

```json
{
  "key": "Draft",
  "outputs": {
    "files": [{ "path": "proposal.md" }],
    "variables": [
      { "name": "event" },
      { "name": "amount", "schema": { "type": "integer" } },
      { "name": "risks", "schema": { "type": "array", "items": { "type": "string" } } }
    ]
  },
  "events": [
    {
      "event": "drafted",
      "when": "outputs.event == \"drafted\" && hasHeading(files[\"proposal.md\"], \"Risks\") && size(outputs.risks) > 0",
      "message": "proposal.md needs a section ## Risks naming at least one risk.",
      "set": { "label": "string(outputs.amount) + \" \" + constants.currency" }
    },
    { "event": "declined", "when": "outputs.event == \"declined\"" }
  ],
  "rounds": { "max": 3, "onExhausted": "stuck" }
}
```

- **A rule** is `{ event, when, message?, reason?, set?, description? }`. `when` is a bool
  expression (`"true"` for always); `set` assigns variables with the step (each value an
  expression of the variable's type, where the chart types it); `reason` is a string expression
  given as the step's `facts.reason` (the next agent prompt shows it); `message` is what the agent
  is told when it is sent back. The rules' events are the leaf's events: each needs a transition
  from the leaf. A leaf has a table or a trigger export, not both.
- **What an expression reads:** `vars` (the variables), `params` (the process's parameters, typed
  by `process.json`), `outputs` (the agent's declared output variables, typed by their `schema`),
  `files["<path>"]` (the text of a declared input or output file), `forms.<id>` (`status`: `none`
  until opened, then `open`, `answered`, `declined`, `expired`, `withdrawn`; `value`, the answer;
  `reason`, the decline's), `children` (this visit's jobs: `{ key, status, end }`, `end` being the
  child's end event), `state` (`visit`, `enteredAt`, `key`, and `reason`: on a first visit the
  reason of the step that entered the state, on a later one how its previous visit ended, a
  re-ask's or a send-back's reason; `""` when none) and `constants` (the chart root's
  `constants` map; CEL reserves `const`). JSON Schema `integer` is CEL `int`: `vars.amount >
  params.threshold` compares integers, and an assigned `int` is stored as a number. Values with no
  declared type are `dyn`.
- **Functions** besides CEL's own: `normalize(s)` (lower case, punctuation and whitespace runs
  collapsed to one space), `containsLoose(a, b)` (`normalize(a)` contains `normalize(b)`),
  `parse(s)` (a JSON text's value), `lines(s)`, `hasHeading(markdown, heading)` (a heading of that
  text at any level, compared loosely), `trim(s)`.
- **Watches** are derived from the expressions: the variables and parameters they name
  (`var:*` when one is computed), the agent's outputs, the state's forms, the files when `files`
  is read, `job:*` when `children` is.
- **Agent states.** If the agent's outputs declare `event`, its schema becomes an enum of the
  table's events: the agent names the event it claims, and `when` checks the evidence. When no
  rule holds, `rounds` sends the agent back (the event `rounds.event`, default `revise`, a
  transition from the state to itself), with the `message` of the first rule for the event it
  claimed (else the first message) as the reason; after `max` calls it fires `onExhausted`. The
  calls are counted in `rounds.counter` (default `<State>_rounds`), reset when an event fires.
  Without `rounds`, an agent state where nothing holds fails. A form leaf asks its form again
  (below); any other state waits for its data to change.
- **Form states.** A leaf with `asks` and no handler opens each ask when it is entered (a table
  leaf, and a trigger leaf too: [forms are declarative for every leaf](#forms-and-actions)).
  The ask's `message` and its fields' `description`s may hold `${<cel>}` interpolations, written
  from the run's data as the form opens (the same environment, plus `shared`; `$${` is a literal
  `${`), and `defaults` maps fields to CEL expressions giving their initial values:

  ```json
  "asks": {
    "review": {
      "kind": "questions",
      "message": "Publish \"${params.title}\"? ${size(vars.sections)} sections:\n\n${files[\"newsletter.md\"]}",
      "schema": { "type": "object", "properties": {
        "decision": { "type": "string", "enum": ["publish", "redo"] },
        "redo": { "type": "string", "description": "Ids: ${join(vars.sections.map(s, s.id), \", \")}." }
      } },
      "defaults": { "decision": "\"publish\"" }
    }
  }
  ```

  A form this visit opened is not opened again: its texts are those of its opening.
- **A form asked again.** In a form leaf (a table leaf with `asks`, no `agent` block, whose rules
  test an answer: `forms.<id>.value`), an answer that satisfies no rule does not leave the run
  waiting. Once such a form is answered or declined, none of the leaf's forms is still open and no
  rule holds, the engine enters the leaf again with the event `reask`: a new visit, whose forms
  open anew, so the person answers a new request.

  ```json
  "events": [
    {
      "event": "named",
      "when": "forms.ask.status == \"answered\" && trim(forms.ask.value.name) != \"\"",
      "message": "Give a name that is not blank.",
      "set": { "name": "trim(forms.ask.value.name)" }
    }
  ]
  ```

  A blank `name` re-asks; the step's `facts` are `{ reason, form, round }`, the reason being the
  `message` of the first rule that tests the form (else `The answer did not satisfy: <its when>`).
  The re-opened form names it: its message gets the reason appended, unless the message shows
  `${state.reason}` itself (`"Name it.${state.reason != \"\" ? \" \" + state.reason : \"\"}"`).
  The askings are counted in `<State>_rounds` (`rounds.counter`), reset when an event fires.
  Without `rounds` the form is asked without limit (a person can always decline, and a decline
  no rule handles is asked again too); with `rounds` (`{ "max": 3, "onExhausted": "gaveUp" }`)
  `onExhausted` fires once `max` answers satisfied no rule. The chart gets the event and the
  transition `[<State>, "reask", <State>]` (or `rounds.event`'s) unless it routes that event from
  the leaf itself; neither a re-ask nor its exhaustion checks the visit's declared outputs. An
  expired or withdrawn form is not asked again. A leaf whose rules test only `status` waits as
  before.
- **Entry: spawn.** A leaf without a handler (a table leaf or a trigger leaf) may declare its
  children (`spawns` must list the process):

  ```json
  "spawn": {
    "forEach": "vars.sections",
    "key": "\"section-\" + item.id + \"-v\" + string(state.visit)",
    "process": "NewsSection",
    "parameters": { "id": "item.id", "heading": "item.heading", "title": "params.title" },
    "skipIf": "(\"sections/\" + item.id + \".md\") in shared && !(item.id in vars.redo)",
    "into": "written"
  }
  ```

  On entry the engine spawns one child per item of `forEach` (a list), its key and parameters
  expressions over `item`, `index` and the environment; `skipIf` skips the items it holds for, so
  a revisit spawns only what is missing; `into` (optional) is a variable that gets the keys of
  this visit's children. Two items of one key fail the visit. The table joins with its rules:
  `children.all(c, c.status == "done")`, `children.exists(c, c.end == "failed")`
  (`children` entries also carry the child's `process` and `parameters`).
- **Entry: write.** A leaf without a handler (a table leaf or a trigger leaf) may write files on
  entry:

  ```json
  "write": [
    { "path": "\"newsletter.md\"", "content": "\"# \" + params.title + \"\\n\\n\" + join(vars.sections.map(s, shared[\"sections/\" + s.id + \".md\"]), \"\\n\")" },
    { "path": "\"sections/\" + params.id + \".md\"", "content": "vars.text", "shared": true, "when": "vars.text != \"\"" }
  ]
  ```

  Each write's `path` and `content` are string expressions, `when` (optional) a bool. A write
  without `shared` writes an instance file: its path must be a declared output file (a computed
  path needs a declared pattern such as `out/*.md`), and every literal output file must be
  written. With `"shared": true` it writes the run's shared data, where a child publishes its
  result for its parent (a child's end carries only its end event). Writes are skipped when the
  file already holds the content, so a resumed visit writes nothing twice. The writes are done
  before the spawns, and both before the table's rules are evaluated, so a rule can test
  `files["newsletter.md"] != ""`. A leaf with a handler and a `spawn` or `write` is refused (E1).
- **Shared data** is `shared["<path>"]`, read-only, in every expression: the text of that file of
  the run's shared data. It is read lazily (only the paths the expressions name); a missing path
  fails the expression, so test it with `"<path>" in shared` first. Listing it (`size(shared)`, a
  comprehension over it) is not supported. A rule reading `shared` watches the literal paths it
  names, or all of `shared:/*` when a path is computed.
- **Text functions:** `join(list, sep)` (items written as text: numbers and booleans written out,
  maps and lists as JSON), `slug(s)` (lower case, runs of other characters as `-`, for keys and
  paths), `list.sortBy("<field.path>")` (stable, numbers by value, absent fields last; `""` sorts
  the items themselves). CEL's own `split`, `map`, `filter` and `string()` help too.
- **Errors at entry.** An entry expression that fails (a missing key, a write outside the declared
  outputs) fails the visit, with check `error`.
- **Errors.** A run-time error (a missing output, a bad `parse`) counts as "does not hold", and
  its text joins the reason the agent is sent back with. `fsm-process validate` type-checks every
  expression against the state's declarations and reports it under the chart path (rule E1:
  `Draft/events[0].when: No such key: amout`). A rule (`when`, `set`, `reason`) reading `shared[...]`
  by a computed path (`shared["s/" + vars.id]`, `("s/" + vars.id) in shared`) is refused too
  (E1): the engine cannot watch it. Read it in a `write` or a `spawn` (on entry), or name a
  literal path.

## State hierarchies

A composite state is more than a group of transitions: its `description`, `outcome`, `inputs`
and `outputs` say what the states inside it do together, and the engine carries them both ways.

**Down, into every agent call.** An agent state's prompt opens with "Where this state sits":
the process (the root's description, else the manifest's, with the root's outcome), then each
composite above the state, outermost first, with its description and outcome. The inputs a
composite (or the root) declares are inherited: the prompt shows their values and whether their
files are there, under that composite's line, unless the state declares them itself (then they
are in its own Inputs). A spawned child's prompt starts with where it comes from: the parent's
process and the state that spawned it, each with its description and outcome. Under the "Started
by" line come the inputs the spawning state and its ancestors declare in the parent, the same set
the parent's own agent at that state sees, with their values as they were when the child was
spawned (kept with the child, so a restart shows the same values): `  - variable \`subject\` =
"tides" — What the report is about.`. A name the child receives as a parameter, or that its own
state or an ancestor there declares, is left out (its own value wins); a value whose JSON passes
2,000 characters is cut, with a note; the parent's declared files are named, marked as the
parent's, but not given (the child runs in its own data folder). This is read-only context, not
data: the child's triggers and tables still see only its parameters, so pass by parameter what
the child must act on. So a parent's data and purpose reach every agent call inside it, with no
`context` parameter passed by hand.
Ancestors that say nothing are left out; a call's `inputs` (what a scripted stand-in reads) stay
the state's own.

**Up, as a contract.** A composite's `outputs` are what its substates produce together:

- The build checks it (rule O1, an error): each output a composite (the root too) declares is
  declared as an output by a state inside it, `set` by a table rule there (or a `spawn`'s
  `into`), assigned by a trigger there, or written by a table `write` there (a `write` whose
  path is no string literal may write any file). A composite with a handler of its own is not
  checked: it may produce them itself.
- The run checks it: when a leaf's proposal leaves composite states (the root too, when the
  instance ends), each required output of each of them must be present, counting what the
  proposal assigns. If one is absent the proposal fails as a leaf's missing outputs do: the
  step is `failed` with check `outputs` and a message naming the composite and the outputs
  (`"done" leaves composite states without their declared outputs: Write (draft)`), and the
  chart routes `failed`. Only presence is checked, not change: a composite's outputs are often
  written by an earlier visit of one of its leaves. Exits that no leaf proposes (a timer, a
  failure, a cancel, a debugger's move) are not checked.

**Group by shared cells.** Group states in a composite when they share data: a variable or file
that two states use (a **cell**) is declared at their nearest common ancestor, in its `cells`
(or its `inputs`/`outputs`), and a cell one state uses stays local to it. Each state says what
it reads (`inputs`) and writes (`outputs`; `creates: true` for the one state that first produces
a cell); tables, triggers and handlers add what they read and write. A process declares what it
imports (parameters, `imports` in `process.json`) and exports (`exports`: the shared paths it
writes). The build checks the scopes (D1–D5) and the interfaces between processes (X1–X3), and
`fsm-process scopes` and `fsm-process sequence` print the cells and a sequence diagram:
[Data scopes](data-scopes.md). At run time variables are still instance-wide: a leaf can read
and write every variable of its instance; the declarations are what the prompts, the checks and
readers see.

**Example.** The Newsletter (`examples/processes/Newsletter`) spawns one NewsSection child per
section from its `Sections` state. Were `Write` of NewsSection an agent state, its prompt would
start:

```markdown
## Where this state sits

- Part of the process Newsletter — Write a newsletter from sections written in parallel, composed into one document and reviewed. Expected outcome: newsletter.md, published.
- Started by its state Newsletter › Sections — One NewsSection child per section still to write: on a later visit, only the sections sent back. Expected outcome: Every section is in the run's shared data, sections/<id>.md.
- Process NewsSection — One section of a newsletter, written by a person and published to the run's shared data. Expected outcome: sections/<id>.md in the run's shared data.
```

Within one process, grouping `Compose` and `Review` in a composite `Finish` with
`"inputs": { "variables": [{ "name": "sections" }] }` and
`"outputs": { "files": [{ "path": "newsletter.md" }] }` would show `sections` to every agent
call inside it, have O1 check that `Compose` declares (or writes) `newsletter.md`, and fail a
proposal that leaves `Finish` while `newsletter.md` is missing.

## Model tiers and effort

An agent state asks for a **kind of model** and an **effort**, not a vendor's model:

```json
{
  "key": "Proposal",
  "agent": { "tier": "small", "effort": "low" },
  "states": [
    { "key": "Extract", "agent": { "tools": ["Read"] } },
    { "key": "Design", "agent": { "tier": "big", "effort": "high" } },
    { "key": "Judge", "agent": { "tier": "normal", "effort": "medium" } },
    { "key": "Legal", "agent": { "model": "claude-opus-5-6" } }
  ]
}
```

- `agent.tier` is `edge`, `small`, `normal` or `big`; `agent.effort` is `low`, `medium` or
  `high`. The build refuses other values (A6).
- Like every agent option they apply along the state's path: the root (or a composite) sets the
  default for the states inside it, and a nearer state overrides it (`Extract` above runs small
  at low effort).
- `agent.model` pins a concrete model (or a host alias of one) and wins over a tier: the nearest
  block that sets either decides, so a leaf's `tier` overrides a model its process pins. A block
  setting both is a warning (A6): the model wins.
- A state that sets none of them runs on the host's default model and effort. That is not a
  warning.

**Which tier.**

| Tier | For |
| --- | --- |
| `edge`, `small` | extraction, classification, copying, formatting, checks with clear rules |
| `normal` | writing, and judging against rules |
| `big` | design, modelling, code across several files |

**Which effort.** `low` for mechanical work, `medium` by default for writing and judging, `high`
for design and hard judgement.

**How the host resolves them.** The host maps tiers to concrete models (`createAgents({ tiers })`,
over the adapter's own, then through the `models` aliases). The claude preset maps `small` to
claude-haiku-5-5, `normal` to claude-sonnet-5-6 and `big` to claude-opus-5-6. `edge` means a small
local or on-device model a host may provide; Claude has none, so without an `edge` model the
engine uses the small tier's and records a note. The CLI overrides the mapping with
`--tier <tier>=<model>` (repeatable). The effort reaches claude as `--effort` (codex as
`model_reasoning_effort`); an adapter without effort support ignores it, with a note. The agent
call's record keeps the tier and effort asked for, the model that ran and the notes, so usage
reports group by them.

## Jobs and children

`ctx.job(key, { kind, input, idempotent?, dedupe?, recovery? })` returns the job as recorded
(`pending`, then `done` with its `outcome`, or `failed`, `blocked`, `cancelled`); the trigger
observes `job:<key>`. Mark a job `idempotent` or `dedupe` when its effect may be repeated (its
recovery is then `retry`); otherwise a job interrupted by a crash `fail`s, or asks a person
(`recovery: "ask"`). `ctx.spawn(key, { process, parameters?, item? })` is a job of kind `spawn`:
the child is created once per key; observe it as `job:<key>` or `child:<instance>`.

Workflow code written for Cloudflare Workflows runs in a state with `ctx.step` (`do`, `sleep`,
`sleepUntil`, `waitForEvent`; the README's "Cloudflare Workflows' API"). Its rules are
Cloudflare's: name steps deterministically, build state only from step results, and put effects,
randomness and time inside `step.do`. A handler awaiting `ctx.step` replays its completed steps
when it runs again, so it stays idempotent. It runs again after a reload, and, in another isolate
(the isolated pool, a Worker Loader), after a step wait that outlasts the call's wall budget: the
call ends during the wait and runs again once the wait wakes (statewalker-fsm#482). Work started
beside a step wait the handler does not await (a timer, a fetch after
`step.sleep(…).catch(() => {})`) is dropped then. Await what the handler needs, and put effects
inside `step.do`.

Do not copy what `ctx.job`, `ctx.spawn`, `ctx.form` or `ctx.action` return into variables from
the handler (`ctx.variables.seen = ctx.job(…)`): the handler ran while the job was pending, and
runs again after a reload when it is done, so the variable depends on when the run was reloaded
(a form's envelope, too, may differ between its opening and later calls: on workerd its deadline
is the isolate's estimate at opening). Let the trigger read `job:<key>` or `form:<id>` and
`assign` what the step needs.

## Exits: `onExit`, `exits/` and `cleanups/`

- **Record a cleanup before you make what it removes**: `ctx.onExit("tmp", "removeFolder",
  { path: "tmp" })`, then create `tmp/`. The record is stored with the visit; it runs when the
  state exits, even after a reload, once (marked done), newest first. Built-in kinds:
  `removeFolder`, `removeFile`. A process adds kinds as exports of `cleanups/`, `(params, ctx) =>
  …`. The same key recorded again replaces the record, so a handler that runs again records it
  once.
- **An exit handler** (`exits/`, named after the state) runs first, over the exit context
  (`files`, `variables`, `shared`, `log`, `now`, …); use it to unwind variables and files.
- Both may run again after a reload during the exit: write them so a second run changes nothing
  (remove what exists; set, do not increment). Each call has a deadline (`exitTimeout`).

## What replaces the old constructs

| Before | Now |
|---|---|
| `const answer = await ctx.ask(id)` in a handler | `ctx.form(id)` in the handler; an `observe` trigger on `form:<id>` returns the event and `assign`s the answer |
| `await ctx.action(name)` | `ctx.action(name)` in the handler; the trigger observes `form:actions` (or `form:<view>`) for its `run` |
| Generator triggers (`async function* State(ctx) { yield "event" }`) | `observe` (the data is now so) or `subscribe` (a change happened; its cursor is stored); a function export is a build error (P8) |
| `ctx.propose(event)` from long-running code | the work is a recorded job (`ctx.job`); a trigger observes `job:<key>` and proposes |
| A handler returning an event | the handler returns nothing; the trigger proposes |
| Cleanup closures (a handler returning a function; now a failed visit) | `ctx.onExit(key, kind, params)` (a stored record) and the state's exit handler in `exits/` |
| `await child.finished` | `ctx.spawn(key, …)`; the trigger observes `job:<key>` or `child:<instance>` |
| `ctx.signal` | gone: the exit of the visit cancels its pending jobs (the executor's signal aborts) |

## Checking your process

Run your process's scenarios in the replay-everything mode (`replayEverything()` in the host
given to the conformance `setup`, then `replay.verify()`): after every checkpoint it reloads the
run twice on a copy of the store and compares what it rests in, and within each reload it
evaluates every trigger and runs every exit handler and cleanup twice in a row. It reports, with
the first difference: a counting handler, a handler appending to a file, a trigger with hidden
memory, a trigger that writes, a non-idempotent exit handler or cleanup.

## Step budgets

Every call of process code has a wall-time and a CPU budget, enforced by the host's isolating
loader (the package README, "Step budgets"; 30 s and 2 s by default). A handler or trigger that
exceeds it is stopped, and its state fails the `budget` check: the chart routes `failed` as for
any failed check. Keep handlers and triggers short. A long computation or a call to the world is a
recorded job (`ctx.job`), which runs outside the budget.

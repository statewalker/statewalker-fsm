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

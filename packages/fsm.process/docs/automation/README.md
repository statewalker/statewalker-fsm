# Automation: workflows where most steps are code

**Status: design note, before the prototype and the comparison.** The results will go on top of this text.

The question: can a state machine written by the Formalizer be the automation engine of the platform, as n8n or Zapier are for their users? Most steps should be code. An AI works only where something must be read or judged. A person decides only where the text says so.

## 1. What an automation engine needs, and what we have

"Have" means it is in the engine today, with the place. "Formalizer" says whether an AI writer can use it.

| need | n8n and similar tools | our engine | the Formalizer |
| --- | --- | --- | --- |
| **start on a web request, a schedule, an event** | trigger steps; a durable scheduler that catches up after downtime | **missing.** A run starts only by `engine.start` or the instance API (README, "The instance API"). Nothing listens and nothing repeats. | **missing**: a process has parameters, but does not say what starts it |
| **the same event delivered twice** | left to the author (a "remove duplicates" step) | **half**: a run id can be given, and a second start with it is refused (`core/engine.ts`, `RunIdError`). Nobody derives the id from the event. | missing |
| **code calls an outside system** | hundreds of ready steps, and a plain HTTP step | **have**: recorded jobs, `ctx.job` (`core/jobs.ts`), and steps with retries, `ctx.step` (`workflows/steps.ts`). The process's own code has no network on a Durable Object: the host makes the call. The Node host takes no job executors (`node/host.ts`); the run object does. | **missing**: "code cannot call an outside system: an agent does" (`writer/GUIDE.md`) |
| **credentials** | stored encrypted, chosen per step | **missing in the engine, decided for the platform**: a sealed vault ([sealed-fragment-secrets](https://github.com/statewalker/statewalker-root/blob/main/subjects/platform/research/sealed-fragment-secrets.md)). A process must never hold a secret, because every value of a run is written to its history. | nothing to do: it should name operations, never keys |
| **try again, with growing pauses** | a switch on each step: at most five tries, at most 5 s apart | **have** in `ctx.step.do` (`retries`), for handler code. Agent calls have none (README, "What is kept": "There are no retries"). Pauses of hours survive a restart (timers). | missing for calls |
| **the effect happens once, though a call is repeated** | left to the author | **have the parts**: a job is recorded before it starts, has a stable `dedupeKey`, and a rule for what to do after a crash: `retry`, `probe`, `fail`, `ask` (`core/job-records.ts`) | missing |
| **an error reaches somebody** | one error workflow for each workflow | **half**: `failed` is an event with a route, but an unrouted one only ends the run. The test with people found the same gap: the end `escalated` told nobody. | `stops` leads failures to an end; telling somebody is the host's work, and nothing says so |
| **lists of hundreds or thousands** | items flow through every step | **have**: child runs, 1,000 for a state, 10,000 for a run, 16 at a time (README, "Sub-processes"). Each child is a full record: heavy for one small call. | `spawn` |
| **rate limits** | batches and pauses drawn by hand | **missing**: only the number of children at once | missing |
| **a changed workflow while old runs wait** | we found no statement about it in the n8n docs | **have, and strong**: a run keeps the exact definition it started with; one run can be moved to a new version, with a dry run first (README, "Migrating runs") | not touched |
| **waiting for people, deadlines, reminders** | a wait step, a send-and-wait step | **have, and strong**: forms, roles, deadlines, `reask`; the test with people held 97 of 98 facts | **have** |
| **a log a person can read** | the picture of the workflow with each step's data | **have**: history, explorer, debugger, restart from any step | `MAPPING.md` |
| **cost of a run** | executions are counted | **have** for agents: usage and model with each call (`history/entries.ts`) | tiers |

Two things follow. First, the parts that are hard to add later (records, restart, waiting, versions) are there. Second, the parts that make a tool an *automation* tool (what starts a run, ready connections, keys, rate limits, "tell somebody") are not, and most of them belong to the host, not to the engine.

**What the platform decided already, and we keep:**
- *Repeating jobs are not in the design of jobs; each can come later as its own decision* (ADR 2026-12-18, point 7). A schedule needs that decision. The prototype only shows what the engine would need from it.
- *A plain job is a Cloudflare Workflow, not a run of our engine*, because "a run is heavier than a progress bar and a log" (same ADR). So a sync of many items with no person and no judgement belongs there by default. The comparison below tests this.
- *No outside engine* (same ADR): so we do not put n8n or Temporal under it.
- *A command of the platform declares its input, output and errors* (ADR 2026-12-20, fragment-declaration-api). An operation below has the same three parts, so a connector can later be a fragment whose commands are the operations. We do not propose a second kind of declaration for the platform.
- *Importing any OpenAPI document as it is loses information*; the research recommends a narrow profile: one object in, one object out ([openapi-mcp-tool-mapping](https://github.com/statewalker/statewalker-root/blob/main/subjects/platform/research/openapi-mcp-tool-mapping.md)). We follow it.

## 2. The smallest addition

### An operation

A connector file declares what code may call. It is data:

```json
{ "system": "payments", "operations": { "refund": {
  "description": "Pays money back to a customer.",
  "input": { "type": "object", "required": ["order", "amount"], "properties": { … } },
  "output": { "type": "object", … },
  "effect": "write",
  "repeat": "key",
  "errors": { "already_refunded": "The order was paid back before." }
} } }
```

`effect` is `read` or `write`. `repeat` says what may be done when nobody knows whether a call arrived:

| `repeat` | meaning | after a timeout or a crash |
| --- | --- | --- |
| `safe` | a second call changes nothing (every read; "set the status to paid") | call again |
| `key` | the system knows a key sent with the call | call again with the same key |
| `find` | another operation can tell whether it happened | ask first, then call |
| `never` | nobody can tell (an old mail server) | the step sends `unsure`, which the process must route |

An OpenAPI operation and an MCP tool can both be read into this form. `repeat` is then a guess from the method or the tool's hints, and a person confirms it for writes.

### Three designs for the step

| | A. generated handler with `ctx.job` | B. a call behind the agent port | C. a `call` block in the chart |
| --- | --- | --- | --- |
| how | the compiler writes a TypeScript handler for each call | the step is compiled as an agent state, and the host sends it to code instead of a model | the engine makes the job itself when it enters the state, as it does for `spawn` and `write` |
| change to the engine | the Node host must take job executors | **none** | chart format, validator, entry, history view: several hundred lines, and tests on all hosts |
| what the Formalizer's checks see | a new kind of code, with no stand-ins and no generated paths | **all of it works**: outcomes, checks, stand-ins, paths, `stops` | new stand-ins and new path rules |
| crash in the middle of a call | the four recovery rules | the visit fails; a log of calls kept by the adapter decides | the four recovery rules |
| the object can sleep during a long call | yes | no | yes |
| what a person sees in the history | a job | an "agent" that cost nothing: **misleading** | a call |

**Chosen for the prototype: B.** It changes nothing in the engine, and the Formalizer itself already runs its code states this way (`agent.adapter: "code"` in `processes/Formalize3`). Its two weak points, the name and the sleeping object, do not change what we want to learn. If the direction is good, **C is what to build**: same model, same operations, another target for the compiler.

### The new step kind, `call`

```json
{ "id": "PayBack", "kind": "call",
  "call": { "operation": "payments.refund",
            "input": { "order": "params.orderId", "amount": "vars.amount" },
            "save": { "refundId": "result.id" } },
  "outcomes": [
    { "event": "paidBack", "description": "The payment system made the refund." },
    { "event": "alreadyPaidBack", "on": "already_refunded", "description": "…" },
    { "event": "paymentsDown", "on": "unavailable", "tell": "problem", "description": "…" } ],
  "next": { … } }
```

- Inputs are expressions over the run's data, checked against the operation's schema when the model is compiled.
- `save` keeps parts of the result in cells. A result that does not fit the declared output is not kept: it counts as `unavailable`.
- Every way to fail is an event with a route: a declared error by its name, `refused` for any other refusal, `unavailable` once the tries are used up, `unsure` for a `repeat: "never"` operation. The compiler refuses a model that leaves one without a route.
- **Tries.** Short ones happen inside the step (seconds, honouring "retry after"). When they fail, the run waits in a state of its own (minutes) and comes back: this wait survives a restart. The compiler adds that state.
- **Once only.** The adapter writes each call to a log before it makes it, under a key made of run, state and round. After a crash it reads the log and follows `repeat`.
- `each` makes one step call an operation for every item of a list, at the pace the connector declares (`perSecond`, `atOnce`), each item with a key of its own. The step ends with the list of results and the list of failures. This is for hundreds of small calls where a child run for each would be a waste.

### What starts a run

The model's root gets `startsOn`: the kind (`event`, `schedule`), the event's name, how its fields fill the parameters, and `once`: the expression that names the event. The host makes the run id from `once`. A second delivery finds the run and starts nothing.

### What the host does

Three rules, the same for every workflow, so the Formalizer does not repeat them in each model: a form that opens is sent to its person; a run that ends badly is reported to its owner; no secret enters the run (the host adds keys as it calls).

## 3. What will be compared

Four workflows, each done three ways from the same description: the state machine, one AI agent with the same operations, and a script written by an AI on the Workflow API the platform chose. The cases, the expected results and the measures are written in `evals/` before the first scored run.

# Calls: code works with the outside systems

This process is an **automation**: code does most of its steps, and `kit/operations.json` lists what code can do in the outside systems. It is a list of connectors: `system`, and its `operations` by name (`input` and `output` as JSON schemas, `effect`, `repeat`, `errors`: the refusals it can give, by code). Read it before you write a step. `kit/loan/` is a worked example: a source, its operations and its model. An operation's full name is `<system>.<operation>`.

Whatever an operation does, a `call` step does: no agent, no `system` role, no fake and no command for it. An **agent** step is only for reading, sorting or writing text, where no rule on data decides: it gets its material in cells (`reads`), returns values, and has no tools (`"tools": []`). Every rule with a number, a date or a fixed list is a decision, never an agent. A person's step stays a form. Where the source needs something no operation does, say so in `departures`.

## A `call` step

```json
{
  "id": "ReserveItem",
  "kind": "call",
  "description": "Reserve the item for the borrower.",
  "outcome": "reservation holds the reservation's number.",
  "src": "we reserve it for them",
  "call": {
    "operation": "store.reserve",
    "input": { "item": "params.item", "person": "vars.borrower.id", "days": "vars.days" },
    "save": { "reservation": "result.number" }
  },
  "outcomes": [
    { "event": "reserved", "description": "The store reserved the item." },
    { "event": "alreadyLent", "on": "not_available", "description": "The store said that the item is lent.", "tell": "problem" },
    { "event": "storeRefused", "on": "refused", "description": "The store refused the reservation.", "tell": "problem" },
    { "event": "storeDown", "on": "unavailable", "description": "The store did not answer for an hour.", "tell": "problem" }
  ],
  "next": { "reserved": "SendNotice", "alreadyLent": "notLent", "storeRefused": "TellOwner", "storeDown": "TellOwner" }
}
```

- `input`: each field of the operation's input, as CEL over `vars` and `params`. Give every required field. A value a cell may not hold is `has(vars.x) ? vars.x : ""`.
- `save`: cell → CEL over `result`, the operation's output. Save only what a later step reads.
- `outcomes`: one for each way the call can end, by `on`:
  - `done` (the default): it worked;
  - one of the operation's `errors` codes: that refusal has a route of its own;
  - `refused`: every other refusal;
  - `unavailable`: the system did not answer, however often it was tried;
  - `unsure`: needed where the operation's `repeat` is `never`: the answer was lost, and nobody can tell whether it happened. A person must look: never go on as if it had, nor as if it had not.
- `tell`: a string cell that gets in words what went wrong. No outcome of a call has `requires` or `check`: put a decision after the call to tell what an answer means (found or not, paid or not).
- `retry`: `{ "every": "10m", "times": 5 }` (the default) says how long a system may be down before `unavailable`. **Trying again is done for you**: write no loop, wait or step for it, and no `failed` or `checkFailed` route. (The compiled step has a `failed` route to its own pause. It is taken only when the host stopped in the middle; a fault in an expression sends `unavailable`, so nothing goes round for ever.)
- Rules cannot add a list up, round, or know the time: the operations of `code` do (`code.sum`, `code.daysSince`, `code.now`), called as any other; they never go down, and `unavailable` still needs a route.
- No `role`, `goal` or `acceptance`. A criterion may name a call in `by`.

**For each item of a list**, one call each, where every item needs that one call only:

```json
"call": {
  "operation": "mail.send",
  "each": "vars.borrowers.filter(b, b.late)", "itemKey": "item.id",
  "input": { "to": "item.email", "text": "\"Please bring back \" + item.title" },
  "save": { "notSent": "failed.map(f, f.key + \": \" + f.error)" }
},
"outcomes": [
  { "event": "allSent", "description": "Every late borrower was sent a reminder." },
  { "event": "someNotSent", "on": "partly", "description": "Some reminders could not be sent." }
]
```

`input` may read `item` and `index`; `save` reads `results` (`[{key, item, result}]`) and `failed` (`[{key, item, code, error}]`). An item that fails does not stop the others. A spawn is only for items that need several steps, a person or an agent each.

## What starts it

`kit/event.json`, where it is there, is a sample of what starts a run: name its fields as they are. The first process has `startsOn`: `{ "kind": "event", "event": "loan.asked", "once": "event.id", "parameters": { "item": "event.item" } }`, or `{ "kind": "schedule", "every": "1d", "at": "06:00", "parameters": {} }`. `once` is what makes two deliveries of one event the same: the second starts nothing. Every parameter without a default is filled. A check that the source asks for on a repeated request ("only once per order") is a step of the process: `once` only stops the same event.

## What every automation owes

- Nothing that goes wrong is silent: each refusal, `unavailable` and `unsure` leads to a step that tells the person who must act, with the words from `tell`, or to a form of that person where they can put it right, and then to an end that says it (`success: false`). An end reached with nobody told is wrong.
- Telling somebody that something failed must not itself end the run badly for a second reason: its own `refused` and `unavailable` go to the same end as its `done`.
- Money, goods and messages: check with a decision before the call that it is allowed. After it, keep the number the system gave.
- Before an action that must happen once for each request (a payment, a booking), look for an earlier one where an operation can tell.

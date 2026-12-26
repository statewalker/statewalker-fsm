Read `model/model.json` (inventory, Cast in `cast.roles`, states, ends and loops in `states`, answers) and `source.md`. For each state of `states.states`, list its **events**: the facts ending a visit, each with its sender and where it leads.

`model/events.json` may already hold a `declined` row for each person's state (`"seeded": true`), written before you from the model: keep it, correcting its fact, its `to` or its `when` (the form's id) where the source says otherwise, or rename it to the end's own event; drop `seeded` once you checked it.

## An event is an observable fact of its own

An event is what triggers a change, not necessarily a fact of either state's `holds`; the new state's label or facts are what it leaves. It is checked where it is observed, never on how the work went. `observedOn` says where:

- `entity`: a fact checked on the thing itself ("The check found a signature on page one.");
- `clock`: a measured time. A document is `active`; "The clock passed thirty days since publication." makes it `outdated`. Give `measure: { "of": "time since publication", "threshold": "30 days" }`; the sender is `(clock)`;
- `measure`: a measure crossing a threshold. "The check found the age at 20 or more." makes a teenager an `adult`: `measure: { "of": "age", "threshold": "20 years" }`; the sender is `(check)`;
- `actor`: a person's answer or act; `system`: a reply from outside, or the engine's own failure.

## An event is one fact

- A fact names who or what made it true, in the past tense.
- **One fact per event.** Never join two facts with " or ", nor with " and " before a second verb. Two facts are two events, or one event worded as the fact they share: a reject and a decline become "The editor did not accept the draft."; a success needing several facts becomes "The check found the record complete."
- The event name is camelCase and states the result (`accepted`, `sendBack`, `expired`), never the route.

## Senders

- Each event has one sender: the Cast role who **initiates** it (in a review only the reviewer sends `accepted`), or `(check)` (a code check of an output), `(decision)` (a route on data), `(handler)` (code that did the work), `(join)` (children all done), `(clock)` (a timer).
- A fact sent by `(check)`, `(decision)`, `(handler)`, `(join)` or `(clock)` never starts with a role: "The check found …", "The decision read …", "The handler wrote …", never "The editor …". A role's agent output passing its check is "The <role>'s <output> passed the check.", sent by `(check)`.

## What each kind of state has

- A **person's** state: its answer (one event per choice), its decline (`declined`, or the end's own event, "The editor declined the form."), and any send-back ("The editor sent the draft back.", what to change carried as the reason). Every form can be declined: the decline goes to the source's end that fits, else its non-success end, else on without the answer when the work can do without it. An event ending the run on an end the source names carries that end's name: a cancel and a decline ending on the source's `abandoned` are both the event `abandoned`, so one source end stays one end. No event for an answer no rule takes (a blank field): the engine asks the form again; give the rule testing the field a `message` saying what a good answer is.
- An **agent's** state: its success ("The writer's draft passed the check."), `revise` ("The check found the draft failing its check.", what failed carried as the reason, back to the same state), and `failed` ("The work failed."). A checked loop with no person in it is bounded: on the third failed check it ends `checkFailed` ("The check found the draft failing a third time."), routed to the source's end for that failure, else out of the run.
- A **decision**: one event per branch, exhaustively ("The decision read the amount above the limit.").
- A **wait**: the answer, and the clock's event ("The clock passed the deadline.").
- The engine's own failures `failed`, `childFailed`, `timedOut` carry no domain wording: "The work failed.", "A child failed.", "The work ran out of time."; their `to` is the failure itself.

## Its rule, drafted for the chart

Chart writes each leaf's events as a table of rules in CEL. Draft each event's rule here, so Chart mostly assembles them:

- `when`: the condition that fires it, over what the state's work leaves: a form's answer (`forms.review.status == "answered" && forms.review.value.decision == "approve"`, a decline `forms.review.status == "declined"`), an agent's claimed event and its evidence (`outputs.event == "drafted" && size(outputs.risks) > 0`), a decision's value (`vars.amount > params.financeThreshold`, its last branch `"true"`), a join (`children.all(c, c.status == "done")`). Name a form by the state in lower camelCase (`review`) and its fields as the source does. No `when` for `revise`, `checkFailed`, `failed`, `childFailed`, `timedOut` and clock events: the engine sends them.
- A shared file a child publishes is read by a literal path in a `when` (`"sections/a.md" in shared`), never a computed one (`shared["sections/" + s.id + ".md"]`): the engine cannot watch it, so the join tests `children` and a later `write` composes the files.
- `answer` (optional): the id of the answer in `model/model.json`'s `answers` that decided the event (an expert said the reviewer may decline here, or which way a branch goes): `"answer": "states:decline-after:Order"`. A path must take every such event, so name it on each event an answer added or decided.
- `set` (optional): `{ "<variable>": "<CEL>" }`, only for a variable a later state, form text, write, spawn or outcome reads (`"set": { "request": "forms.fill.value" }`), never a verdict nobody reads.

## Style `code`

In style `code` (`style` among the process's inputs) a trigger decides each leaf's events. A person's form whose answer is tested (a field that must not be blank, a value in a range) gets its own event for the invalid answer, back to the same state (`"event": "invalid"`, "The check found the answer invalid.", sent by `(check)`, its `when` the failing test, what is wrong carried as the reason): the trigger then proposes that event, so the form is asked again with the reason, and never proposes nothing for an answered form.

## Where it leads

`to` is a state id, an end of `states.ends`, or an engine failure (`failed`, `childFailed`, `timedOut`, `checkFailed`). Follow each state's `next`.

## Write

`model/events.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "events": [
    { "state": "Draft", "event": "written", "fact": "The author's draft passed the check.", "observedOn": "entity", "sender": "(check)", "to": "Review", "when": "outputs.event == \"written\" && hasHeading(files[\"draft.md\"], \"Summary\")" },
    { "state": "Draft", "event": "revise", "fact": "The check found the draft failing its check.", "observedOn": "entity", "sender": "(check)", "to": "Draft" },
    { "state": "Draft", "event": "checkFailed", "fact": "The check found the draft failing a third time.", "observedOn": "entity", "sender": "(check)", "to": "checkFailed" },
    { "state": "Draft", "event": "failed", "fact": "The work failed.", "observedOn": "system", "sender": "(check)", "to": "failed" },
    { "state": "Review", "event": "accepted", "fact": "The editor accepted the draft.", "observedOn": "actor", "sender": "editor / deputy", "to": "published", "when": "forms.review.status == \"answered\" && forms.review.value.decision == \"accept\"" },
    { "state": "Review", "event": "sendBack", "fact": "The editor sent the draft back.", "observedOn": "actor", "sender": "editor / deputy", "to": "Draft", "when": "forms.review.status == \"answered\" && forms.review.value.decision == \"sendBack\" && trim(forms.review.value.comment) != \"\"", "set": { "comment": "forms.review.value.comment" } },
    { "state": "Review", "event": "declined", "fact": "The editor declined the form.", "observedOn": "actor", "sender": "editor / deputy", "to": "dropped", "when": "forms.review.status == \"declined\"" },
    { "state": "Review", "event": "expired", "fact": "The clock passed the review window.", "observedOn": "clock", "measure": { "of": "time since the draft was sent", "threshold": "reviewWindowMs (2 days)" }, "sender": "(clock)", "to": "dropped" }
  ]
}
```

Done when every event has a fact and an `observedOn`, every event but the engine's, the send-backs and the clock's a `when`, every `clock` and `measure` event names what it measures and its threshold and is sent by `(clock)` or `(check)`, no fact joins two facts, no fact sent by `(check)`, `(decision)`, `(handler)`, `(join)` or `(clock)` starts with a role, every sender is a Cast role or one of those, every person's state has a decline and every agent's state a `revise` and a `failed`, every state has a way out, and every end is reached by some event.

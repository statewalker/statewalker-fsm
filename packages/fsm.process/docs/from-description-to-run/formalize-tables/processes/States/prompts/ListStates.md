## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Read `source.md`, `model/inventory.json` (items with the source's quotes, processes) and `model/answers.json` (the owner's answers, `[]` before the first round: follow them).

Find the run's **states**, **ends** and **loops**, in the source's order.

## States are facts

A state is what is true of the entity the process is about while the process is in it. It is a **label** (the entity's stage in its lifecycle, set by the transition, observed by nothing else: `active`, `outdated`), **characteristics** an observer can check on the entity (a signature on page one), or both. Each state has:

- `holds`: `{ label, facts }`: the stage, and the facts observable on the entity while in it (`[]` for a pure label);
- `outcome`: what the state's work leaves true when it ends (empty for a `rest` state).

`model/inventory.json`'s processes are **lifecycles** (the states of one entity) or **workflows** (stages producing or changing entities):

- Lifecycle of a document: `Active` holds `{ "label": "active", "facts": [] }`; thirty days after publication it is `Outdated`, `{ "label": "outdated", "facts": [] }`: pure labels, changed by time alone.
- A person: `Teenager`, then `Adult` at an age of 20. A workflow: `Gather` (outcome "figures.json lists every figure"), then `Write`, holding `{ "label": "gathered", "facts": ["figures.json lists every figure"] }`.

A lifecycle is a process only when a state of the run drives it (moves the entity from label to label). A role's or an item's lifecycle the source's own run already moves, or one that only records how a later run resumes (`needs-info` back to `needs-triage` once the reporter replies), is no process of its own: note it in the states that set the labels.

A working step's `outcome` becomes the facts of the state it leads to. Two states in sequence never have the same `holds` (label and facts): if nothing changes, they are one state.

## States

- One state per stage; a stage's several demands are one state's checklist.
- `kind`: `person` (fills in, approves, chooses), `agent` (writes, analyses, reviews), `code` (computes), `decision` (routes on a value), `wait` (a time, a deadline, a reply from outside), `rest` (a lifecycle state the entity stays in until an event, with no work of its own), `perItem` (steps per item of a list), `parallel` (several at once).
- `process` names the process of the inventory the state belongs to.
- `id` is PascalCase; `description` is imperative ("Draft the reply."); `role` is the Cast role doing it, or for `rest` the role whose act moves it on (none for `code` and `decision`).
- `outcome` is a fact a trigger can check in a file or variable, true on every route in: each fact the source asks of what the state makes, never "X is known" or how the work went; a fact some routes skip says "when …". A decision's outcome names the value and the threshold it reads; give them in `reads` too.
- **No condition the source does not state.** An outcome, a `next` `when` and a fact say only what the source says. Never add a requirement of your own reading, such as "the edit must differ from what was sent back" or "the comment names the change": a person resubmitting what they were shown is a valid answer unless the source says otherwise. Where a stricter reading seems meant, keep the source's wording and ask it (`states:condition:<State>`, options: the source's reading, the stricter one).
- `next` lists the ways out: `{ when, to }`, `to` a state id or an end name. A person's state always has a way out `when: "declined"`: to the source's end that fits, else its non-success end. A checked agent state goes back to itself on a failed check.
- **A decline after the approvals.** When a decline's end contradicts the route so far (the order step declined after every approval would end `rejected`, the end of an earlier refusal), do not choose silently: unless an answer settles it, keep the source's nearest end in `next` and ask (`states:decline-after:<State>`, options: that end, or an end of its own such as `notOrdered`).
- Every `step`, `decision` and `wait` item is in some state's `from`.

## Ends

- `{ name, from, requires }`: named for its result (camelCase), `requires` true on every route in.
- Results the caller acts on differently are different ends; results differing only in wording or data share one.
- Engine failures (`failed`, `childFailed`, `timedOut`) are not yours; a failure in the story (a decline) is.
- Every `end` item is in some end's `from`.

## Loops

- `{ from, back, bound, item }`: the state sending work back, the state it returns to, the bound (whole rounds: "retry up to two times" is 3), the `loop` item.
- A loop **through a person** needs no bound: every round waits on a person's state (`from` or `back` is a `person` state), and that person can leave it (approve, decline). Where the source gives none, write `"bound": null` and ask nothing: the person ends it. So does a loop an answer in `model/answers.json` says has no limit (`"noLimit": "<answer id>"`).
- A loop **no person can leave** (an agent's revise, a retry, a poll) always has a whole-number bound: the source's, else your choice, and a question about it.

## For an agent skill as source

"Ask the user" is a person's state; "tell the user" an output; its one agent is one role; files it writes into the user's project are outputs at the same paths; a skill it calls is agent work.

## Conflicts and questions

- Two sentences deciding one case differently: `conflicts` gets `{ items: [ids], note }` (the more specific wins).
- What the source leaves open (a step with no way on, a decision with one branch, the bound of a loop no person can leave) is a question, unless an answer settles it. Never ask the limit of a loop through a person. A question states what is open, never a number you assumed ("5 rounds are assumed"): put your choice in `options`. Keep ids across rounds; never re-ask what `model/answers.json` answers.

## Write

`model/states.json` (read it first if it exists):

```json
{
  "states": [
    { "id": "Draft", "process": "editing", "from": ["I2"], "kind": "agent", "role": "author", "description": "Write the draft.", "holds": { "label": "requested", "facts": ["no draft.md exists"] }, "outcome": "draft.md holds a title and a summary.", "next": [{ "when": "the draft passed its check", "to": "Review" }] },
    { "id": "Review", "process": "editing", "from": ["I3", "I4"], "kind": "person", "role": "editor / deputy", "description": "Accept the draft or send it back.", "holds": { "label": "drafted", "facts": ["draft.md holds a title and a summary"] }, "outcome": "verdict is accept or sendBack.", "next": [{ "when": "accepted", "to": "published" }, { "when": "sent back", "to": "Draft" }, { "when": "declined", "to": "dropped" }] }
  ],
  "ends": [{ "name": "published", "from": ["I10"], "requires": "draft.md was accepted" }, { "name": "dropped", "from": ["I11"], "requires": "status names who declined" }],
  "loops": [{ "from": "Review", "back": "Draft", "bound": null, "item": "I5" }],
  "conflicts": [],
  "questions": [
    { "id": "states:bound:Draft", "about": "Draft", "source": "the author revises the draft", "question": "How many times may the draft's check send it back before the work ends?", "options": ["3", "5"], "default": "3" }
  ]
}
```

A question is exactly `{ "id", "about", "source", "question", "options", "default" }`: `about` is the id of the item, state, role or system it concerns (never `from` or `items`), `source` the source's words it is about, `options` the readings to choose from and `default` the one you recommend when nobody answers.

Done when every state has a `process` and `holds` with a label, no two states in sequence have the same `holds`, every `step`, `decision` and `wait` item has a state, every `end` item an end, every `loop` item a loop (with a whole-number bound unless a person can leave it or an answer says it has no limit), every non-code, non-decision state a role, and every `next.to` is a state or an end.

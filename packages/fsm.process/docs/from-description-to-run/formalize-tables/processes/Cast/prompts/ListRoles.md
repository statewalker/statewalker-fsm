## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Read `source.md`, `model/inventory.json` (its items, each with the source's quote) and `model/answers.json` (the owner's answers to earlier questions; `[]` before the first round). Answers settle what the source left open: follow them.

Find the **Cast**: every role that acts in the run, decides, receives, or starts it.

## Rules

- A role is one job, an agent or a service, never a person's name. The chart names roles, never people.
- Alternatives for one act share a role, named with a slash (`clerk / deputy`).
- Split a role only where the source names separate actors.
- Exactly one role `starts` the run: the one whose request or input begins it (its input becomes the start parameters).
- A role the run waits for from outside, or one an end hands the work to, is `outOfRun: true`.
- Each act's participant is the role the source gives the act, else one named by the act itself; such a role is `assumed: true`.
- `kind`: `person` (fills in, approves, chooses, is told something), `agent` (writes, analyses, classifies, reviews), `service` (a system acting on its own).
- For an agent skill as source, its one agent is one role and the user another.
- `from` lists the ids of the items (actors first, then the steps naming the role) the role comes from. Every `actor` item belongs to some role.
- What the source leaves open about who does what (no actor for a step, two readings of one actor) is a question, unless an answer settles it. Keep a question's id the same across rounds and never ask again one that `model/answers.json` answers.

## Write

`model/cast.json` (read it first if it exists):

```json
{
  "roles": [
    { "name": "author", "kind": "person", "from": ["I1", "I2"], "starts": true },
    { "name": "editor / deputy", "kind": "person", "from": ["I4"] },
    { "name": "proofreader", "kind": "agent", "from": ["I6"], "assumed": true },
    { "name": "printer", "kind": "service", "from": ["I9"], "outOfRun": true }
  ],
  "questions": [
    { "id": "cast:who-proofs", "about": "I6", "source": "the proofs are checked", "question": "Who checks the proofs: the editor or an agent?", "options": ["editor", "agent"], "default": "agent" }
  ]
}
```

A question is exactly `{ "id", "about", "source", "question", "options", "default" }`: `about` is the id of the item, state, role or system it concerns (never `from` or `items`), `source` the source's words it is about, `options` the readings to choose from and `default` the one you recommend when nobody answers.

Done when every `actor` item belongs to some role, exactly one role starts the run, and `questions` is present (`[]` when nothing is open).

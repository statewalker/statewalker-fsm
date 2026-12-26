## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Read `source.md`, `model/inventory.json` (its items, each with the source's quote) and `model/answers.json` (the owner's answers to earlier questions; `[]` before the first round). Answers settle what the source left open: follow them.

Find everything **outside the run** that it reads or changes: a repository, a tracker, email, a calendar, a URL, files the source refers to.

## Rules

- Code cannot call an outside system: an agent step does it with its command-line tools on a resource named by a parameter, or the run writes what would be sent as a file for a person or a later system. Say which in the action's `how`.
- Each system lists its `actions`: what the run does to it, `writes: true` for a change. A writing action names its `step` (the step item that takes it).
- Check before the effect: a draft is checked before a later step posts it, so a send-back never posts twice.
- `capabilities`: what the system can or cannot do that the source branches on ("its own field, otherwise a line in the text"). The run learns these before its first write.
- `fake`: how a test stands in for it: a folder of files, a plain git repository (only read), a bare repository as origin, a small script standing in for the system's command-line tool that logs each call. A fake shows what the real system shows, in its format.
- A system the source names without saying how to reach it, or an action it names with no step, is a question, unless an answer settles it. Keep a question's id the same across rounds and never ask again one that `model/answers.json` answers.
- No outside system: `systems` is `[]`.

## Write

`model/outside.json` (read it first if it exists):

```json
{
  "systems": [
    {
      "name": "tracker", "from": ["I7"],
      "actions": [
        { "name": "read open items", "writes": false, "how": "agent with the tracker's CLI" },
        { "name": "post a comment", "writes": true, "step": "I9", "how": "agent posts comment.md after the check" }
      ],
      "capabilities": ["labels", "no custom fields"],
      "fake": "a script standing in for the tracker's CLI, its state and log under a hidden folder"
    }
  ],
  "questions": [
    { "id": "outside:tracker-access", "about": "I7", "source": "the tracker", "question": "How does the run reach the tracker: its CLI or its web API?", "options": ["CLI", "web API"], "default": "CLI" }
  ]
}
```

A question is exactly `{ "id", "about", "source", "question", "options", "default" }`: `about` is the id of the item, state, role or system it concerns (never `from` or `items`), `source` the source's words it is about, `options` the readings to choose from and `default` the one you recommend when nobody answers.

Done when every `system` item of the inventory has an entry (by `from`), every writing action names its step item, and `questions` is present.

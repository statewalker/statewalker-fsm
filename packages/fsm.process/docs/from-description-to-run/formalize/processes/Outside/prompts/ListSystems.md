## Where you are

`context` (read it with `read_data`) places this work: `parent` is the state that spawned you, serving `goal`. Your work is one part of that state's outcome: `part` is what you own, `siblings` what the other children own. Ask questions and write files only for your own part; leave the siblings' parts, and what `part` leaves to another stage, to them. On a later round, read `previous` and change only what the answers or its `reason` require.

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
  "questions": []
}
```

Done when every `system` item of the inventory has an entry (by `from`), every writing action names its step item, and `questions` is present.

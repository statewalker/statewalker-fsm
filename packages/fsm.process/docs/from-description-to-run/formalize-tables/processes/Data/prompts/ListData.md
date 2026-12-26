## Where you are

"Where this state sits" above places this work: the state of Formalize that started you and what it must leave true, and this process, whose description says your part of that outcome. Ask questions and write files only for your part; leave the other children's parts, and what your part leaves to another stage, to them. On a later round, `previous` (shown above, also in `previous.json`) holds your last result and why you run again (`reason`): change only what the answers or that reason require.

Read `source.md`, `model/inventory.json` (its items, each with the source's quote) and `model/answers.json` (the owner's answers to earlier questions; `[]` before the first round). Answers settle what the source left open: follow them.

Find the run's **data**: what it is given at the start, and what each step produces and uses.

## Rules

- `parameters` are the input at start: what the starting role gives, an outside resource the run works on (a repository, a folder, a URL), a value the source fixes that a test must change (a time window, a threshold), each with a `type` (`string`, `integer`, `number`, `boolean`, `object`) and the item it comes from. A value the source gives is its default: say so in `default`.
- For an agent skill as source: its opening words ("what next?") are a parameter `request`; arguments it names (a commit, a spec path) are parameters of their own; a linked document a step works from is a parameter.
- `variables` are values a step decides and a later step reads (a choice, a list, a verdict); `files` are documents a step writes (a draft, a report, a comment to post), each by `path`.
- `producedBy` and `usedBy` list step item ids. Everything used is produced by a step or is a parameter; everything produced is used by a later step or is a result of the run (`result: true`: what the run hands back).
- A required-contents list ("the report holds X, Y and Z") belongs to the file that carries it: name each part in `parts`.
- A value a step needs that nothing in the source provides is a question, unless an answer settles it. Keep a question's id the same across rounds and never ask again one that `model/answers.json` answers.

## Write

`model/data.json` (read it first if it exists):

```json
{
  "parameters": [{ "name": "brief", "type": "string", "from": "I1" }, { "name": "replyWindowMs", "type": "integer", "from": "I8", "default": 172800000 }],
  "variables": [{ "name": "verdict", "producedBy": ["I4"], "usedBy": ["I5"] }],
  "files": [{ "path": "draft.md", "producedBy": ["I2"], "usedBy": ["I4"], "result": true, "parts": ["a title", "a summary"] }],
  "questions": [
    { "id": "data:draft-format", "about": "I2", "source": "the author writes a draft", "question": "Is the draft a file, or text in the form?", "options": ["a file", "text in the form"], "default": "a file" }
  ]
}
```

A question is exactly `{ "id", "about", "source", "question", "options", "default" }`: `about` is the id of the item, state, role or system it concerns (never `from` or `items`), `source` the source's words it is about, `options` the readings to choose from and `default` the one you recommend when nobody answers.

Done when every name or path used is produced or is a parameter, everything produced is used or a result, every `producedBy`/`usedBy` id is an item of the inventory, and `questions` is present (`[]` when nothing is open).

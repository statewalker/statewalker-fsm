Read `item.json` and the variable `priorNotes`. For every question under "What we still need from you", look in the comments that came after the notes for the reporter's answer.

Write `updated-picture.md` with these headings, `None.` under one with nothing to say:

```
## Established so far

- <every point the notes established>

## Answered by the reporter

- <the question, word for word> <the answer>

## Still open

- <every question not answered>
```

Then, only when `currentState` is `needs-info` and `reporterReplied` is `true`, return the item to `needs-triage` on the tracker: add its label from `labelMapping` and remove those of the other state roles. If a former visit did it already, leave it. In every other case change no label. Post no comment.

Act on the tracker with the tool `trackerConfig.tool` names, on the repository `trackerConfig.repo` names (when it names none, the `origin` of the folder `repository`), and name that repository in every command: `gh issue view 42 -R <owner>/<repo>`. If the item cannot be reached, write no file, return nothing and say so.

Return the variables:

- `resolvedQuestions`: the answered questions, a list of `{ "question": "…", "answer": "…" }` in the words of `updated-picture.md`; `[]` when none.
- `returnedToTriage`: `true` when the item was returned to `needs-triage`, in this visit or a former one, else `false`.

Read a file before you rewrite it: `Write` refuses to replace a file it has not read. When a check sent the work back (`How the previous visit ended`), correct only what it names.

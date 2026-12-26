Read `item.json`. Its comments with the heading "Triage Notes" are an earlier triage's notes; what comes after them may answer their questions.

Take every question the notes list under "What we still need from you", in all of them, and look for the reporter's answer in the comments and body.

Write `notes.json`:

```
{
  "established": ["<each point of "What we've established so far">"],
  "questions": [ { "question": "<copied word for word>", "status": "answered", "answer": "<the answer, in the reporter's words>" } ]
}
```

`status` is `answered` when the reporter answered it since, `resolved` when it was settled another way (a later note, the maintainer), `outstanding` when it is still open or the reply does not answer it. `answer` is null only for `outstanding`.

Then write `picture.md`, the updated picture for the maintainer, with every question word for word as in `notes.json`:

```
## Established so far
## Answered since
## Still outstanding
```

Write "None." under a heading with nothing to show.

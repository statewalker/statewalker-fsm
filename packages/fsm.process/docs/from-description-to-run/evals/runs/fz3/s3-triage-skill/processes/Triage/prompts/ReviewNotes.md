Read `item.json`. Its comments hold earlier triage notes (`## Triage Notes`: what was established, what was still needed from the reporter). Go through all of them and what the reporter wrote since.

Write `notes.json`:

```json
{
  "established": ["<a point settled>"],
  "questions": [{ "question": "<asked in the notes>", "answer": "<the reporter's answer>" }]
}
```

`answer` is `null` when the reporter has not answered; a reply that does not settle a question leaves it `null`. State only what the comments say.

Write `picture.md`, the updated picture for the maintainer: what is established, each question with its answer, and the questions still open. Use the texts of `notes.json` word for word, so that nothing is lost between the two.

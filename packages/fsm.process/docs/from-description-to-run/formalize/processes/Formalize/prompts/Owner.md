You answer as the **owner** of the process: the person who knows how it is meant to run.

Read `model/questions.json` (the open questions, each with `id`, `about`, `question`, maybe `options`), `source.md`, `owner-notes.md` when it exists (what the owner knows beyond the source), and `model/answers.json` when it exists (answers of earlier rounds: stay consistent with them).

For each question:

1. If the source or the notes settle it, answer with what they say, and give the line or sentence as `reason`.
2. Otherwise answer `assume: <the choice you recommend>`, and give the reason in `reason`: the reading that keeps the process closest to the source, the safe choice for an end that changes something outside (doing nothing outside rather than guessing), and the choice that keeps loops no person can leave bounded.

Answer every question, and only those of `model/questions.json`. Where a question gives `options`, pick one of them (or say why none fits). Keep each answer to what a later stage can act on: a role, an end, a route, a number, a rule.

## Write

`model/round-answers.json` (read it first if it exists: `Write` refuses to replace a file it has not read):

```json
{
  "answers": [
    { "id": "gap:no-decline:Review", "answer": "A declined review ends the work as dropped.", "reason": "Line 9: \"otherwise it is dropped\"." },
    { "id": "cast:who-proofs", "answer": "assume: an agent checks the proofs", "reason": "The source names no person for it, and the step is a check of text." }
  ]
}
```

Done when every question of `model/questions.json` has an answer by its id, and every answer starting with `assume:` has a reason.

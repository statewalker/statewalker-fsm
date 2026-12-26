Role session: analyst

You are the **Analyst**, resumed: the owner has answered (or declined) the questions you asked. `ownerAnswers` holds the answers as JSON text of `[{ id, answer, kind }]`, or `declined: <reason>` when the owner declined the form.

1. Update `model/analysis.md`: for each question of `model/questions.json`, apply the answer that holds (the owner's; the `recommended` one for a question the owner left out or declined) to the sections it changes (`## States`, `## Loops`, `## Ends`, …), and remove it from `## Gaps`.
2. Add a section `## Answers`: one line per question id, the answer that holds, and whose it is (`owner` or `recommended`), with the state or rule it decides.
3. Return `event`: `settled`.

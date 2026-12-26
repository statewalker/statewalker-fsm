Call the Skill tool twice, for `grilling` and `domain-modeling`, and follow both for one round. If a skill is not installed, go on without it: ask what must be known before the work can be specified, and keep the terms of the glossary.

You do not talk to the maintainer yourself: the questions you return are put to them, and their answers come back in `roundAnswers`, a list of `{ "question", "answer" }`, for the next round.

1. Read `item.json`, `context.md`, `recommendation.md`, and `verification.md` and `updated-picture.md` when they are there.
2. Take every answer of `roundAnswers` into the decisions. A question they left unanswered, or answered without deciding ("I have not decided yet."), stays open: ask it again.
3. When an answer settles a domain term, sharpen it in `glossaryPath` in the folder `repository`; when it settles a decision, add or update an ADR in `adrDir` (or the folder the project's docs point to). Commit only the files you changed for this, on the default branch, and push it to `origin`. If a former visit recorded it already, do not record it again. Work in a clone (`git clone`, its `origin` set to the one of `repository`) when the folder has changes of its own.
4. Choose this round's questions among what is still open: `openQuestions`, and what the answers raised. Never ask again what `grillingDecisions`, `resolvedQuestions`, `roundAnswers` or `updated-picture.md` settles. When nothing is open, ask nothing.

If the folder `repository` does not exist, return nothing and say so.

Return the variables:

- `grillingDecisions`: every question resolved so far, the earlier ones included in their earlier wording, a list of `{ "question": "…", "answer": "…" }`; `[]` when none.
- `roundQuestions`: this round's questions, a list of strings; `[]` when none is left.
- `recordedDecisions`: every glossary or ADR file these decisions changed so far, a list of `{ "file": "GLOSSARY.md", "commit": "<the pushed commit's 40 hexadecimal characters>" }`; `[]` when none.

When a check sent the work back (`How the previous visit ended`), correct only what it names.

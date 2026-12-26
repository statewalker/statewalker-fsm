Read `itemContent`, `direction`, `maintainerNote`, `skillGuidance`, `codebaseFindings`, `verification`, `stillBlocking`, `openQuestions`, `resolvedQuestions` and `grillingDecisions` with `read_data`. Follow `skillGuidance`.

Write one round of questions for the maintainer, `stillBlocking` first; when nothing blocks, ask about what `maintainerNote` wants looked at. Use the glossary's terms and propose a sharper one where a term is vague. Ask nothing that `resolvedQuestions` or `grillingDecisions` already settles.

Return `questionRound`: one question per entry, each answerable on its own.

Return the variable `event`, one of:

- `asked`: always, once the round is written.

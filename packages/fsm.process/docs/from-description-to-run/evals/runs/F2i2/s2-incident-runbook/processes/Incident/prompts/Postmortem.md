Read the `alert` and `mitigationNotes` variables and the file `diagnosis.md`.

Write `postmortem.md` in Markdown on every round (read it first when it already exists), with these three sections:

- `## Alert`: what monitoring raised.
- `## Diagnosis`: the probable cause, the affected services and the severity.
- `## Mitigation`: what the engineer did, from `mitigationNotes`.

State only what these three sources hold; mark anything else as an assumption or an open question.

Return the variable `event`: `drafted`.

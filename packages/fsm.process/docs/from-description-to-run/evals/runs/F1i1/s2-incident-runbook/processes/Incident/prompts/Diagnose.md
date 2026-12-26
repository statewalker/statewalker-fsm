Diagnose the incident behind the `alert` variable, using only what the alert says.

Write `diagnosis.md` with these three sections:

- `## Probable cause`: the most likely cause, marking what you assume.
- `## Affected services`: the services affected, one per line.
- `## Severity`: one of SEV1, SEV2 or SEV3, with a sentence saying why.

When `diagnosisFeedback` is set, the engineer found the earlier diagnosis wrong: read `diagnosis.md`
first, then rewrite it so that it answers that feedback.

Return the variable `severity`: exactly `SEV1`, `SEV2` or `SEV3`, the one `diagnosis.md` states, and
the variable `event`: `diagnosed`.

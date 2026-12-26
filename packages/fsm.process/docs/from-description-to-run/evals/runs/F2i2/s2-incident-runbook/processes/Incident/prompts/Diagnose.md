Read the `alert` variable. When `feedback` is given, the engineer found the last diagnosis wrong: read the current `diagnosis.md` first and answer the feedback in the new one.

Write `diagnosis.md` in Markdown on every round, with these three sections:

- `## Probable cause`: the most probable cause, from what the alert says; mark what you assume as an assumption.
- `## Affected services`: the services the alert shows affected, one per line.
- `## Severity`: one of `SEV1`, `SEV2`, `SEV3` (SEV1 the gravest), with a sentence saying why.

You have only the alert, no access to the systems: say so where the evidence stops.

Return the variables `severity`, the bare word written in the file (`SEV1`, `SEV2` or `SEV3`), and `event`: `diagnosed`.

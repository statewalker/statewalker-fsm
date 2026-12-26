Read the variable `alert` with `read_data`, and `rediagnoseReason` when it is set.

Write `diagnosis.md` in Markdown with these three sections:

- `## Probable cause`: what most likely causes the alert, and what in the alert points to it;
- `## Affected services`: each service affected;
- `## Severity`: one of `SEV1`, `SEV2` or `SEV3`, SEV1 the most severe, with why.

State only what the alert supports; mark a guess as a guess.

When `rediagnoseReason` is set, the engineer found the last diagnosis wrong: `Read` `diagnosis.md`,
then rewrite it so that it answers that reason.

Return `severity`, the same value the `## Severity` section names, and `event`: `diagnosed`. When sent
back (`## How the previous visit ended`), change only what the reason names.

Done when `diagnosis.md` holds the probable cause, the affected services and a severity from SEV1 to
SEV3.

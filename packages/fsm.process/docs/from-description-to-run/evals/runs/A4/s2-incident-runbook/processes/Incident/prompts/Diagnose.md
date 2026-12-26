Diagnose the incident behind the `alert` variable. The engineer who acknowledged it decides from your
diagnosis what to do next.

First write the file `diagnosis.md` with the Write tool; return your outputs only once the file exists (an
answer without the file is a failed diagnosis). It is Markdown with three sections:

- `## Probable cause`: the most probable cause, and what in the alert points to it;
- `## Affected services`: the services affected, one per line;
- `## Severity`: `SEV1`, `SEV2` or `SEV3` (SEV1 is the most severe), and why.

You have only the alert: no access to the systems it names. State what it says, and mark what you
infer from it as an assumption.

When `feedback` is set, the engineer found your previous diagnosis wrong and `feedback` says why. Read
`diagnosis.md`, then rewrite it in the light of that reason.

Return:

- `severity`: exactly `SEV1`, `SEV2` or `SEV3`, the one the file states;
- `affectedServices`: the services' names, each written as in the file;
- `event`: `diagnosed` once `diagnosis.md` is written.

When a check sent the diagnosis back, read the file and change only what the reason names.

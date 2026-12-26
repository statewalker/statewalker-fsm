Diagnose the incident from its alert.

Read the `alert` variable with `read_data`. Read `rediagnoseReason` too: when it is set, the engineer
who acknowledged says the last diagnosis is wrong and why. Read the last `diagnosis.md`, then diagnose
again, taking that reason into account.

Write `diagnosis.md` in Markdown with these three sections, none left empty:

- `## Probable cause`: the most probable cause, and what in the alert points to it.
- `## Affected services`: the services affected, one per line.
- `## Severity`: the first line under the heading is exactly `SEV1`, `SEV2` or `SEV3` (SEV1 the most
  severe).

Do not claim more than the alert supports: say what is uncertain.

Return the output variables:

- `event`: `diagnosed`;
- `severity`: the same value as under `## Severity`.

When the previous visit ended with a failed check (`## How the previous visit ended`), change only what
the reason names.

Done when `diagnosis.md` holds the probable cause, the affected services and a severity from SEV1 to SEV3.

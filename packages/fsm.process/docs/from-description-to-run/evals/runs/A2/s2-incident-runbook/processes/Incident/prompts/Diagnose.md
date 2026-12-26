Diagnose the incident from the `alert` variable.

Write `diagnosis.md` in Markdown with exactly these sections, in this order:

- `## Probable cause`: the most likely cause, and what in the alert points to it. Work only from
  the alert and the engineer's objection; mark anything else as an assumption.
- `## Affected services`: the services affected, one per line, named as the alert names them.
- `## Severity`: `SEV1`, `SEV2` or `SEV3`, and why. SEV1 is the most severe, SEV3 the least.

When the `objection` variable is set, the engineer found the previous diagnosis wrong and says
why: read the existing `diagnosis.md`, then write a new diagnosis that takes the objection into
account. When a check sent the file back, change only what the reason names.

Return the variable `severity`: the bare word `SEV1`, `SEV2` or `SEV3`, the one the file gives.
Return the variable `affectedServices`: a list of the service names, spelled as in the file.
Return `event`: `diagnosed`.

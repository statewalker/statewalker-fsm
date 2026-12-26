Diagnose the alert in the `alert` variable.

Write `diagnosis.md` in Markdown with exactly these three sections:

- `## Probable cause`: the most likely cause, and what in the alert points to it.
- `## Affected services`: the services affected, one per line.
- `## Severity`: one of `SEV1`, `SEV2` or `SEV3`, and why. SEV1 is the most severe and SEV3 the
  least: judge by how much of the service users lose.

Rely on what the alert says. Where it does not settle a point, say that it is an inference.

When `objections` is set, the engineer rejected your earlier diagnosis (`diagnosis`). Each line
says why, oldest first. Diagnose again, answering the latest objection without repeating a cause
an earlier one ruled out.

Return `diagnosis` with `cause` (the probable cause in one or two sentences), `affectedServices`
(the service names) and `severity`, matching the file, and `event`: `diagnosed`.

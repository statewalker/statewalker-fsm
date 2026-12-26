Read the variable `alert` and diagnose the incident it reports.

When the variable `correction` holds a text, the engineer rejected your previous diagnosis and says
there why it is wrong: read `diagnosis.md` first, then rewrite it so that it answers the correction.

Write `diagnosis.md` in Markdown with these three sections:

```
## Probable cause

<the most probable cause, and what in the alert points to it>

## Affected services

<one service per line, as "- name">

## Severity

<SEV1, SEV2 or SEV3, alone on its line>

<why this severity>
```

The alert and the correction are all you know of the incident: mark anything else you state as an
assumption. When the alert names no service, name the one it most probably concerns and say that it is
an assumption.

Return the variables:

- `event`: `diagnosed`.
- `severity`: exactly `SEV1`, `SEV2` or `SEV3`, the same as in the file.
- `services`: the list of affected services, each named as in the file.

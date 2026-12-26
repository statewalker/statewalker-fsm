Diagnose the incident from the `alert` variable.

When `why` has a value, an engineer judged the last `diagnosis.md` wrong for that reason: read the file, then write a new diagnosis that follows the reason.

Write `diagnosis.md` in Markdown with these three sections:

```markdown
## Probable cause

## Affected services

## Severity
```

- Probable cause: what most likely went wrong. State only what the alert (and `why`) support, and mark everything else as an assumption.
- Affected services: one per line.
- Severity: one of `SEV1` (the most severe), `SEV2` or `SEV3` (the least severe), with the reason for it. Name no other severity in the file.

You have nothing but the alert to work from: do not claim to have looked at a system.

Return the variable `severity`: the severity the file gives, exactly `SEV1`, `SEV2` or `SEV3`. Return the variable `event`: `diagnosed`, once `diagnosis.md` is written.

Read the variable `alert` with `read_data`, and `feedback` when it is set: the engineer's reason why your last diagnosis was wrong. Base the diagnosis only on what the alert says; mark anything else as an assumption.

Write `diagnosis.md` (read it first if it exists: `Write` refuses to replace a file it has not read):

```
## Probable cause

<the probable cause, one short paragraph>

## Affected services

- <service>
- <service>

Severity: <SEV1, SEV2 or SEV3>
```

Severity: SEV1 for a user-facing outage or data loss, SEV2 for a degraded user-facing service, SEV3 for an internal or minor problem.

Return the variable `severity`: the bare value `SEV1`, `SEV2` or `SEV3`, the same as in `diagnosis.md`.

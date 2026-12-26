Read the variable `alert` with `read_data`; if `rediagnoseReason` is set, the engineer rejected your previous diagnosis for that reason: read `diagnosis.md` first and write a different diagnosis that answers it. State only what the alert holds; mark anything else as an assumption ("assumed: …").

Write `diagnosis.md` (read it first if it exists: `Write` refuses to replace a file it has not read) in this shape:

```
# Diagnosis

## Probable cause

<one or two sentences>

## Affected services

- <service>
- <service>

Severity: <SEV1, SEV2 or SEV3>
```

SEV1: a customer-facing service is down or failing for many users; SEV2: degraded or at risk soon; SEV3: minor or no user impact. If the alert cannot be read, still write the file with your best reading and say so under the cause.

Return the variable `severity`: the bare value `SEV1`, `SEV2` or `SEV3`, the same as the Severity line.

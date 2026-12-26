Read the variables `alert` and `corrections` with `read_data`. The alert is all you have on the incident: state what it says as fact, and mark everything you infer as an assumption.

When `corrections` holds entries, the engineer sent earlier diagnoses back. Read `diagnosis.md`, take every entry as true, the last one as the newest, and write a new diagnosis that answers them.

Write `diagnosis.md` (read it first if it exists: `Write` refuses to replace a file it has not read), in this shape:

```
# Diagnosis

## Probable cause

<the most probable cause, and what in the alert points to it>

## Affected services

- <one service per line, by name>

## Severity

<SEV1, SEV2 or SEV3>: <why>
```

SEV1 is the worst, SEV3 the least. When the alert names no service, list the component it is about.

Return:

- `severity`: the bare word `SEV1`, `SEV2` or `SEV3`, the one that opens the section Severity;
- `services`: a list of the services' names, each written as in the file;
- `event`: `diagnosed`.

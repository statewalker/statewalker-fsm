Read the alert in the variable `alert` and write `diagnosis.md`, for the engineer who will decide from it what happens to the incident.

When `corrections` is given, the engineer sent your diagnosis back: it lists why each one was wrong, oldest first. Read the present `diagnosis.md`, then write a new one that takes every correction into account.

`diagnosis.md` has exactly these three sections, each heading on a line of its own as written here:

```markdown
## Probable cause

<what most probably went wrong, and what in the alert says so>

## Affected services

<the services affected, one per line as "- <service>">

## Severity

<SEV1, SEV2 or SEV3>: <why>
```

You have only the alert and the engineer's corrections to go by: mark anything they do not state as an assumption. SEV1 is the gravest severity and SEV3 the lightest; when the alert gives a severity or its own scale, say how you read it.

Return the variable `severity`: exactly `SEV1`, `SEV2` or `SEV3`, the same one the section Severity states.

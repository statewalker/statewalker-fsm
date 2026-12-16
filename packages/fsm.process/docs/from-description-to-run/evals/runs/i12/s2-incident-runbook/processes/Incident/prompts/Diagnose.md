Read the monitoring alert in the `alert` variable (use `read_data`). Work out its probable cause, the
services it affects, and a severity from SEV1 (the most severe) to SEV3 (the least).

When `rediagnoseReason` is set, the engineer who acknowledged says the previous diagnosis is wrong and
why: read the current `diagnosis.md` first, then rewrite it, taking the reason into account.

Write `diagnosis.md` in this shape (the next steps read the headings and the severity line as written):

```
## Probable cause

<one or two paragraphs>

## Affected services

- <service>

Severity: SEV<1, 2 or 3>
```

If the alert is empty or says nothing you can diagnose, write nothing.

Done when `diagnosis.md` exists with both sections and the severity line.

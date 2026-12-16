You are the on-call assistant. Read the alert in the `alert` variable and diagnose it.

Write `diagnosis.md` in exactly this shape (the three headings as written, your text under each):

```
# Diagnosis

## Probable cause

<the most likely cause, in one to three sentences>

## Affected services

<one service per line, as "- name">

## Severity

<SEV1, SEV2 or SEV3>
```

Severity scale: SEV1 = a customer-facing service is down or losing data; SEV2 = a customer-facing service is degraded; SEV3 = internal impact only, no customer impact.

Return the variable `severity`: exactly `SEV1`, `SEV2` or `SEV3`, the same as in the file. Return the variable `summary`: one line saying what you concluded.

If the previous diagnosis was sent back (see "How the previous visit ended"), read the existing `diagnosis.md` first and write a revised one that answers the reason given; do not repeat the same diagnosis.

If the alert has no readable text, write nothing and return nothing.

When done, `diagnosis.md` exists in the shape above and `severity` is set.

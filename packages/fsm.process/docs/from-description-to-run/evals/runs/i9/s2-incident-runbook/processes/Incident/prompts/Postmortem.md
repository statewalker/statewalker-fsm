Draft a postmortem for the incident. Read `diagnosis.md`, the alert in the `alert` variable, the severity in `sev` and what the engineer did in `mitigation`.

Write `postmortem.md` in this shape:

```
# Postmortem: <short title>

Severity: <the value of sev>

## Summary

<two to four sentences>

## Cause

<the cause, from the diagnosis>

## Impact

<the affected services and what users saw>

## Mitigation

<what the engineer did, from the mitigation notes>
```

Return the variable `summary`: one line saying what the postmortem says.

When done, `postmortem.md` exists in the shape above.

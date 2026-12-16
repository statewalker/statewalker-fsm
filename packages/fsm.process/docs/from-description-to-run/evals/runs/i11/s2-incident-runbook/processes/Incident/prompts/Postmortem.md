Draft a postmortem from three sources: the alert (variable `alert`, through `read_data`), the diagnosis (`diagnosis.md`) and the engineer's mitigation notes (variable `mitigation`: `actions` is what they did, `restored` that the service is back).

Write `postmortem.md` in this shape:

```
# Postmortem

Severity: <the severity line of diagnosis.md, unchanged>

## Alert

<what monitoring raised, when known>

## Cause

<the probable cause from the diagnosis, and the affected services>

## Mitigation

<what the engineer did, from the mitigation notes>
```

You may add further sections (impact, follow-ups) after these. Use only what the three sources say; do not invent times or people.

When done, `postmortem.md` holds the severity line and the Alert, Cause and Mitigation sections, none of them empty.

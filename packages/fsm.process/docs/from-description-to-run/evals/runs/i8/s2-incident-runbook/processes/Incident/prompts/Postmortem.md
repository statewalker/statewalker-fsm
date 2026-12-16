Draft a postmortem of the incident from three sources: the alert (the `alert` variable), the
diagnosis (`diagnosis.md`) and the engineer's mitigation notes (`mitigation.notes`). Do not invent
facts that are not in them; write "unknown" where a fact is missing.

Write `postmortem.md` with at least these sections, in this order:

```
# Postmortem

## Alert
## Diagnosis
## Mitigation
## Follow-up
```

`## Alert` states what monitoring raised; `## Diagnosis` the probable cause, affected services and
severity from `diagnosis.md`; `## Mitigation` what the engineer did and who confirmed the service is
back; `## Follow-up` the actions that would prevent a repeat.

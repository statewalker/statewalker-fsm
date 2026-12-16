Draft a blameless postmortem of the incident from the alert (`alert`), the diagnosis (`diagnosis.md`) and the
engineer's mitigation notes (`mitigation.actions`). Use only what these say; do not invent times or people.

Write `postmortem.md` in this shape:

```
# Postmortem: <one-line title>

Severity: <the severity from diagnosis.md>

## Summary

<what happened and its impact, two or three sentences>

## Root cause

<the probable cause from the diagnosis>

## Mitigation

<what the engineer did, from the mitigation notes>

## Follow-up actions

- <an action that keeps this from happening again>
```

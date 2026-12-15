Draft the postmortem from the alert (`alert`), the diagnosis (`diagnosis.md`, read it) and the
engineer's mitigation notes (`mitigation.notes`). Use only what these say; mark anything you would
need to know but do not as "TBD".

Write `postmortem.md` with exactly these sections:

```
# Postmortem: <one-line title>

Severity: <severity>

## Summary
## Timeline
## Root cause
## Impact
## Mitigation
## Follow-ups
```

When the mitigation notes do not say what was done (empty, "n/a", "-", "nothing"), write nothing:
a postmortem cannot be drafted, and the incident closes without it.

When done: `postmortem.md` exists with the sections above.

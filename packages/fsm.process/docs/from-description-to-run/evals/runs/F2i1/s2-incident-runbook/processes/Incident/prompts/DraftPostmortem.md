Draft the postmortem of an incident whose service is confirmed back.

Read `diagnosis.md`, the `alert` variable and the `mitigation` variable (the engineer's notes of what they did), then write `postmortem.md` in Markdown with these three sections:

```markdown
## Alert

## Diagnosis

## Mitigation
```

- Alert: what monitoring raised.
- Diagnosis: the probable cause, the affected services and the severity, from `diagnosis.md`.
- Mitigation: what the engineer did, from their notes.

State only what these three sources hold: mark anything else as an assumption, and say where they leave something open.

Return the variable `event`: `drafted`, once `postmortem.md` is written.

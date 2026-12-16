Draft the incident's postmortem from three inputs only: the alert (input variable `alert`), the diagnosis
(`diagnosis.md`) and the engineer's mitigation notes (input variable `mitigation`). Read them with
`read_data` and `Read`. State only what they hold; mark anything else as an assumption.

When the previous visit ended with a reason starting with `Check:`, read your previous `postmortem.md`
first and fix exactly what the reason names.

Write `postmortem.md` (read it first if it exists: `Write` refuses to replace a file you have not read)
with these sections, each non-empty:

```
# Postmortem

## Alert

## Diagnosis

## Mitigation
```

You may add further sections (timeline, follow-ups) after these.

When done, `postmortem.md` exists with the three sections.

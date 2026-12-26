Read the variables `alert` and `mitigationNotes`, and the file `diagnosis.md`.

Draft the postmortem in `postmortem.md`, with at least these sections, each filled:

```
# Postmortem

## Alert

<what the alert reported>

## Diagnosis

<the probable cause, the affected services and the severity, from diagnosis.md>

## Mitigation

<what the engineer did, every round of the notes in order>
```

Use only these three sources: mark anything you conclude beyond them as an assumption. When the
notes show that the diagnosis was wrong, say so. If `postmortem.md` is already there, read it
before rewriting it.

Return `event`: `drafted`.

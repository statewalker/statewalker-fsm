Read the variables `alert` and `mitigationNotes` with `read_data`, and the file `diagnosis.md`. State only what they hold; mark anything you infer as an assumption, and leave out what nobody recorded (times, impact figures).

Write `postmortem.md` (read it first if it exists: `Write` refuses to replace a file it has not read), a draft for the team, in this shape:

```
# Postmortem

## Alert

<what monitoring raised>

## Diagnosis

<the probable cause, the affected services and the severity>

## Mitigation

<what the engineer did>
```

Return `event`: `drafted`.

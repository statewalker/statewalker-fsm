Read the `alert` variable, `diagnosis.md` and the `mitigationNotes` variable, and draft
`postmortem.md` from the three, in this shape:

```markdown
# Postmortem

## Alert

What monitoring raised.

## Diagnosis

The severity, the probable cause and the affected services.

## Mitigation

### Round 1

What the engineer did in that round.
```

`mitigationNotes` holds one `### Round <n>` heading per mitigation round. Keep every one of those
headings, in order, under `## Mitigation`, each with what its notes say was done: a round that did
not bring the service back belongs in the postmortem too.

State only what the three inputs hold, and mark anything else as an assumption.

Return the variable `event`: `resolved`, once `postmortem.md` is written.

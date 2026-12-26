Read the `alert` variable and write `diagnosis.md`, in this shape:

```markdown
# Diagnosis

Severity: SEV2

## Probable cause

What most probably causes the alert, and what in the alert points to it.

## Affected services

- One service per line.
```

The `Severity:` line holds exactly one of `SEV1`, `SEV2` or `SEV3`, SEV1 being the most severe, and
nothing else. State only what your inputs hold: mark anything else as an assumption, and when the
alert does not settle something, say so in its section.

When `rediagnosisReason` is given, the engineer judged the last diagnosis wrong for that reason. Read
the present `diagnosis.md`, then rewrite the whole file with a new diagnosis that takes the reason
into account.

Return the variable `severity`: the same `SEV1`, `SEV2` or `SEV3` as in the file. Return the variable
`event`: `diagnosed`.

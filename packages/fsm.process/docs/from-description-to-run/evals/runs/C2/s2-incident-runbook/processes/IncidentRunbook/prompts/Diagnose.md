Read the variable `alert`. When `diagnosis.md` is already there, read it too: it is the diagnosis
that was sent back. `rediagnoseReason`, when given, is what the engineer who acknowledged the alert
finds wrong with it: answer that reason, and do not repeat the rejected cause unless the alert
leaves no other, saying so.

Write `diagnosis.md` in this shape:

```
# Diagnosis

## Probable cause

<what most probably caused the alert, and what in the alert points to it>

## Affected services

- <one service per line>

## Severity

<SEV1, SEV2 or SEV3, alone on its line>
```

State only what the alert and the engineer's reason hold; mark everything else as an assumption.
SEV1 is the most serious and SEV3 the least. Explain the severity, if needed, under Probable cause,
so that the Severity section holds only the value.

Return the variable `severity`: the same bare value as in the file (`SEV1`, `SEV2` or `SEV3`), and
`event`: `diagnosed`.

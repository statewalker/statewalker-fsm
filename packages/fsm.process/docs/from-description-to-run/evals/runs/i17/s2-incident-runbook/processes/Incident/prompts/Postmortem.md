Read the variables `alert`, `mitigation` (what the engineer did) and `sev` with `read_data`, and the file `diagnosis.md`. State only what they hold; mark anything else as an assumption.

Write `postmortem.md` (read it first if it exists) with a title naming the severity (`sev`) and exactly these sections:

```
# Postmortem (<sev>)

## Alert

<what monitoring reported>

## Diagnosis

<the probable cause and affected services from diagnosis.md>

## Mitigation

<what the engineer did, from mitigation>
```

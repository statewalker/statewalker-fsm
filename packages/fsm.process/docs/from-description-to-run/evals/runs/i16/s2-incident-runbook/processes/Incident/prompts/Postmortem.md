Read the variables `alert`, `severity` and `mitigation` (`actions`: what the engineer did) with `read_data`, and the file `diagnosis.md`. State only what they hold; mark anything else as an assumption.

Write `postmortem.md` (read it first if it exists), with exactly these sections, none empty:

```
# Postmortem: <short title> (<severity>)

## Alert

<what monitoring raised>

## Diagnosis

<the probable cause and the affected services, from diagnosis.md>

## Mitigation

<what the engineer did, and that the service is back>
```

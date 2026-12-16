Read the monitoring alert in the `alert` variable and work out what is wrong.

Write `diagnosis.md` in exactly this shape (one severity line, then the two sections):

```
# Diagnosis

Severity: SEV2

## Probable cause

<what most probably caused the alert, in a few sentences>

## Affected services

- <service name>
- <service name>
```

The severity is one of `SEV1`, `SEV2`, `SEV3`: SEV1 the most severe (a service down for its users), SEV3 the least.

Return the variable `severity` with the same value as the Severity line, and the variable `diagnosedAttempt`
holding the number given in the `attempt` input.

When a previous diagnosis was rejected, the reason is below: diagnose again with it in mind.

If the alert has no readable text, write nothing and return no variables.

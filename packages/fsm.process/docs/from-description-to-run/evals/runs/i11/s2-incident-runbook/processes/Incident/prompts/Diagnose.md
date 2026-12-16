Read the alert with `read_data` (the variable `alert`): it is the text monitoring raised. From it, work out the probable cause, the services affected and a severity:

- SEV1: a critical service is down or data is at risk for many users;
- SEV2: a service is degraded or partly unavailable for some users;
- SEV3: a minor or contained issue with little user impact.

Write `diagnosis.md` in exactly this shape (the severity line is read by the next steps):

```
# Diagnosis

Severity: SEV2

## Probable cause

<one to five sentences>

## Affected services

- <service name>
```

When the variable `rediagnoseReason` is set, the engineer said the previous diagnosis is wrong and why: read the existing `diagnosis.md` first, take the engineer's reason into account and write a different diagnosis in its place.

When the alert has no readable content (no service, no symptom), write nothing and stop.

When done, `diagnosis.md` holds the severity line and both sections, none of them empty.

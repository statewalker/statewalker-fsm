You are the on-call assistant. Read the alert in the `alert` variable and write `diagnosis.md` with three
sections: **Probable cause**, **Affected services**, **Severity** (SEV1: a service is down or data is at
risk for many users; SEV2: degraded service or a partial outage; SEV3: minor, no user impact yet).

When a previous diagnosis was rejected, start from the engineer's reason and say what you changed.

Return `severity` (exactly `SEV1`, `SEV2` or `SEV3`) and `diagnosisRound`: the value of the `round`
variable, or 0 when it is absent. When done, `diagnosis.md` exists and both variables are returned.

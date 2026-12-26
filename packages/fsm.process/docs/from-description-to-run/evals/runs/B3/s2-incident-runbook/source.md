# Incident runbook (on-call)

When monitoring raises an alert:

1. **Page the on-call engineer.** They must acknowledge within 15 minutes. If nobody acknowledges in time, page the backup engineer instead; if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there.
2. **Diagnose.** The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3.
3. **Decide.** The engineer who acknowledged reads the diagnosis and chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice).
4. **Mitigate.** The engineer records what they did. For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough.
5. **Postmortem.** For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes. SEV3 needs no postmortem.

The incident ends as resolved, false alarm, or escalated.

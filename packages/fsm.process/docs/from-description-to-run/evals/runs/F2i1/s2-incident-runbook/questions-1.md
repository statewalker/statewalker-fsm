# Questions to the process owner (contracts, level 1)

1. An engineer paged may answer "I cannot take it" instead of staying silent. Is that treated as not acknowledging (the next one is paged at once; after the backup, the incident is escalated)? Proposed: yes.
2. "tries again, at most twice": does this mean two rediagnoses, so three diagnoses in all? After the second rediagnosis, may the engineer only choose *mitigate* or *false alarm*? Proposed: yes to both.
3. The engineer who acknowledged declines to go on (hands the incident back) while deciding, or while recording or confirming the mitigation. The runbook names no route. Proposed: the incident is escalated to the engineering manager.
4. The incident commander says a SEV1 service is NOT back (or the engineer says so for SEV2 and SEV3). Proposed: back to the engineer, who mitigates again and records it, with the comment shown, without a limit.
5. The incident commander declines to answer the confirmation at all. Proposed: escalated.
6. The assistant cannot produce a usable diagnosis (it fails, or its output lacks the cause, the services or the severity three times). Proposed: escalated.
7. The assistant cannot produce the postmortem once the service is confirmed back. Proposed: the incident still ends as resolved, marked as having its postmortem missing.

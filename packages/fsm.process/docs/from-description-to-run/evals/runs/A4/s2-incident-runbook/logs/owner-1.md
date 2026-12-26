# Questions to the owner of the incident runbook

## rediagnose-bound

The engineer may ask for a rediagnosis "at most twice". When both are used and the engineer still finds the diagnosis wrong, what happens?

- a: they must choose *mitigate* or *false alarm*; a third rediagnosis is refused (default)
- b: the incident is escalated to the engineering manager

## commander-says-no

For SEV1 the incident commander "must confirm the service is back". When the commander says it is not back, what happens?

- a: back to the engineer, who mitigates again and records it, as often as needed (default)
- b: the incident is escalated to the engineering manager

## someone-steps-out

An engineer who acknowledged closes the decision or the mitigation form without answering, or the commander declines to judge. What happens?

- a: the incident is escalated to the engineering manager (default)
- b: the backup engineer is paged

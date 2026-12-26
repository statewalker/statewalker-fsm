# Questions to the owner of the incident runbook

## rediagnose-limit
The assistant may retry the diagnosis "at most twice". After the second retry the engineer still finds the diagnosis wrong. What happens?
- a) (default) Rediagnosing is no longer possible: the engineer must choose *mitigate* or *false alarm*.
- b) The incident is escalated to the engineering manager.

## commander-refuses
For SEV1 the incident commander "must confirm the service is back". What happens when the commander says it is not back?
- a) (default) The work goes back to the engineer, with the commander's comment, who mitigates again and records it; the commander is then asked again, without a limit.
- b) The incident is escalated to the engineering manager.

## engineer-gives-up
The engineer who acknowledged later declines to go on (gives no decision, or cannot record a mitigation), or the commander gives no answer at all and declines. What happens?
- a) (default) The incident is escalated to the engineering manager.
- b) Something else (say what).

## assistant-fails
The assistant cannot produce a usable diagnosis (it breaks down, or its file stays incomplete after three attempts). What happens?
- a) (default) The runbook ends as a technical failure (`failed` or `checkFailed`), outside the three ends you name.
- b) The incident is escalated to the engineering manager.
- c) The engineer decides without a diagnosis.

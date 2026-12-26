# Questions to the runbook's owner

## commander-says-not-back

Step 4: "For SEV1 the incident commander must confirm the service is back". What happens when the commander says it is not back?

- a: back to the engineer, who mitigates further and records it, then the commander is asked again
- b: the incident is escalated to the engineering manager

Default: a.

## third-rediagnose

Step 3: "the assistant tries again, at most twice". What happens when the engineer still finds the diagnosis wrong after two rediagnoses?

- a: the engineer must choose between mitigate and false alarm
- b: the incident is escalated to the engineering manager

Default: a.

## steps-back-after-acknowledging

An engineer who acknowledged later declines to decide or to mitigate, or the commander declines to answer. Where does the incident go?

- a: escalated to the engineering manager
- b: the backup engineer is paged

Default: a.

## no-diagnosis

The assistant cannot produce a usable diagnosis (it fails, or its file lacks a part after three attempts). Where does the incident go?

- a: escalated to the engineering manager
- b: the engineer decides without a diagnosis

Default: a.

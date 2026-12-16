# MAPPING — Incident runbook (on-call) → process `Incident`

One process, `Incident`, no children: the source has no per-item work and nothing done at the same time.
Root parameters: `alert` (the alert text, required), `ackWindowMs` (acknowledgement window, default 900000 = 15 min; lowered in tests).

## Stages

| # | Source (quoted) | State | Kind |
|---|---|---|---|
| 0 | "When monitoring raises an alert" | process start, parameter `alert` | start |
| 1a | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page/PagePrimary` (ask `ackPrimary`, deadline from `ackWindowMs`) | person's step + wait |
| 1b | "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageBackup` (ask `ackBackup`, same deadline) | person's step + wait |
| 1c | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` (writes `/escalation.md`) | code |
| 2 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` (outputs `/diagnosis.md`, `severity`) | agent work |
| 3 | "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, rediagnose (… they say why …)" | `Decide` (ask `decision`, addressed to the acknowledger) | decision by a person |
| 3b | "the assistant tries again, at most twice" | `CheckRediagnose` (counts its visits) | code (loop limit) |
| 4a | "The engineer records what they did." | `Mitigation/Mitigate` (ask `mitigation`) | person's step |
| 4b | "For SEV1 the incident commander must confirm …; for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigation/CheckConfirmation` (writes `/mitigation.md`, routes by `severity`) | decision from data |
| 4c | "the incident commander must confirm the service is back" | `Mitigation/CommanderConfirm` (ask `commanderConfirm`) | person's step (approval) |
| 5a | "For SEV1 and SEV2 … SEV3 needs no postmortem." | `CheckPostmortem` | decision from data |
| 5b | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` (outputs `/postmortem.md`) | agent work |
| 6 | "The incident ends as resolved" | `Resolve` (writes `/resolution.md`) | code |

## Ends

| End (source) | Root end event | Reached from |
|---|---|---|
| resolved | `resolved` | `Resolve` (after `Postmortem` for SEV1/SEV2, directly for SEV3) |
| false alarm | `falseAlarm` | `Decide` |
| escalated | `escalated` | `Escalate` (after `PageBackup` times out) |

## Loops

| Loop | Transition | Exit |
|---|---|---|
| rediagnose (with a reason) | `Decide --rediagnose--> CheckRediagnose --retryAllowed--> Diagnose` | at most twice: the 3rd request gives `retriesExhausted` → back to `Decide` (rediagnose no longer accepted; must pick mitigate or false alarm) |
| SEV1 commander says the service is not back | `CommanderConfirm --notRestored--> Mitigate` | the commander's approval |
| SEV2/3 engineer does not confirm the service is back | `CheckConfirmation --notRestored--> Mitigate` | the engineer's confirmation |

## Ambiguities and decisions

- "acknowledge within 15 minutes": modelled as a clock trigger on the ack form; window is a parameter so tests can shorten it.
- After the 2 allowed rediagnoses (3 diagnoses in total), the source is silent: a further *rediagnose* is refused and the engineer is asked again (only mitigate / false alarm count).
- "the engineer's own confirmation": a required boolean `serviceRestored` in the mitigation record. If false, or the commander rejects, the source is silent: back to `Mitigate` with the reason.
- "the incident commander": an addressee role `incident-commander`; the acknowledger gets the role from `responder` (primary/backup).
- The rediagnose reason goes to the agent as `facts.reason` (shown in the prompt) and as variable `rediagnoseReason`.
- A late acknowledgement by the primary while the backup is paged is not modelled (source: "page the backup engineer *instead*").

## Goals per composite (step 3)

### `Page` — outcome: "An engineer (primary or backup) acknowledged the page, or neither did within their windows."
| Fact | Produced by |
|---|---|
| primary acknowledged (`responder = primary`) | `PagePrimary` → `acknowledged` |
| backup acknowledged (`responder = backup`) | `PageBackup` → `acknowledged` |
| neither acknowledged | `PageBackup` → `ackExpired` (after `PagePrimary` → `ackExpired`) |

| Child | Serves |
|---|---|
| `PagePrimary` | primary acknowledged / hands over to the backup |
| `PageBackup` | backup acknowledged / neither acknowledged |

### `Mitigation` — outcome: "The mitigation is recorded in `/mitigation.md` and the service is confirmed back (by the commander for SEV1, by the engineer otherwise)."
| Fact | Produced by |
|---|---|
| mitigation recorded (`mitigation` variable) | `Mitigate` |
| `/mitigation.md` written | `CheckConfirmation` |
| confirmed by the engineer (SEV2/3) | `CheckConfirmation` → `restored` |
| confirmed by the commander (SEV1) | `CommanderConfirm` → `restored` |

| Child | Serves |
|---|---|
| `Mitigate` | mitigation recorded |
| `CheckConfirmation` | `/mitigation.md`; engineer confirmation; routes SEV1 to the commander |
| `CommanderConfirm` | commander confirmation |

### `Incident` (root) — outcome: "The incident is resolved (with a postmortem for SEV1/SEV2), closed as a false alarm, or escalated to the engineering manager."
| Fact | Produced by |
|---|---|
| an engineer is engaged or escalation | `Page` |
| escalated | `Escalate` |
| `/diagnosis.md` + severity | `Diagnose` |
| decision taken | `Decide` (+ `CheckRediagnose` for the limit) |
| service back | `Mitigation` |
| postmortem for SEV1/SEV2 | `CheckPostmortem`, `Postmortem` |
| resolved | `Resolve` |

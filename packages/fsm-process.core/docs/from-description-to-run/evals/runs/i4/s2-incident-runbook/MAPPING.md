# MAPPING — Incident runbook → `Incident`

One process, `Incident`. Root parameters: `alert` (the monitoring alert's text: the outside system that starts the run), `ackWindowMs` (test knob for the 15-minute acknowledgement window; fallback 15 min in code).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert:" | start parameter `alert` | outside resource (the run is started by the alert) |
| 1 | "**Page the on-call engineer.** They must acknowledge within 15 minutes." | `Paging/PagePrimary` | a person's step (form `ack`) with a wait (`ackWindowMs`) |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `Paging/PageBackup` | a person's step (form `backupAck`) with a wait |
| 3 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there." | `Paging/NoAck` (engine: one exit for "nobody acknowledged") → `Escalate` | pass-through (engine) + code: writes `escalation.md` for the manager, then end `escalated` |
| 3b | (engine) one exit for "someone acknowledged", serving "The engineer who acknowledged" | `Paging/OnCall` | pass-through (engine) |
| 4 | "**Diagnose.** The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work: `diagnosis.md`, variable `severity` |
| 5 | "**Decide.** The engineer who acknowledged reads the diagnosis and chooses one of: *mitigate* …, *false alarm* (close the incident), or *rediagnose* (… they say why and the assistant tries again, at most twice)." | `Decide` | a person's choice with text (form `decide`, `decision` enum + `reason`) |
| 6 | "**Mitigate.** The engineer records what they did." | `Mitigate/Record` | a person's step (form `mitigation`) |
| 7 | "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigate/ConfirmRoute` → `Mitigate/CommanderConfirm` or `Mitigate/EngineerConfirm` → `Mitigate/Restored` (engine) | decision from data (severity) → a person's approval (role `incident-commander` / the engineer) → pass-through |
| 8 | "**Postmortem.** For SEV1 and SEV2, the assistant drafts `postmortem.md` … SEV3 needs no postmortem." | `PostmortemRoute` → `Postmortem` | decision from data (severity) → agent work (`postmortem.md`) |
| 9 | "The incident ends as resolved, false alarm, or escalated." | `Resolved` (code: writes `resolution.md`) / `Decide:falseAlarm` / `Escalate:escalated` | ends |

## Ends

- `resolved` — mitigated and confirmed; postmortem written (SEV1/SEV2) or not needed (SEV3).
- `falseAlarm` — the engineer chose *false alarm* at `Decide`.
- `escalated` — nobody acknowledged (primary and backup windows expired, or declined), or a later step could not go on (see decisions below). `Escalate` writes `escalation.md`: what would be sent to the engineering manager.
- No designed path ends `failed`: `Diagnose:failed` and `Diagnose:timedOut` → `Escalate` (no diagnosis: the manager takes over); `Postmortem:failed` → `Resolved` (the service is back; `resolution.md` says the postmortem must be written by hand).

## Loops

- **Rediagnose** (`Decide:rediagnose` → `Diagnose`): bounded "at most twice": `round` counts rediagnoses; a third *rediagnose* is answered `unusable` back to `Decide` with the reason "the assistant already tried twice".
- **Rediagnose without a reason** ("they say why"; asked until given): `Decide:unusable` → `Decide`.
- **Service not back** (`CommanderConfirm:reject` / `EngineerConfirm:reject` → `Record`): the engineer records further work until the confirmer says the service is back; driven by people, so unbounded.

## Declined forms

Every form can be declined; the source names no cancel. Decisions (also in RESULT.md):
- `ack` declined (primary cannot take it) → `PageBackup`, as if the window expired.
- `backupAck` declined → `NoAck` → `Escalate`.
- `decide`, `mitigation`, `commander`, `confirm` declined → `Escalate` (the engineering manager takes over; the incident cannot end unresolved silently).

## Outside resources

- The monitoring alert → start parameter `alert` (text). No fixture folder needed: the alert is the whole input.
- Paging the engineers → forms addressed to roles `on-call` / `backup-on-call` (the engine has no pager; a form is the page).
- The engineering manager (escalation) → output file `escalation.md` written by `Escalate` (what would be sent).
- The incident commander → form addressed to role `incident-commander`.

## Out of scope

- Nothing after the end is described by the source.

## Goals

Root outcome: "The incident ends resolved (service confirmed back, postmortem for SEV1/SEV2), as a false alarm, or escalated to the engineering manager."
- "an engineer has acknowledged, or nobody did" → `Paging` (`OnCall` / `NoAck`).
- "the cause, services and severity are known" → `Diagnose` (`diagnosis.md`, `severity`).
- "the engineer chose how to go on" → `Decide`.
- "the service is confirmed back by the right person" → `Mitigate` (`Record`, `ConfirmRoute`, `CommanderConfirm` / `EngineerConfirm`, `Restored`).
- "SEV1/SEV2 have a postmortem" → `PostmortemRoute`, `Postmortem`.
- "the incident is closed as resolved" → `Resolved`.
- "the manager has the incident" → `Escalate` (`escalation.md`).

`Paging` outcome: "An engineer acknowledged (who, as `responder`), or nobody did within two windows."
- "the primary acknowledged" → `PagePrimary`; "the backup acknowledged" → `PageBackup`; "one exit per outcome" → `OnCall`, `NoAck`.

`Mitigate` outcome: "The mitigation is recorded and the service is confirmed back by the commander (SEV1) or the engineer (SEV2/SEV3)."
- "mitigation recorded" → `Record`; "who confirms" → `ConfirmRoute`; "confirmed" → `CommanderConfirm`, `EngineerConfirm`; "one exit" → `Restored`.

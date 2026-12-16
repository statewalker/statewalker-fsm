# MAPPING — Incident runbook → process `Incident`

One root process, `Incident`, no children. Start parameters: `alert` (the alert's text, from monitoring), `ackWindowMs` (the acknowledgement window, 15 minutes by default in code; a test knob).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start of `Incident`, parameter `alert` | start (outside resource: the monitoring alert) |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Paging/PagePrimary` (form `ack`, addressee role `on-call`, clock trigger on `ackWindowMs`) | a person's step + a wait |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `PagePrimary --passed--> PageBackup` (form `backupAck`, role `backup`) | a wait → a person's step |
| 3 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `PageBackup --noAck-->` (leaves `Paging`) `--> Escalate` → end `escalated` | a wait → code (writes `escalation.md`, the message to the manager) |
| 3a | (engine) "the engineer who acknowledged" (step 3 needs to know who) | `responder` variable, assigned by `PagePrimary`/`PageBackup` | data |
| 4 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work |
| 4a | required content: "the probable cause" | `diagnosis.md`, section `## Probable cause` | file |
| 4b | required content: "the affected services" | `diagnosis.md`, section `## Affected services` | file |
| 4c | required content: "a severity from SEV1 to SEV3" | `diagnosis.md` line `Severity: SEVn` + variable `severity` (used by steps 7 and 9) | file + variable |
| 5 | "The engineer who acknowledged reads the diagnosis and chooses one of:" | `Decide` (form `decision`, questions with a `decision` enum + `reason`; the message names the responder; displays `diagnosis.md`) | a person's decision |
| 5a | "*mitigate* (they will fix it now)" | `Decide --mitigate--> Mitigation` | branch |
| 5b | "*false alarm* (close the incident)" | `Decide --falseAlarm-->` end `falseAlarm` | end |
| 5c | "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again" | `Decide --rediagnose--> Diagnose` with `facts.reason` = the engineer's why (reaches the agent's prompt) | loop |
| 5d | "they say why" | `Decide --unusable--> Decide` when rediagnose comes without a reason | loop (asked until given) |
| 5e | "at most twice" | variable `round` (rediagnoses done); a third rediagnose → `unusable` back to `Decide` with "No rediagnosis rounds left" | loop bound |
| 6 | "Mitigate. The engineer records what they did." | `Mitigation/Mitigate` (form `mitigation`: `notes`; submitting is the engineer's confirmation the service is back) | a person's step |
| 7 | "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigation/Confirmation` (data decision on `severity`: `sev1` / `minor`) | a decision from data |
| 7a | "the incident commander must confirm the service is back" | `Mitigation/Commander` (approval `restored`, role `incident-commander`); reject → back to `Mitigate` with the reason | a person's step, loop |
| 7b | (engine) one exit for both confirmations | `Mitigation/Restored` → `restored` | (engine) pass-through |
| 8 | "For SEV1 and SEV2, … SEV3 needs no postmortem." | `PostmortemCheck` (data decision on `severity`: `needed` / `skip`) | a decision from data |
| 9 | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` (inputs `alert`, `diagnosis.md`, `mitigation`) | agent work |
| 10 | "The incident ends as resolved" | `Resolve` (writes `resolution.md`) → end `resolved` | code |
| 11 | "escalated" (end) | `Escalate` → end `escalated` | code |

Outside resources and outside actions:
- **Monitoring alert**: start parameter `alert` (text). No fake needed (it is plain text in the path file).
- **Paging** (pager system): a form addressed by role (`on-call`, `backup`); the engine's form *is* the page.
- **Escalating to the engineering manager**: an outside action; written as an output file `escalation.md` (who, why) for a person or a pager integration to send. Not silently dropped.
- **Incident commander**: a form addressed to role `incident-commander`.

## Ends

| End (root event) | Reached by |
| --- | --- |
| `resolved` | mitigation confirmed (SEV1 by the commander, SEV2/3 by the engineer), postmortem drafted or skipped (SEV3), or the postmortem draft failed |
| `falseAlarm` | `Decide` chooses false alarm |
| `escalated` | nobody acknowledges (primary, then backup); a declined form anywhere after paging (see below); the diagnosis failed or timed out |

Declined forms (every form can be declined; the source names every end, so a decline goes to the branch the source gives for a person who does not act):
- `ack` declined → same as not acknowledging in time → page the backup (`passed`).
- `backupAck` declined → `noAck` → escalated.
- `decision` declined → `cancelled` → escalated (the responder does not act).
- `mitigation` declined → `cancelled` → escalated.
- `restored` (commander) declined → `cancelled` → escalated.

Failures:
- `Diagnose` `failed` (the alert has no readable text) or `timedOut` → `Escalate` (no diagnosis: the manager takes it).
- `Postmortem` `failed` (the mitigation notes do not say what was done) → `Resolve` (the service is back; `resolution.md` says the postmortem is missing).

## Loops

| Loop | Bound | Test |
| --- | --- | --- |
| `Decide --rediagnose--> Diagnose --> Decide` | at most twice (`round`), third → `unusable` back to `Decide` | `rediagnose-limit` (same reason twice: unchanged data, then the bound) |
| `Decide --unusable--> Decide` (rediagnose without a reason) | person-driven, unbounded | `rediagnose-no-reason` |
| `Commander --reject--> Mitigate` | person-driven, unbounded | `commander-reject` |

## Out of scope

- Nothing after the incident ends (follow-up actions from the postmortem are not in the source).

## Goals

Root `Incident` outcome: "The incident ended as resolved (service back, confirmed at the level its severity needs, postmortem for SEV1/SEV2), as a false alarm, or escalated to the engineering manager."
- "someone owns the incident or nobody acknowledged" → `Paging`
- "the alert is diagnosed (cause, services, severity)" → `Diagnose`
- "the responder decided mitigate / false alarm / rediagnose" → `Decide`
- "the service is back, confirmed at the level its severity needs" → `Mitigation`
- "postmortem for SEV1/SEV2, none for SEV3" → `PostmortemCheck`, `Postmortem`
- "ended resolved" → `Resolve`; "ended escalated" → `Escalate`; "ended false alarm" → `Decide` (`falseAlarm` exit)

`Paging` outcome: "An engineer (on-call or backup) acknowledged, or nobody did within two windows."
- "on-call acknowledged in time" → `PagePrimary`
- "backup acknowledged in time, or nobody did" → `PageBackup`

`Mitigation` outcome: "The mitigation is recorded and the service is confirmed back (by the commander for SEV1), or the confirmation was refused."
- "mitigation recorded" → `Mitigate`
- "which confirmation is needed" → `Confirmation`
- "the commander confirmed (SEV1)" → `Commander`
- "one exit for both confirmations" → `Restored`

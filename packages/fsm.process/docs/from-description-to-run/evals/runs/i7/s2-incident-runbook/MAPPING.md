# MAPPING: Incident runbook → `Incident`

One process, `Incident`, started when monitoring raises an alert (the alert's text is the start parameter `alert`).

## Rows

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 1 | "When monitoring raises an alert" | start parameter `alert` (the alert's text) | outside resource → parameter |
| 2 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page` (form `ack`, role `onCall`, clock deadline `ackWindowMs`, fallback 15 min in code) | a person's step + a wait |
| 3 | "If nobody acknowledges in time, page the backup engineer instead" | `Page` → `notAcknowledged` → `PageBackup` (form `backupAck`, role `backup`, same window) | a person's step + a wait |
| 4 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `PageBackup` → `notAcknowledged` → `Escalate` (code: writes `escalation.md` for the manager) → end `escalated` | code; the engineering manager is `out of run` (the run stops at `escalated`) |
| 5 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work |
| 5a | "the probable cause" | `diagnosis.md` section `## Probable cause` | checklist item of `Diagnose` |
| 5b | "the affected services" | `diagnosis.md` section `## Affected services` (one `- ` line each) | checklist item of `Diagnose` |
| 5c | "a severity from SEV1 to SEV3" | `diagnosis.md` line `Severity: SEVn` and output variable `severity` (read by `BySeverity`, `NeedsPostmortem`) | checklist item of `Diagnose` |
| 5d | (engine) a severity outside SEV1–SEV3 or a missing section is sent back to the agent, at most 3 tries, then `failed` | `Diagnose` trigger, `incomplete` → `Diagnose` | (engine) check implied by "a severity from SEV1 to SEV3" |
| 6 | "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` (form `decide`, roles `onCall` and `backup`, message names who acknowledged, shows `diagnosis.md`) | a person's decision |
| 6a | "*mitigate* (they will fix it now)" | `Decide` → `mitigate` → `Mitigate` | decision branch |
| 6b | "*false alarm* (close the incident)" | `Decide` → `falseAlarm` → end `falseAlarm` | decision branch |
| 6c | "*rediagnose* (the diagnosis is wrong; they say why …)" | `Decide` → `rediagnose` (reason required; without it `unusable` → `Decide` again: asked until given) | decision branch + loop |
| 6d | "… and the assistant tries again, at most twice" | `rediagnose` → `Diagnose` with the reason; `round` counts diagnoses; a third rediagnose is answered `unusable` ("No rediagnoses left") | bounded loop |
| 7 | "The engineer records what they did." | `Mitigate/RecordMitigation` (form `mitigation`, field `actions`) → variable `mitigation` | a person's step |
| 8 | (engine) "For SEV1 … for SEV2 and SEV3 …" | `Mitigate/BySeverity` (data decision on `severity`) | decision from data |
| 9 | "For SEV1 the incident commander must confirm the service is back" | `Mitigate/CommanderConfirm` (approval, role `incidentCommander`) | a person's approval |
| 10 | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate/EngineerConfirm` (approval, roles `onCall`, `backup`) | a person's approval |
| 10a | (engine) a confirmation refused: the service is not back, so the engineer mitigates further | `CommanderConfirm`/`EngineerConfirm` → `notRestored` → `RecordMitigation` (pre-filled, reason shown) | loop a person drives |
| 10b | (engine) one exit for both confirmations | `Mitigate/Restored` → `restored` | pass-through |
| 11 | "For SEV1 and SEV2 … SEV3 needs no postmortem." | `NeedsPostmortem` (data decision on `severity`) | decision from data |
| 12 | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `DraftPostmortem` (inputs `alert`, `diagnosis.md`, `mitigation`, `severity`) | agent work |
| 12a | "from the alert" | `postmortem.md` section `## Alert` | checklist item |
| 12b | "the diagnosis" | `postmortem.md` section `## Diagnosis` (cause, services, severity) | checklist item |
| 12c | "the mitigation notes" | `postmortem.md` section `## Mitigation` | checklist item |
| 13 | "The incident ends as resolved" | `Resolved` → end `resolved` | pass-through (engine) |
| 14 | "false alarm" | end `falseAlarm` | end |
| 15 | "or escalated" | `Escalate` → end `escalated` | end |

## Ends

| End | What the source requires | Routes into it (each checked by a path) |
| --- | --- | --- |
| `resolved` | a mitigation recorded; the service confirmed back (by the incident commander for SEV1, by the engineer for SEV2/SEV3); `postmortem.md` for SEV1/SEV2, none for SEV3 | SEV1 via `CommanderConfirm`+`DraftPostmortem`; SEV2 via `EngineerConfirm`+`DraftPostmortem`; SEV3 via `EngineerConfirm`, no postmortem |
| `falseAlarm` | the acknowledging engineer chose *false alarm*; the incident is closed (no mitigation, no postmortem) | `Decide` → `falseAlarm` (also after rediagnoses) |
| `escalated` | the engineering manager is told (`escalation.md` names the alert and why) | both pages unacknowledged (time-out); both pages declined; (decision) `Decide` declined; `RecordMitigation` declined; `Diagnose` failed / timed out |
| `failed` | (engine) the postmortem could not be drafted with its three sections | `DraftPostmortem` → `failed` / `timedOut` |

Declines (patterns.md "A person fills something in"): a page declined is "the one who did not act" → same as no acknowledgement; `Decide` or `RecordMitigation` declined fits no named end → `escalated` (not a success) with `why` saying so; a confirmation declined is an approver declining → same as a refusal (`notRestored`, back to `RecordMitigation`).

## Loops

| Loop | Driver | Bound |
| --- | --- | --- |
| `Decide` → `rediagnose` → `Diagnose` → `Decide` | engineer | at most twice (round 3 refuses) |
| `Decide` → `unusable` → `Decide` (rediagnose without a reason, or past the bound) | engineer | unbounded (a person's loop) |
| `Diagnose` → `incomplete` → `Diagnose` (check of the agent's output) | none | 3 tries, then `failed` |
| `Confirm` → `notRestored` → `RecordMitigation` | engineer / incident commander | unbounded (a person's loop) |

## People

| Person | Asking state |
| --- | --- |
| on-call engineer | `Page`, then `Decide`, `RecordMitigation`, `EngineerConfirm` (as "the engineer who acknowledged") |
| backup engineer | `PageBackup`, then the same as above when they acknowledged |
| incident commander | `CommanderConfirm` |
| engineering manager | `out of run`: the run ends `escalated`, `escalation.md` is for them |

## Outside resources

| Resource | Model |
| --- | --- |
| monitoring alert | start parameter `alert` (the alert's text); no fake needed |
| paging system | the forms `ack`, `backupAck` addressed to roles `onCall`, `backup` |
| the services themselves | out of run: the engineer acts on them and reports through `RecordMitigation` |

## Out of scope

None: every sentence of the source asks for work, a decision or a wait.

## Goals

The root `Incident` outcome: "The incident ends resolved (mitigated, confirmed, postmortem for SEV1/SEV2), as a false alarm, or escalated to the engineering manager."

- Someone acknowledged, or nobody did → `Page`, `PageBackup`.
- Nobody acknowledged (or the work was abandoned) → the manager is told → `Escalate`.
- The cause, services and severity are written → `Diagnose`.
- The engineer's choice (mitigate / false alarm / rediagnose) → `Decide`.
- The service is back, confirmed by the right person → `Mitigate` (composite; its outcome "The mitigation is recorded and the service confirmed back"):
  - mitigation notes recorded → `RecordMitigation`;
  - who must confirm → `BySeverity`;
  - SEV1 confirmed by the incident commander → `CommanderConfirm`;
  - SEV2/SEV3 confirmed by the engineer → `EngineerConfirm`;
  - one exit → `Restored`.
- Postmortem only for SEV1/SEV2 → `NeedsPostmortem`.
- `postmortem.md` from alert, diagnosis, mitigation → `DraftPostmortem`.
- Ends resolved → `Resolved`.

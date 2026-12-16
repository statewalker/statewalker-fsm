# MAPPING — Incident runbook → process `Incident`

One process, `Incident`, started once per alert. Start parameters: `alert` (the monitoring alert's text), `ackWindowMs` (the 15-minute acknowledgement window, default 900000).

## Stages

| Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- |
| "When monitoring raises an alert:" | start parameter `alert` | outside resource | The alert is the run's input; monitoring itself is outside the run. |
| "Page the on-call engineer." | `Page/PageOnCall` | a person's step + wait | Approval form `ackOnCall` (role `oncall`); acknowledge = approve. |
| "They must acknowledge within 15 minutes." | `Page/PageOnCall` timer | a wait | Clock trigger on `state:enteredAt + ackWindowMs` → `expired`. |
| "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageBackup` | a person's step + wait | `["PageOnCall","expired","PageBackup"]`; same form shape, `ackBackup` (role `backup`). |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager" | `Escalate` | code | `["Page","expired","Escalate"]`; writes `incident.md` naming the engineering manager and the reason. |
| "and the runbook stops there." | end `escalated` | end | `["Escalate","escalated",""]`. |
| "Diagnose. The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work | Input `alert`; output `diagnosis.md`. |
| "the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Diagnose` outcome, checked by its trigger | required contents | Format fixed by the prompt: `## Probable cause`, `## Affected services`, a line `Severity: SEV1|SEV2|SEV3`. Trigger assigns `severity` for later decisions. |
| "Decide. The engineer who acknowledged reads the diagnosis" | `Decide` | a person's step | Form `decide` (roles `oncall`, `backup`: the one who acknowledged, named in the message from `responder`), showing `diagnosis.md`. |
| "chooses one of: mitigate … false alarm … rediagnose" | `Decide` events `mitigate`, `falseAlarm`, `rediagnose` | decision with text | `questions` form: `decision` enum + optional `reason`. |
| "*false alarm* (close the incident)" | `CloseFalseAlarm` → end `falseAlarm` | code | Writes `incident.md` "Status: closed as a false alarm". |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again" | `["Decide","rediagnose","Diagnose"]` | loop (a person drives it) | The reason is kept in `rediagnoseReason` (an input of Diagnose) and is the event's `facts.reason`. |
| "they say why" | `Decide` → `unclear` → `Decide` | asked until given (loop) | A rediagnose with an empty reason is re-asked with a note. |
| "at most twice" | `Decide` → `noRoundsLeft` → `Decide` | bound | Counted in `rediagnoses`; a third rediagnose is refused with the note "No rediagnoses left", the form asked again (3 diagnoses at most). |
| "Mitigate. The engineer records what they did." | `Mitigate/RecordMitigation` | a person's step | Form `mitigation` (roles `oncall`, `backup`), assigns `mitigation`. |
| "For SEV1 the incident commander must confirm the service is back" | `Mitigate/ConfirmBy` (data decision) → `Mitigate/CommanderConfirm` | decision + a person's step | Approval form `commanderConfirm` (role `incidentCommander`). |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate/EngineerConfirm` | a person's step | Approval form `engineerConfirm` (roles `oncall`, `backup`). |
| (engine) "must confirm the service is back" — otherwise | `CommanderConfirm`/`EngineerConfirm` → `notRestored` → `RecordMitigation` | loop (a person drives it) | Source silent on "not back": the engineer goes on mitigating and records again; the confirmer's comment is the reason shown on the form. |
| "Postmortem. For SEV1 and SEV2" / "SEV3 needs no postmortem." | `NeedsPostmortem` (data decision) | decision | `postmortem` for SEV1/SEV2, `none` for SEV3. |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work | Inputs `alert`, `diagnosis.md`, `mitigation`; output `postmortem.md` with `## Alert`, `## Diagnosis`, `## Mitigation` (the trigger checks the three). |
| "The incident ends as resolved" | `Resolve` → end `resolved` | code | Writes `incident.md` "Status: resolved", the severity, who confirmed, and the postmortem's state. |
| "false alarm" | end `falseAlarm` | end | via `CloseFalseAlarm`. |
| "or escalated." | end `escalated` | end | via `Escalate`. |

## Moved or left out

- "When monitoring raises an alert" — the run starts on the alert; monitoring is `out of run`.
- "page" — paging (the pager system) is an outside action; the run opens the acknowledgement form addressed to the role, which stands for the page. Recorded in RESULT.md.
- "escalated to the engineering manager" — the engineering manager is `out of run`: the run stops at `escalated`, `incident.md` names the manager (the hand-off). No form for the manager: "the runbook stops there".
- "(they will fix it now)" — the fixing itself happens outside the run; the run records it (`RecordMitigation`).

## Otherwise / if not

- Not acknowledged in 15 min (on-call) → `PageBackup`. A decline of `ackOnCall` (approval rejected or declined) is "did not acknowledge" → also `PageBackup` (patterns: a responder who declines did not act).
- Not acknowledged in 15 min (backup), or declined → `Escalate` (`escalationReason: "nobody acknowledged"`).
- Rediagnose with no reason → `unclear`, asked again. Third rediagnose → `noRoundsLeft`, asked again.
- Diagnosis missing a part → sent back to `Diagnose` with a `Check:` reason (a loop with no person: bounded, 3 attempts, then `checkFailed`, which ends the run: the source gives no end for it).
- Diagnose agent `failed` / `timedOut` → the run ends on that engine event (no source end fits: none of resolved / false alarm / escalated was reached by the process).
- Postmortem missing a part → sent back (3 attempts). `checkFailed`, `failed`, `timedOut` of Postmortem → `Resolve` (the goal — the service back — is met), `incident.md` says "Postmortem: not drafted".
- Service not back (confirm rejected) → `RecordMitigation` again with the comment.
- Declines of `decide`, `mitigation`, `commanderConfirm`, `engineerConfirm` → `Escalate` (`escalationReason: "declined"`): of the non-success ends, escalated hands the work on.

## Ends and what each requires

| End | Requires | Routes in | Checked by |
| --- | --- | --- | --- |
| `resolved` | the service confirmed back (by the commander for SEV1, the engineer for SEV2/3); `postmortem.md` for SEV1/SEV2 | `Mitigate restored → NeedsPostmortem → (Postmortem →) Resolve` | `incident.md` "Status: resolved", "Confirmed by: …", "Postmortem: …" |
| `falseAlarm` | incident closed | `Decide falseAlarm → CloseFalseAlarm` | `incident.md` "Status: closed as a false alarm" |
| `escalated` | handed to the engineering manager | `Page expired/declined → Escalate`, declines → `Escalate` | `incident.md` "Status: escalated", "Escalated to: engineering manager", "Reason: …" |
| `checkFailed`, `failed`, `timedOut` (engine) | — | Diagnose | — |

## Loops

1. Rediagnose (person-driven, bounded at 2 rediagnoses): `Decide → Diagnose → Decide`.
2. Rediagnose reason asked until given: `Decide → Decide` (`unclear`).
3. Diagnosis check (no person, 3 tries): `Diagnose → Diagnose` (`incomplete`).
4. Service not back (person-driven, unbounded): `RecordMitigation → Confirm → RecordMitigation`.
5. Postmortem check (no person, 3 tries): `Postmortem → Postmortem` (`incomplete`).

## People

- on-call engineer (role `oncall`): `PageOnCall`, and `Decide`/`RecordMitigation`/`EngineerConfirm` when they acknowledged.
- backup engineer (role `backup`): `PageBackup`, and the same later steps when they acknowledged. "The engineer who acknowledged" → forms addressed to both roles, the message naming `responder`.
- incident commander (role `incidentCommander`): `CommanderConfirm`.
- engineering manager: `out of run`, the run stops at `escalated`.

## Outside resources

- The monitoring alert → start parameter `alert` (text). No fake needed: tests pass the text.
- Pager → stood for by the acknowledgement forms.
- (no repository, no tracker)

## Goals

Root outcome: "incident.md records how the incident ended: resolved (the service confirmed back, with postmortem.md for SEV1/SEV2), closed as a false alarm, or escalated to the engineering manager."

- someone acknowledged or nobody did → `Page` (PageOnCall, PageBackup)
- diagnosis.md with cause, services, severity → `Diagnose`
- the acknowledging engineer's choice → `Decide`
- service confirmed back → `Mitigate` (RecordMitigation, ConfirmBy, CommanderConfirm, EngineerConfirm)
- postmortem.md for SEV1/SEV2 → `NeedsPostmortem`, `Postmortem`
- incident.md "resolved" → `Resolve`; "false alarm" → `CloseFalseAlarm`; "escalated" → `Escalate`

`Page` outcome "acknowledged names who acknowledged (responder), or nobody acknowledged within two windows" → PageOnCall, PageBackup.
`Mitigate` outcome "mitigation holds what the engineer did, and the service is confirmed back by the commander (SEV1) or the engineer (SEV2/SEV3)" → RecordMitigation, ConfirmBy, CommanderConfirm, EngineerConfirm.

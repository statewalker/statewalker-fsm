# IncidentRunbook: source → chart

## Stages, decisions, people, waits

| source | state | kind |
|---|---|---|
| "When monitoring raises an alert:" | `IncidentRunbook/PageOnCall` (entry; input `alert`) | start of the run |
| "**Page the on-call engineer.** They must acknowledge within 15 minutes." | `IncidentRunbook/PageOnCall`: `acknowledged`, `unacknowledged` | a person's step and a wait (15m) |
| "If nobody acknowledges in time, page the backup engineer instead" | `IncidentRunbook/PageBackup`: `acknowledged` | a person's step and a wait (15m) |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there." | `IncidentRunbook/PageBackup`: `escalated` | end; the manager is sent no message |
| "**Diagnose.** The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `IncidentRunbook/Diagnose` (in `IncidentRunbook/Assessment`): `diagnosed`, `diagnosedAfterTwoRediagnoses`, `revise`, `checkFailed` | agent work |
| "**Decide.** The engineer who acknowledged reads the diagnosis and chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*" | `IncidentRunbook/Decide`: `mitigationChosen`, `falseAlarm`, `rediagnose`, `declined` | decision by a person |
| "(the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `IncidentRunbook/Decide`: `rediagnose`; `IncidentRunbook/DecideLast`: `mitigationChosen`, `falseAlarm`, `declined` | loop bound, then a decision without rediagnose |
| "**Mitigate.** The engineer records what they did." | `IncidentRunbook/Mitigate` (in `IncidentRunbook/Recovery`): `recordedSev1`, `recordedBelowSev1`, `declined` | a person's step |
| "For SEV1 the incident commander must confirm the service is back" | `IncidentRunbook/CommanderConfirm`: `confirmed`, `notBack`, `declined` | a person's step |
| "for SEV2 and SEV3 the engineer's own confirmation is enough." | `IncidentRunbook/EngineerConfirm`: `confirmed`, `resolved`, `notBack`, `declined` | a person's step |
| "**Postmortem.** For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `IncidentRunbook/Postmortem`: `resolved`, `revise`, `checkFailed` | agent work |

The source has no parallel group and no per-item work.

## Ends

| end | reached from | what holds there | source |
|---|---|---|---|
| `resolved` | `Postmortem` (`resolved`), `EngineerConfirm` (`resolved`) | service confirmed back; `mitigationNotes` recorded; `postmortem.md` for SEV1 and SEV2 | "The incident ends as resolved, false alarm, or escalated." |
| `falseAlarm` | `Decide`, `DecideLast` | `diagnosis.md` exists; the engineer chose false alarm | "*false alarm* (close the incident)" |
| `escalated` | `PageBackup` | neither engineer acknowledged | "the incident is escalated to the engineering manager and the runbook stops there" |
| `checkFailed` | `Diagnose`, `Postmortem` | the file still lacks its required sections or the event is not accepted after 3 rounds | not in the source |
| `failed` | `Diagnose`, `Postmortem` | the agent state failed | not in the source |

## Loops

| loop | bound | source |
|---|---|---|
| `Decide` `rediagnose` → `Diagnose` | twice | "at most twice" |
| `CommanderConfirm` `notBack` → `Mitigate` | none | silent (answer q2) |
| `EngineerConfirm` `notBack` → `Mitigate` | none | silent (answer q2) |
| `Diagnose` `revise` → `Diagnose` | 3 rounds | not in the source |
| `Postmortem` `revise` → `Postmortem` | 3 rounds | not in the source |
| `Decide`, `DecideLast`, `Mitigate`, `CommanderConfirm`, `EngineerConfirm`: `declined` → the same state | none | not in the source |

## Sentences left out

| source | why |
|---|---|
| "# Incident runbook (on-call)" | title; no step |

"SEV3 needs no postmortem." is carried by `EngineerConfirm` `resolved`, which ends the run without `Postmortem`.

## Cast

| role | states | sends |
|---|---|---|
| on-call engineer | `PageOnCall` | `acknowledged`, `unacknowledged` |
| backup engineer | `PageBackup` | `acknowledged`, `escalated` |
| on-call engineer / backup engineer (the one who acknowledged) | `Decide`, `DecideLast`, `Mitigate`, `EngineerConfirm` | `mitigationChosen`, `falseAlarm`, `rediagnose`, `recordedSev1`, `recordedBelowSev1`, `resolved` (`EngineerConfirm`), `confirmed` (`EngineerConfirm`), `notBack` (`EngineerConfirm`), `declined` (`Decide`, `DecideLast`, `Mitigate`, `EngineerConfirm`) |
| incident commander | `CommanderConfirm` | `confirmed`, `notBack`, `declined` |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `diagnosedAfterTwoRediagnoses`, `resolved` (`Postmortem`) |
| (check) | `Diagnose`, `Postmortem` | `revise`, `checkFailed` |
| engineering manager | none (named at the `escalated` end) | none |

## Goals

- The incident ended as resolved: `Postmortem` (SEV1, SEV2) or `EngineerConfirm` (SEV3); holds at `resolved`.
- The incident ended as false alarm: `Decide` or `DecideLast`, by the engineer who acknowledged; holds at `falseAlarm`.
- The incident ended as escalated: `PageBackup`, when the backup engineer does not acknowledge; holds at `escalated`.
- An engineer acknowledged (`acknowledgedBy`): `PageOnCall` or `PageBackup`; holds at `resolved`, `falseAlarm`.
- The diagnosis exists (`diagnosis.md`, `diagnosis`): `Diagnose`, corrected by `DecideLast` when the engineer records a correction; holds at `resolved`, `falseAlarm`.
- The mitigation notes are recorded: `Mitigate`; holds at `resolved`.
- The service is confirmed back: `CommanderConfirm` (SEV1) or `EngineerConfirm` (SEV2, SEV3); holds at `resolved`.
- The postmortem exists, when the severity is SEV1 or SEV2: `Postmortem`; holds at `resolved`.
- No outcome fact of the source is claimed at `checkFailed` or `failed`: `Diagnose` or `Postmortem` did not finish, and a person has to take the incident over outside the run.

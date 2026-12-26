# MAPPING: incident runbook

Source: `evals/scenarios/s2-incident-runbook/source.md`. Process: `Incident`. "Owner n": the process owner's answer to question n (`questions-1.md`, `questions-1.json`).

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | the run's input |
| "Page the on-call engineer. They must acknowledge within 15 minutes" | `OnCall` | a person's approval with a deadline |
| "If nobody acknowledges in time, page the backup engineer instead" | `Backup` | a person's approval with a deadline |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Diagnose` | agent work, checked, bounded; the three required contents are its prompt's three sections and its rule's headings |
| (engine) "The incident ends as … escalated", when there is no usable diagnosis (owner 5) | `NoDiagnosis` | a pass-through leaf |
| "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate …, false alarm …, or rediagnose"; "they say why" | `Choose` | a person's choice with text; the diagnosis is in the form's message |
| "the assistant tries again, at most twice" | `Rounds` | a decision on the count of its own visits |
| "The engineer records what they did" | `Record` | a person's step |
| "For SEV1 the incident commander must confirm …; for SEV2 and SEV3 the engineer's own confirmation" | `Confirmer` | a decision from data |
| "For SEV1 the incident commander must confirm the service is back" | `CommanderConfirm` | a person's approval; 15 minutes to answer (owner 2, an assumption) |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `EngineerConfirm` | a person's approval |
| "For SEV1 and SEV2, the assistant drafts"; "SEV3 needs no postmortem" | `Severity` | a decision from data |
| "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked, bounded; one section per named source |
| (engine) "The incident ends as resolved": one end for SEV3, a drafted postmortem and a missing one | `Close` | a pass-through leaf |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "If nobody acknowledges in time" | `OnCall` `unacknowledged` to `Backup`; a refusal goes there at once (owner 3) |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Backup` `escalated`, `status` `unacknowledged` |
| "false alarm (close the incident)" | `Choose` `falseAlarm` |
| "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Choose` `wrongDiagnosis`, `Rounds` `rediagnose` back to `Diagnose` with `feedback` (loop, bounded by `maxRediagnoses`: three diagnoses in all, owner 4) |
| a third rediagnose | `Rounds` `limit` back to `Choose`, `limitNote` saying only mitigate and falseAlarm are left (loop, unbounded: the engineer may decline) |
| a rediagnose without a reason; blank mitigation notes | `reask` to the same form (loops, unbounded: a person may decline) |
| the diagnosis or the postmortem fails its check | `revise` back to the same state; `checkFailed` on the third (loops, bounded) |
| the diagnosis cannot be made | `checkFailed`, `failed` to `NoDiagnosis`: `escalated`, `status` `undiagnosed` (owner 5) |
| the service is not back | `notBack` to `Record`, the comment shown (loop, unbounded: owner 1) |
| the postmortem cannot be made | `checkFailed`, `failed` to `Close`: `resolved`, `postmortemStatus` `missing` (owner 6) |
| an engineer declines a later form | `escalated`, `status` `cancelled` (owner 2) |
| the incident commander does not answer | `escalated`, `status` `unconfirmed` (owner 2) |

Outside resources: none read by the run. Monitoring gives `alert`; the pages are the run's forms.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run) | – | – |
| on-call engineer | `OnCall` | `acknowledged` (`OnCall`), `unacknowledged` |
| backup engineer | `Backup` | `acknowledged` (`Backup`), `escalated` (`Backup`) |
| on-call engineer / backup engineer | `Choose`, `Record`, `EngineerConfirm` | `mitigate`, `falseAlarm`, `wrongDiagnosis`, `recorded`, `confirmed` (`EngineerConfirm`), `notBack` (`EngineerConfirm`), `escalated` (`Choose`, `Record`, `EngineerConfirm`) |
| incident commander | `CommanderConfirm` | `confirmed` (`CommanderConfirm`), `notBack` (`CommanderConfirm`), `escalated` (`CommanderConfirm`) |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `drafted` |
| engineering manager (out of run: `escalated`) | – | – |
| (check) | `Diagnose`, `Postmortem` | `revise`, `checkFailed` |
| (decision) | `Rounds`, `Confirmer`, `Severity` | `rediagnose`, `limit`, `commanderNeeded`, `engineerEnough`, `postmortemDue`, `noPostmortem` |
| (handler) | `NoDiagnosis`, `Close` | `escalated` (`NoDiagnosis`), `resolved` |

## Goals

- "The service confirmed back" (`resolved`): `CommanderConfirm` for SEV1, `EngineerConfirm` for SEV2 and SEV3.
- "postmortem.md drafted for SEV1 and SEV2, or postmortemStatus missing" (`resolved`): `Severity`, `Postmortem`.
- "Closed as a false alarm" (`falseAlarm`): `Choose`.
- "Escalated" (`escalated`): `Backup`, `NoDiagnosis`, `Choose`, `Record`, `CommanderConfirm`, `EngineerConfirm`.
- "status names the cause" (`resolved`, `falseAlarm`, `escalated`): `Close`, `Choose` and each state sending `escalated`.
- Actions: the assistant diagnoses in `Diagnose` and drafts in `Postmortem`; the engineer mitigates outside the run and records it in `Record`.

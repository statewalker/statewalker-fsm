# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | `IncidentRunbook/IncidentRunbook` | a wait, outside the run: the alert exists when the run starts and is handed over as `alert` |
| "**Page the on-call engineer.**" | `IncidentRunbook/PageOnCall` | code: writes `outbox/page-on-call.md` |
| "They must acknowledge within 15 minutes." | `IncidentRunbook/AcknowledgeOnCall` | a person's step with a deadline |
| "If nobody acknowledges in time, page the backup engineer instead" | `IncidentRunbook/PageBackup` | code: writes `outbox/page-backup.md` |
| "if the backup does not acknowledge within 15 minutes either" | `IncidentRunbook/AcknowledgeBackup` | a person's step with a deadline |
| "the incident is escalated to the engineering manager and the runbook stops there" | `IncidentRunbook/Escalate` | code: writes `outbox/escalation.md`, then the `escalated` end |
| (engine) groups the four paging steps of "**Page the on-call engineer.**" | `IncidentRunbook/Paging` | a composite (not parallel) |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `IncidentRunbook/Diagnose` | agent work, checked, bounded |
| (engine) serves "the assistant tries again, at most twice": is a rediagnosis left? | `IncidentRunbook/CheckRediagnosisLeft` | a decision |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `IncidentRunbook/Decide` | a person's step (choice with reason) |
| (engine) serves "at most twice": the same choice without rediagnose | `IncidentRunbook/DecideWithoutRediagnosis` | a person's step (choice) |
| (engine) groups "**Mitigate.**" and its confirmation | `IncidentRunbook/Mitigation` | a composite (not parallel) |
| "The engineer records what they did." | `IncidentRunbook/Mitigate` | a person's step |
| (engine) routes "For SEV1 the incident commander must confirm" | `IncidentRunbook/ChooseConfirmer` | a decision |
| "For SEV1 the incident commander must confirm the service is back" | `IncidentRunbook/ConfirmByCommander` | a person's step |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `IncidentRunbook/ConfirmByEngineer` | a person's step |
| "SEV3 needs no postmortem." | `IncidentRunbook/CheckPostmortemNeeded` | a decision |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `IncidentRunbook/DraftPostmortem` | agent work, checked, bounded |

No source sentence is out of scope. The source has no per-item work and no parallel group.

## Done when

| done when (source) | checking state and check |
| --- | --- |
| "writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Diagnose`: headings `Probable cause`, `Affected services`, `Severity`, and the returned severity written in the file |
| "they say why" (rediagnose) | `Decide`: `rediagnose` needs a non-blank reason |
| "The engineer records what they did." | `Mitigate`: non-blank notes |
| "must confirm the service is back" | `ConfirmByCommander` (SEV1), `ConfirmByEngineer` (SEV2, SEV3) |
| "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `DraftPostmortem`: headings `Alert`, `Diagnosis`, `Mitigation` (the headings are checked, not the content) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "within 15 minutes" not met by the on-call engineer | `AcknowledgeOnCall` `ackExpired` to `PageBackup` |
| the on-call engineer declines the page | `AcknowledgeOnCall` `declined` to `PageBackup` |
| the backup does not acknowledge in time, or declines | `AcknowledgeBackup` `ackExpired` or `declined` to `Escalate` |
| the engineer gives the incident up (not in the source) | `declined` of `Decide`, `DecideWithoutRediagnosis` or `Mitigate` to `Escalate` |
| the confirmer does not confirm (not in the source) | `declined` of `ConfirmByCommander` or `ConfirmByEngineer` back to `Mitigate` (loop, unbounded: a person decides each round) |
| "*rediagnose*", "at most twice" | `Decide` `rediagnose` back to `Diagnose` (loop, bounded by `maxRediagnoses`, 2); then `CheckRediagnosisLeft` `rediagnosisSpent` leads to `DecideWithoutRediagnosis` |
| the diagnosis fails its check | `revise` back to `Diagnose`; `checkFailed` on the third (loop, bounded: 3 attempts) |
| the postmortem fails its check | `revise` back to `DraftPostmortem`; `checkFailed` on the third (loop, bounded: 3 attempts) |
| the assistant's work fails or runs out of time | `failed` and `timedOut` ends, from `Diagnose` and `DraftPostmortem` |
| end `resolved` | on every route: the service confirmed back (by the incident commander for SEV1, by an engineer for SEV2 and SEV3); for SEV1 and SEV2 also a `postmortem.md` that passed its check |
| end `falseAlarm` | on every route: an engineer chose `falseAlarm` in `Decide` or `DecideWithoutRediagnosis` |
| end `escalated` | on every route: `outbox/escalation.md` written by `Escalate` |

## Outside resources and fakes

| resource | fake |
| --- | --- |
| monitoring (raises the alert) | a folder holding a sample alert in the format monitoring sends, given to the run at start |
| paging (the pages and the escalation) | a folder collecting the message files the run writes; the test sends the acknowledgement or lets the 15 minutes expire |

## Conflicts

None found in the source.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `IncidentRunbook`) | — | — |
| paging service | `PageOnCall`, `PageBackup`, `Escalate` | — |
| on-call engineer | `AcknowledgeOnCall` | `acknowledged` (`AcknowledgeOnCall`), `declined` (`AcknowledgeOnCall`) |
| backup engineer | `AcknowledgeBackup` | `acknowledged` (`AcknowledgeBackup`), `declined` (`AcknowledgeBackup`) |
| on-call engineer / backup engineer | `Decide`, `DecideWithoutRediagnosis`, `Mitigate`, `ConfirmByEngineer` | `mitigate`, `falseAlarm`, `rediagnose`, `recorded`, `declined` (`Decide`), `declined` (`DecideWithoutRediagnosis`), `declined` (`Mitigate`), `confirmed` (`ConfirmByEngineer`), `declined` (`ConfirmByEngineer`) |
| assistant | `Diagnose`, `DraftPostmortem` | — |
| incident commander | `ConfirmByCommander` | `confirmed` (`ConfirmByCommander`), `declined` (`ConfirmByCommander`) |
| engineering manager (out of run) | — | — |
| (check, decision, clock) | `Diagnose`, `DraftPostmortem`, `CheckRediagnosisLeft`, `ChooseConfirmer`, `CheckPostmortemNeeded`, `AcknowledgeOnCall`, `AcknowledgeBackup` | `diagnosed`, `revise`, `checkFailed`, `resolved`, `timedOut`, `ackExpired`, `rediagnosisLeft`, `rediagnosisSpent`, `commanderNeeded`, `engineerEnough`, `postmortemDue` |
| (handler, join) | `PageOnCall`, `PageBackup`, `Escalate`, `Diagnose`, `DraftPostmortem` | `paged`, `escalated`, `failed` |

## Goals

- `IncidentRunbook`'s outcome "the incident has ended as resolved, false alarm or escalated to the engineering manager": `resolved` from `CheckPostmortemNeeded` (SEV3) or `DraftPostmortem`; `falseAlarm` from `Decide` or `DecideWithoutRediagnosis`; `escalated` from `Escalate`. Engine ends: `checkFailed`, `failed`, `timedOut` from `Diagnose` and `DraftPostmortem`.
- `Paging`'s outcome "`acknowledgedBy` names the engineer who acknowledged, unless both pages went unanswered": `AcknowledgeOnCall` or `AcknowledgeBackup`; unanswered pages go to `Escalate`.
- `Mitigation`'s outcome "the service is confirmed back, unless the engineer gave the incident up": `ConfirmByCommander` or `ConfirmByEngineer` (chosen by `ChooseConfirmer`, after `Mitigate`); giving up leaves from `Mitigate` to `Escalate`.

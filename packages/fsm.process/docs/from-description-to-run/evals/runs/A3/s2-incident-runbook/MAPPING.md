# MAPPING: incident runbook

One process, `IncidentRunbook`. Its 11 leaves stay flat under the root: the source's phases share one or two private cells each (diagnose and decide: `feedback`; mitigate and confirm: `commanderComment`) and pass on four or more (`severity`, `diagnosis.md`, `diagnosisUsable`, `escalationCause`, …), which rule D5 refuses as composites.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | the start; monitoring starts the run |
| "Page the on-call engineer. They must acknowledge within 15 minutes" | `PageOnCall` | a person's acknowledgement (the form is the page) with a wait, `after` 15m |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | the same, for the next person |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | a composed file (`escalation.md`), then the end `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work, checked, bounded (`rounds`) |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice; the form shows `diagnosis.md` |
| owner, `assistant-fails`: "The engineer … decides without an assistant diagnosis" | `DecideUnaided` | a person's choice, with the severity |
| "The engineer records what they did"; "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate` | a person's step; one form, two demands |
| "For SEV1 the incident commander must confirm the service is back" | `ConfirmService` | a person's approval |
| "For SEV1 and SEV2 … SEV3 needs no postmortem" | `CheckPostmortem` | a decision on `severity` |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked, bounded (`rounds`) |
| "The incident ends as resolved" | `Close` (engine) | a join: a drafted, a missing and an unneeded postmortem all end `resolved` |

## Contents

| required content | carried by |
| --- | --- |
| diagnosis: "the probable cause, the affected services, and a severity from SEV1 to SEV3" | the prompt of `Diagnose`; its rule checks a section for each, `severity` an enum the file also names |
| rediagnose: "they say why" | `why` in the form of `Decide`, required for that choice; `feedback`, an input of `Diagnose` |
| mitigation: "records what they did" | `mitigationNotes`, not blank |
| postmortem: "from the alert, the diagnosis and the mitigation notes" | the inputs of `Postmortem`; its rule checks a section for each |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the on-call engineer does not acknowledge: `unanswered` (15 minutes), `declined` | `PageBackup` |
| the backup engineer does not either: `unanswered`, `declined` | `Escalate`, end `escalated` |
| "*false alarm* (close the incident)" | end `falseAlarm`, from `Decide` and `DecideUnaided` |
| "*rediagnose* (… the assistant tries again, at most twice)": `rediagnose` | loop to `Diagnose`, counted in `rediagnoses` against `maxRediagnoses` (2: three diagnoses in all) |
| a third `rediagnose` | refused: `Decide` asks again, leaving `mitigate` and `falseAlarm` (owner, `rediagnose-limit`) |
| the diagnosis lacks a part | `revise`; after three rounds `checkFailed`, to `DecideUnaided` |
| the assistant breaks down while diagnosing: `failed` | `DecideUnaided` (owner, `assistant-fails`) |
| the commander says the service is not back: `notBack` | loop to `Mitigate`, unbounded (owner, `commander-refuses`) |
| SEV2 or SEV3 without the engineer's confirmation | `Mitigate` asks again until the service is back |
| the engineer or the commander declines a form after the acknowledgement: `gaveUp` | `Escalate` (owner, `engineer-gives-up`) |
| the postmortem lacks a part (`revise`, `checkFailed`) or the assistant breaks down (`failed`) | `Close`: the incident is resolved, `postmortemStatus` stays `missing` |
| "The incident ends as resolved, false alarm, or escalated" | ends `resolved`, `falseAlarm`, `escalated`, and no other |

## Outside

| resource | how |
| --- | --- |
| monitoring | its alert is the parameter `alert`; no fake |
| the paging system | the forms of `PageOnCall` and `PageBackup`, addressed by role; delivery is the host's; no fake |
| the engineering manager's inbox | `escalation.md`; what the manager does next is out of scope ("the runbook stops there") |
| the broken service | the engineer acts on it outside the run and reports back in a form; no fake |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `alert`) | | |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`), `declined` (`PageOnCall`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `declined` (`PageBackup`) |
| engineer (whichever of the two acknowledged) | `Decide`, `DecideUnaided`, `Mitigate` | `rediagnose`, `mitigate`, `falseAlarm`, `recorded`, `confirmed` (`Mitigate`), `gaveUp` (`Decide`, `DecideUnaided`, `Mitigate`) |
| assistant | `Diagnose`, `Postmortem` | |
| incident commander | `ConfirmService` | `confirmed` (`ConfirmService`), `notBack`, `gaveUp` (`ConfirmService`) |
| engineering manager (out of run: `escalated`) | | |
| (check) | `Diagnose`, `Postmortem` | `diagnosed`, `drafted`, `revise`, `checkFailed` |
| (decision) | `CheckPostmortem` | `needed`, `notNeeded` |
| (clock) | `PageOnCall`, `PageBackup` | `unanswered` |
| (handler) | `Escalate` | `escalated` |
| (join) | `Close` | `resolved` |

## Goals

- "resolved" (`resolved`): `Close`; "confirmedBy names who confirmed the service is back": `Mitigate` (SEV2, SEV3), `ConfirmService` (SEV1).
- "postmortemStatus says whether the postmortem was drafted, missing or not needed" (`resolved`): `CheckPostmortem`, `Postmortem` (`postmortem.md`).
- "closed as a false alarm by the engineer" (`falseAlarm`): `Decide`, `DecideUnaided`.
- "escalated to the engineering manager, escalation.md says why" (`escalated`): `Escalate`, from `PageBackup`, `Decide`, `DecideUnaided`, `Mitigate`, `ConfirmService`.
- Actions: page (`PageOnCall`, `PageBackup`: the run); diagnose (`Diagnose`: assistant); decide (`Decide`: engineer); fix and record (`Mitigate`: engineer); confirm (`ConfirmService`: incident commander, or `Mitigate`: engineer); draft the postmortem (`Postmortem`: assistant).

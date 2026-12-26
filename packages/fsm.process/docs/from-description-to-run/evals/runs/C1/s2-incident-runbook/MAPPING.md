# MAPPING: Incident runbook (on-call)

Source: the incident runbook, five steps and a sentence on the ends. One process, `IncidentRunbook`: no per-item and no parallel work, so no child; no composite, as the states share their cells across the whole run. `q1` to `q4` are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | (start) parameter `alert` | the run's input |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` | a person's step with a 15-minute deadline |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's step with its own 15-minute deadline |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: a `write` of `escalation.md` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice with text |
| "The engineer records what they did." | `Mitigate` | a person's step, one round per visit |
| "For SEV1 the incident commander must confirm"; "for SEV2 and SEV3 the engineer's own confirmation is enough"; "SEV3 needs no postmortem" | `CheckSeverity` | (engine) a decision from data |
| "the incident commander must confirm the service is back" | `ConfirmService` | a person's step |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `DraftPostmortem` | agent work, checked, bounded |

## Required contents

| source | carried by |
| --- | --- |
| "the probable cause, the affected services, and a severity from SEV1 to SEV3" | `prompts/Diagnose.md` gives the file's shape; `Diagnose`'s `diagnosed` rule checks both sections filled, and one Severity line equal to `severity` |
| "from the alert, the diagnosis and the mitigation notes" | the inputs of `DraftPostmortem`; `prompts/DraftPostmortem.md` gives a section for each; its `resolved` rule checks the first two filled and every round's heading present with text under it |
| "they say why" | `Decide`'s field `reason`, kept in `rediagnosisReason`, an input of `Diagnose` |
| "records what they did" | `Mitigate`'s field `notes`, added to `mitigationNotes` under a heading per round (q2) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| no acknowledgement in 15 minutes | `expired`: `PageOnCall` to `PageBackup`, `PageBackup` to `Escalate` |
| a page is declined (q3) | `declined`: the same routes, at once |
| a late acknowledgement by the on-call engineer | not possible: the first page closes when the backup is paged ("instead") |
| "*false alarm* (close the incident)" | `falseAlarm` end |
| "*rediagnose* … at most twice" | `rediagnose` back to `Diagnose` (loop, bounded: 2 rediagnoses, 3 diagnoses in all) |
| a third rediagnose (q1) | `noneLeft` back to `Decide`; the message offers mitigate, also for a real problem still wrongly diagnosed, or false alarm |
| rediagnose without a reason | `reasonMissing` back to `Decide` (loop, unbounded: the engineer ends it) |
| blank notes | `Mitigate` asked again by the engine (`reask`; loop, unbounded: the engineer ends it) |
| `Decide`, `Mitigate` or `ConfirmService` declined (q4) | `declined` back to the same state, no deadline (loop, unbounded: the person ends it) |
| SEV2 or SEV3, the engineer says not back (q2) | `CheckSeverity` `notBack` to `Mitigate` (loop, unbounded: the engineer ends it) |
| SEV1, the commander says not back (q2) | `ConfirmService` `notBack` to `Mitigate`, their words in `commanderNote` (loop, unbounded: the commander ends it) |
| SEV1, whatever the engineer states | `sev1` to `ConfirmService`: the engineer's word never decides |
| an agent's output breaks its check | `revise` back to the same state (loop, bounded: 3 calls), then the `checkFailed` end |
| an agent cannot work | `failed` end |
| "The incident ends as resolved, false alarm, or escalated." | ends `resolved`, `falseAlarm`, `escalated`; `failed` and `checkFailed` are the engine's |

## Ends

| end | required on every route in |
| --- | --- |
| `resolved` | an engineer acknowledged; the diagnosis is complete; every round's notes are kept; the service is confirmed back, by the commander for SEV1, by the engineer for SEV2 and SEV3; `postmortem.md` for SEV1 and SEV2 (`DraftPostmortem`), none for SEV3 (`CheckSeverity`) |
| `falseAlarm` | an engineer acknowledged, read the diagnosis and chose it; no mitigation and no postmortem |
| `escalated` | neither engineer acknowledged; `escalation.md` is written; no diagnosis |
| `failed`, `checkFailed` | the assistant could not produce `diagnosis.md` or `postmortem.md`; what was recorded before is kept |

## Left out or read

| source | where, why |
| --- | --- |
| "they will fix it now" | the repair is out of scope of the run; `Mitigate` records it |
| what the engineering manager does | out of scope: "the runbook stops there"; no channel is named, so `escalation.md` is the handover |
| how a page is sent | no channel is named: the form of `PageOnCall` and `PageBackup` is the page |
| outside systems | none to fake: monitoring only starts the run, so there is no `fixtures/` |
| what SEV1, SEV2 and SEV3 mean | the source gives no criteria; the prompt says only that SEV1 is the most severe (assumed from its stricter confirmation) |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run) | (start) | the parameter `alert` |
| on-call engineer | `PageOnCall` | `acknowledged`, `declined` |
| backup engineer | `PageBackup` | `acknowledged`, `declined` |
| on-call engineer / backup engineer | `Decide`, `Mitigate` | `mitigate`, `falseAlarm`, `rediagnose`, `recorded`, `declined` |
| assistant | `Diagnose`, `DraftPostmortem` | `diagnosed`, `resolved` (`DraftPostmortem`) |
| incident commander | `ConfirmService` | `confirmed`, `notBack` (`ConfirmService`), `declined` |
| engineering manager (out of run: `escalated`) | `Escalate` | nothing |
| (clock) | `PageOnCall`, `PageBackup` | `expired` |
| (check) | `Decide`, `Diagnose`, `DraftPostmortem` | `noneLeft`, `reasonMissing`, `revise`, `checkFailed` |
| (decision) | `CheckSeverity` | `sev1`, `sev2`, `notBack` (`CheckSeverity`), `resolved` (`CheckSeverity`) |
| (handler) | `Escalate` | `escalated` |

## Goals

- "the service is confirmed back" (`resolved`): `ConfirmService` for SEV1, `Mitigate` with `CheckSeverity` for SEV2 and SEV3.
- "mitigationNotes holds every round" (`resolved`): `Mitigate`.
- "for SEV1 and SEV2 postmortem.md is drafted" (`resolved`): `DraftPostmortem`; its diagnosis comes from `Diagnose`.
- "the engineer who acknowledged closed the incident on its diagnosis" (`falseAlarm`): `PageOnCall` or `PageBackup` (who), `Diagnose`, `Decide`.
- "escalation.md hands the incident to the engineering manager" (`escalated`): `PageOnCall`, `PageBackup`, `Escalate`.
- the assistant's work failed (`failed`, `checkFailed`): `Diagnose`, `DraftPostmortem`.
- Action "page the backup engineer": the run, in `PageBackup`. Action "confirm the service is back": the incident commander, in `ConfirmService`.

## Departures (for RESULT.md)

- **Who may answer `Decide` and `Mitigate`.** The source wants the engineer who acknowledged. A table cannot address a form to an earlier answerer, so both forms are open to the two engineer roles and their message names the one who acknowledged (`acknowledgedBy`).
- **The 15 minutes** are the page form's own deadline, fixed in the chart, not a start parameter.
- **`rediagnose` stays in the form's list** after the second one, as a form keeps its schema: the message says none is left, and the answer is refused with `noneLeft`.

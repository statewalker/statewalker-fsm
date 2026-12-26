# MAPPING

One process, `IncidentRunbook`; the source is `source.md`. No child process: nothing runs per item or in parallel.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | the start of the run: the parameter `alert` holds the alert's text | start parameter |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `Paging/PageOnCall` | a person's approval with a deadline (15 minutes, the form closes `expired`) |
| "If nobody acknowledges in time, page the backup engineer instead" | `Paging/PageBackup`, entered on `PageOnCall`'s `unacknowledged` | a person's approval with its own 15-minute deadline |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate`: writes `escalation.md`, the note addressed to the manager | code (a table's write); the end `escalated` |
| "Diagnose. The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnosis/Diagnose` | agent work, checked, bounded |
| "Decide. The engineer who acknowledged reads the diagnosis and chooses one of" | `Diagnosis/Decide` | a person's choice with text; the form shows `diagnosis.md` |
| "Mitigate. The engineer records what they did." | `Mitigation/RecordMitigation` | a person's step, asked again until the notes are not blank |
| "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigation/WhoConfirms`, then `CommanderConfirms`, `EngineerConfirms` | a decision from `severity`; a person's approval; a person's choice |
| "Postmortem. For SEV1 and SEV2 [...] SEV3 needs no postmortem." | `PostmortemNeeded` | a decision from `severity` |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked, bounded |
| (engine) the postmortem's two states stay at the root: they share only `postmortemStatus` while `alert`, `severity`, `mitigationNotes` and `diagnosis.md` all come from outside, a group the validator refuses (D5) | `PostmortemNeeded`, `Postmortem` | no composite |
| (engine) where the three ways after the confirmation (drafted, not needed, draft failed) join: "The incident ends as resolved" | `Close` | code |
| (engine) phases: the two pages produce one `engineer`, whoever acknowledged; Diagnose and Decide share `whyWrong` and work on one `diagnosis.md`; the mitigation's states share `stillDown` and the notes | `Paging`, `Diagnosis`, `Mitigation` | composites |

## Required contents

| item | carried to its writer by | checked by |
| --- | --- | --- |
| `diagnosis.md`: "the probable cause" | `Diagnose`'s outcome and prompt: section `## Probable cause` | `Diagnose`'s rule `diagnosed` |
| "the affected services" | the same: section `## Affected services` | the same rule |
| "a severity from SEV1 to SEV3" | the same: the line `Severity: <level>`, and the variable `severity` (an enum) | the same rule: the line and the variable agree |
| `postmortem.md` "from the alert, the diagnosis and the mitigation notes" | `Postmortem`'s inputs (`alert`, `diagnosis.md`, `mitigationNotes`) and prompt: one section for each | `Postmortem`'s rule `drafted`: the three sections |
| "they say why" (rediagnose) | the form's field `whyWrong`, then the variable `whyWrong`, an input of `Diagnose` | `Decide`'s rule `reasonMissing` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| an engineer declines or rejects the page | `unacknowledged` at once, without waiting for the deadline: they did not acknowledge |
| "*mitigate* (they will fix it now)" | `Decide` `mitigate` to `Mitigation` |
| "*false alarm* (close the incident)" | `Decide` `falseAlarm`, the end `falseAlarm`; no mitigation, no postmortem |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` `rediagnose` back to `Diagnose` (loop, bounded: 2 rediagnoses, so 3 diagnoses in all; `rediagnoses` counts them against `constants.maxRediagnoses`) |
| a rediagnosis without a reason | `Decide` `reasonMissing`: the form again, saying a reason is needed (loop; the engineer may decline) |
| a third rediagnosis asked for: the source gives no route | `Decide` `noneLeft`: the form again, saying to mitigate or close a false alarm (loop; the engineer may decline) |
| the service is not back: the source gives no route | `CommanderConfirms` `notBack`, `EngineerConfirms` `notBack` back to `RecordMitigation`, its form showing the earlier notes and the commander's comment (loop, unbounded: a person drives it and may decline) |
| blank mitigation notes | `RecordMitigation` asked again by the engine (`reask`) with a message |
| the engineer or the incident commander declines `Decide`, `RecordMitigation`, `EngineerConfirms`, `CommanderConfirms` | `declined` to `Escalate`: the source's end handing the work on; `escalationCause` names which |
| a diagnosis missing a part, its file, or a returned variable | `Diagnose` `revise` back to itself; `checkFailed` on the third failed check (loop, bounded), the engine end `checkFailed` |
| the assistant fails on the diagnosis (the call breaks, or produces nothing at all) | the engine end `failed`: a failure of the run, not an outcome of the incident |
| a postmortem missing a part or its file | `Postmortem` `revise` back to itself; `checkFailed` on the third (loop, bounded), to `Close` |
| the assistant fails on the postmortem | `failed` to `Close`: the service is back, so the incident is resolved, `postmortemStatus` `notDrafted` |
| "The incident ends as resolved, false alarm, or escalated." | the ends `resolved` (needs the service confirmed back on every route in, a postmortem for SEV1 and SEV2 unless `notDrafted`), `falseAlarm` (needs the engineer's choice), `escalated` (needs `escalation.md`) |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run) | the start parameter `alert` | |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`) |
| on-call engineer / backup engineer: whoever acknowledged, named by the variable `engineer` | `Decide`, `RecordMitigation`, `EngineerConfirms` | `mitigate`, `falseAlarm`, `rediagnose`, `declined` (`Decide`), `recorded`, `declined` (`RecordMitigation`), `confirmed` (`EngineerConfirms`), `notBack` (`EngineerConfirms`), `declined` (`EngineerConfirms`) |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `drafted` |
| incident commander | `CommanderConfirms` | `confirmed` (`CommanderConfirms`), `notBack` (`CommanderConfirms`), `declined` (`CommanderConfirms`) |
| engineering manager | out of run (receives `escalation.md` at the end `escalated`) | |
| (clock) | `PageOnCall`, `PageBackup` | `unacknowledged` (or at once, on the engineer's refusal) |
| (check) | `Diagnose`, `Postmortem`, `Decide` | `revise`, `checkFailed`, `noneLeft`, `reasonMissing` |
| (decision) | `WhoConfirms`, `PostmortemNeeded`, `Close` | `byCommander`, `byEngineer`, `needed`, `notNeeded`, `resolved` |
| (handler) | `Escalate` | `escalated` |

## Goals

- `IncidentRunbook`, "Resolved: the service is confirmed back" (`resolved`): `Mitigation` (`CommanderConfirms` for SEV1, `EngineerConfirms` for SEV2 and SEV3); "postmortemStatus says whether postmortem.md was drafted" (`resolved`): `PostmortemNeeded`, `Postmortem`, `Close`.
- "False alarm: the engineer who acknowledged closed it" (`falseAlarm`): `PageOnCall` and `PageBackup` (who acknowledged), `Decide` (the choice).
- "Escalated: escalation.md hands it to the engineering manager with its cause" (`escalated`): `Escalate`, after nobody acknowledged or a decline.
- The run failed, the incident left without a diagnosis (`checkFailed`, `failed`): `Diagnose`.
- `Paging`, "engineer names who acknowledged the page", "both pages closed without an acknowledgement": `PageOnCall`, `PageBackup`.
- `Diagnosis`, "diagnosis.md and severity hold the diagnosis the engineer decided on": `Diagnose` (both), `Decide` (the choice); "escalationCause says why when the engineer declined to decide": `Decide`.
- `Mitigation`, "mitigationNotes says what the engineer did": `RecordMitigation`; "the service is confirmed back": `WhoConfirms`, `CommanderConfirms`, `EngineerConfirms`; "escalationCause says why when a person declined": those three forms.
- Actions the source assigns: "page the backup engineer instead": `PageBackup` (the form is the page); "escalated to the engineering manager": `Escalate`; "writes `diagnosis.md`", "drafts `postmortem.md`": the assistant in `Diagnose`, `Postmortem`; "records what they did": the engineer in `RecordMitigation`.

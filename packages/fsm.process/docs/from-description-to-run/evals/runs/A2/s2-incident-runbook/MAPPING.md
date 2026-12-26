# MAPPING: incident runbook (on-call)

Source: `s2-incident-runbook/source.md`. One process, `Incident`; no children, no fixtures.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | what starts the run |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` | a person's step with a wait (`after` `15m`: `expired`) |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's step with a wait (`after` `15m`: `expired`) |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | a composed file, `escalation.md`: what would be sent to the manager; the end `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work, its table checking the three parts; bounded (`rounds`, `checkFailed`) |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice: `mitigate`, `falseAlarm`, `rediagnose` |
| "The engineer records what they did." and "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate` | a person's form: `notes`, and `serviceBack` for SEV2 and SEV3 |
| "For SEV1 the incident commander must confirm the service is back" | `ConfirmBack` | a person's approval |
| "For SEV1 and SEV2 … SEV3 needs no postmortem." | `PostmortemRoute` | a decision from data (`severity`) |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked; bounded (`rounds`, `checkFailed`) |
| (engine) serves "The incident ends as resolved": the service is back, the draft could not be made | `MissingPostmortem` | a decision with one branch: `postmortem` = missing |
| "The incident ends as resolved, false alarm, or escalated." | the ends `resolved`, `falseAlarm`, `escalated` | ends |

## Required contents

| item | carried by |
| --- | --- |
| "the probable cause" | `prompts/Diagnose.md`; checked: `## Probable cause` in `diagnosis.md` |
| "the affected services" | `prompts/Diagnose.md`; checked: `## Affected services`, each of `affectedServices` named in the file |
| "a severity from SEV1 to SEV3" | `prompts/Diagnose.md`; checked: `severity` in the enum and in the file |
| postmortem "from the alert, the diagnosis and the mitigation notes" | `prompts/Postmortem.md` and the inputs `alert`, `diagnosis.md`, `mitigationNotes`; checked: `## Alert`, `## Diagnosis`, `## Mitigation` |
| "they say why" | the field `why` of `Decide`, required by the rule of `rediagnose`, kept in `objection` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "If nobody acknowledges in time" (on-call) | `expired`, or a refusal `declined`: `PageOnCall` to `PageBackup` |
| "if the backup does not acknowledge within 15 minutes either" | `expired`, or `declined`: `PageBackup` to `Escalate` |
| "*rediagnose* … the assistant tries again, at most twice" | `rediagnose` back to `Diagnose`, counted in `rediagnoses` against `maxRediagnoses` (default 2: three diagnoses in all) |
| a third `rediagnose` (owner: the other two choices remain) | `noneLeft` back to `Decide`, saying why |
| `rediagnose` without a reason; SEV2 or SEV3 notes without `serviceBack`; blank notes | asked again by the engine (`reask`) |
| the diagnosis lacks a part | `revise` back to `Diagnose`; `checkFailed` after three calls: `Escalate` (owner) |
| the assistant fails to diagnose (`failed`) | `Escalate` (owner) |
| the commander says the service is not back (owner) | `notBack` to `Mitigate`, then `ConfirmBack` again |
| the engineer or the commander declines after the acknowledgement (owner) | `handedOver` to `Escalate` |
| the postmortem lacks a part; fails its check three times; the assistant fails | `revise`; `checkFailed`, `failed` to `MissingPostmortem`, then `resolved` |

"SEV3" is the source's only case without a postmortem; no two sentences of the source decide one case differently.

## Outside resources

| resource | in the process |
| --- | --- |
| monitoring | the start parameter `alert`; no fake |
| the pager | the forms of `PageOnCall` and `PageBackup` |
| the engineering manager's channel | `escalation.md`, for a person to send; no fake |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `Incident`) | | |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`), `declined` (`PageOnCall`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `declined` (`PageBackup`) |
| on-call engineer / backup engineer (whoever acknowledged) | `Decide`, `Mitigate` | `mitigate`, `falseAlarm`, `rediagnose`, `handedOver` (`Decide`, `Mitigate`), `recorded`, `confirmed` (`Mitigate`) |
| assistant | `Diagnose`, `Postmortem` | |
| incident commander | `ConfirmBack` | `confirmed` (`ConfirmBack`), `notBack`, `handedOver` (`ConfirmBack`) |
| engineering manager (out of run: `escalated`) | | |
| (check) | `Diagnose`, `Decide`, `Postmortem` | `diagnosed`, `revise`, `checkFailed`, `noneLeft`, `resolved` (`Postmortem`) |
| (decision) | `PostmortemRoute` | `due`, `resolved` (`PostmortemRoute`) |
| (handler) | `Escalate`, `MissingPostmortem` | `escalated`, `resolved` (`MissingPostmortem`) |
| (clock) | `PageOnCall`, `PageBackup` | `expired` |

## Goals

- `Incident`, "resolved, with the service confirmed back" (`resolved`): `Mitigate` (SEV2, SEV3: the engineer), `ConfirmBack` (SEV1: the commander).
- `Incident`, "postmortem saying whether postmortem.md was drafted" (`resolved`): `Postmortem` (drafted), `PostmortemRoute` (not needed), `MissingPostmortem` (missing).
- `Incident`, "a false alarm" (`falseAlarm`): `Decide`.
- `Incident`, "escalated to the engineering manager with escalation.md" (`escalated`): `Escalate`, entered after `PageOnCall` and `PageBackup` went unanswered, or from `Diagnose`, `Decide`, `Mitigate`, `ConfirmBack`.
- Action "page": `PageOnCall`, `PageBackup` (their forms). Action "writes `diagnosis.md`": `Diagnose`, assistant. Action "records what they did": `Mitigate`, the engineer. Action "drafts `postmortem.md`": `Postmortem`, assistant. Action "escalated": `Escalate`, handler.

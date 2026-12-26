# MAPPING

One process, `IncidentResponse`, with two composites: `RespondPaging` and `RespondMitigation`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | `IncidentResponse/PageOnCall` (the run's start; the alert is the run's input `alert`) | a wait, outside the run |
| "**Page the on-call engineer.**" | `IncidentResponse/PageOnCall` | agent work, checked, bounded |
| "They must acknowledge within 15 minutes." | `IncidentResponse/AcknowledgeOnCall` | a person's step with a deadline |
| "If nobody acknowledges in time" / "page the backup engineer instead" | `IncidentResponse/PageBackup` | agent work, checked, bounded |
| "if the backup does not acknowledge within 15 minutes either" | `IncidentResponse/AcknowledgeBackup` | a person's step with a deadline |
| "the incident is escalated to the engineering manager" | `IncidentResponse/Escalate` | agent work, checked, bounded |
| "**Diagnose.** The assistant (an AI agent) reads the alert" and "writes `diagnosis.md`" with "the probable cause, the affected services, and a severity from SEV1 to SEV3" | `IncidentResponse/Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis" and "chooses one of: *mitigate* (they will fix it now), *false alarm* (close the incident), or *rediagnose*" | `IncidentResponse/Decide` | a person's choice with text |
| "**Mitigate.** The engineer records what they did." | `IncidentResponse/Mitigate` | a person's step |
| "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `IncidentResponse/RouteConfirmation` | a decision from data |
| "the incident commander must confirm the service is back" | `IncidentResponse/ConfirmByCommander` | a person's decision |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `IncidentResponse/ConfirmByEngineer` | a person's decision |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md`" / "SEV3 needs no postmortem." | `IncidentResponse/RoutePostmortem` | a decision from data |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `IncidentResponse/DraftPostmortem` | agent work, checked, bounded |
| (engine) paging, "They must acknowledge within 15 minutes." | `IncidentResponse/RespondPaging` | a group: both pages and both acknowledgements |
| (engine) "the incident commander must confirm the service is back" | `IncidentResponse/RespondMitigation` | a group: mitigation and confirmation |
| (engine) the whole runbook | `IncidentResponse/IncidentResponse` | the root |

## Moved, left out, done when, otherwise

| row | route |
| --- | --- |
| "monitoring raises an alert": moved out of the run | the run never calls monitoring; the alert is handed to it at start |
| the engineering manager's own work: out of scope | "the runbook stops there"; `Escalate` sends the message and asks nothing of them |
| done when the page is sent | `PageOnCall` (`onCallPaged`), `PageBackup` (`backupPaged`): the output says the tool accepted it |
| done when an engineer acknowledged | `AcknowledgeOnCall`, `AcknowledgeBackup` (`acknowledged`, sets `acknowledgedBy`) |
| done when `diagnosis.md` is complete | `Diagnose` (`diagnosed`): three headings, and the severity output matches the file |
| done when `postmortem.md` is drafted | `DraftPostmortem` (`resolved`): headings Alert, Diagnosis, Mitigation |
| otherwise: no acknowledgement in 15 minutes | `unacknowledged`: `AcknowledgeOnCall` to `PageBackup`, `AcknowledgeBackup` to `Escalate` |
| otherwise: a paged engineer declines | `declined`: same routes, at once |
| otherwise: rediagnose after two | the answer is refused and `Decide` is asked again |
| otherwise: the engineer or the commander declines later | `declined` from `Decide`, `Mitigate`, `ConfirmByCommander`, `ConfirmByEngineer` to `Escalate` |
| otherwise: the service is not back | `serviceNotBack` back to `Mitigate` |
| otherwise: an agent's work fails its check | `revise`; the third time, the `checkFailed` end |
| otherwise: an agent fails or runs out of time | `failed`, `timedOut` ends |
| conflicts in the source | none found |

## Ends

| end | what the source requires on every route in |
| --- | --- |
| `escalated` | the engineering manager was told: every route in is through `Escalate` (`escalated`) |
| `falseAlarm` | the engineer who acknowledged chose it: `Decide` (`falseAlarm`) |
| `resolved` | the service confirmed back (commander for SEV1, engineer for SEV2 and SEV3), and `postmortem.md` for SEV1 and SEV2: `RoutePostmortem` (`resolved`), `DraftPostmortem` (`resolved`) |
| `checkFailed` | (engine) an agent's output failed its check three times |
| `failed` | (engine) an agent's work failed |
| `timedOut` | (engine) an agent's work ran out of time |

## Loops

| loop | bound |
| --- | --- |
| `Decide` `rediagnosisAsked` back to `Diagnose` | `maxRediagnoses` = 2 (three diagnoses) |
| `PageOnCall`, `PageBackup`, `Escalate` `revise` to itself | 3 attempts, then `checkFailed` |
| `Diagnose`, `DraftPostmortem` `revise` to itself | 3 attempts, then `checkFailed` |
| `ConfirmByCommander`, `ConfirmByEngineer` `serviceNotBack` to `Mitigate` | unbounded: it ends when the service is confirmed, or someone declines |

## Outside resources

| resource | fake |
| --- | --- |
| monitoring (the alert) | a folder holding one sample alert file, given to the run at start (specified, not built) |
| paging tool (parameter `pagingTool`) | a script standing in for the tool that logs recipient and message (specified, not built) |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `IncidentResponse`) | — | — |
| pager | `PageOnCall`, `PageBackup`, `Escalate` | `onCallPaged`, `backupPaged`, `escalated` |
| on-call engineer / backup engineer | `AcknowledgeOnCall`, `AcknowledgeBackup`, `Decide`, `Mitigate`, `ConfirmByEngineer` | `acknowledged`, `declined` (`AcknowledgeOnCall`), `declined` (`AcknowledgeBackup`), `rediagnosisAsked`, `mitigationChosen`, `falseAlarm`, `declined` (`Decide`), `mitigationRecorded`, `declined` (`Mitigate`), `serviceConfirmed` (`ConfirmByEngineer`), `serviceNotBack` (`ConfirmByEngineer`), `declined` (`ConfirmByEngineer`) |
| assistant | `Diagnose`, `DraftPostmortem` | `diagnosed`, `resolved` (`DraftPostmortem`) |
| incident commander | `ConfirmByCommander` | `serviceConfirmed` (`ConfirmByCommander`), `serviceNotBack` (`ConfirmByCommander`), `declined` (`ConfirmByCommander`) |
| engineering manager (out of run) | — | — |
| (check, decision, clock) | `PageOnCall`, `PageBackup`, `Diagnose`, `DraftPostmortem`, `Escalate`, `RouteConfirmation`, `RoutePostmortem`, `AcknowledgeOnCall`, `AcknowledgeBackup` | `revise`, `checkFailed`, `timedOut`, `unacknowledged`, `commanderNeeded`, `engineerSuffices`, `postmortemDue`, `resolved` (`RoutePostmortem`) |
| (handler, join) | `PageOnCall`, `PageBackup`, `Diagnose`, `DraftPostmortem`, `Escalate` | `failed` |

## Goals

- `IncidentResponse`, "ended as resolved": `RoutePostmortem` (SEV3) and `DraftPostmortem` (SEV1, SEV2), end `resolved`.
- `IncidentResponse`, "ended as false alarm": `Decide`, end `falseAlarm`.
- `IncidentResponse`, "ended as escalated": `Escalate`, end `escalated`.
- `IncidentResponse`, engine ends: `checkFailed`, `failed`, `timedOut`, from the agent states `PageOnCall`, `PageBackup`, `Diagnose`, `DraftPostmortem`, `Escalate`.
- `RespondPaging`, "an engineer has acknowledged the page": `AcknowledgeOnCall` or `AcknowledgeBackup`.
- `RespondPaging`, "else neither engineer did": `AcknowledgeBackup` (`unacknowledged`, `declined`), on to `Escalate`.
- `RespondMitigation`, "the service is confirmed back, by the incident commander for SEV1": `RouteConfirmation`, `ConfirmByCommander`.
- `RespondMitigation`, "by the engineer for SEV2 and SEV3": `RouteConfirmation`, `ConfirmByEngineer`.

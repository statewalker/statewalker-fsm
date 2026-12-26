# MAPPING

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | `IncidentResponse/PageOnCall` | a wait (the start: the alert is an input of the run) |
| "Page the on-call engineer." | `IncidentResponse/PageOnCall` | agent work (runs the paging command), checked, bounded |
| "They must acknowledge within 15 minutes." | `IncidentResponse/AcknowledgeOnCall` | a wait with a deadline (`ackWindowMs`) |
| "If nobody acknowledges in time" ... "page the backup engineer instead" | `IncidentResponse/PageBackup` | agent work, checked, bounded |
| "if the backup does not acknowledge within 15 minutes either" | `IncidentResponse/AcknowledgeBackup` | a wait with a deadline |
| "the incident is escalated to the engineering manager" | `IncidentResponse/Escalate` | agent work (pages the manager, awaits nothing) |
| "reads the alert and writes `diagnosis.md`" | `IncidentResponse/Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis" and "chooses one of: \*mitigate\* (they will fix it now), \*false alarm\* (close the incident), or \*rediagnose\*" | `IncidentResponse/Decide` | a person's decision; the handler writes `diagnosis.md` for them to read |
| "The engineer records what they did." | `IncidentResponse/Mitigate` | a person's step |
| "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `IncidentResponse/RouteBySeverity` | a decision from data |
| "the incident commander must confirm the service is back" | `IncidentResponse/ConfirmService` | a person's step (SEV1) |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md`" | `IncidentResponse/Postmortem` | agent work, checked, bounded |
| (engine) writes "`postmortem.md`" from the drafted sections | `IncidentResponse/IncidentResponsePostmortemFile` | a handler step |
| (engine) the root that holds the runbook "Incident runbook (on-call)" | `IncidentResponse/IncidentResponse` | the process |

## Moved, otherwise, ends, loops, outside

| row | route |
| --- | --- |
| "the engineer's own confirmation is enough" (moved into the mitigation form) | `Mitigate` `mitigated` requires `serviceBack` true for SEV2 and SEV3; there is no separate state |
| "SEV3 needs no postmortem." | `RouteBySeverity` `resolved` ends the run; `critical` goes to `ConfirmService`, `major` to `Postmortem` |
| "the runbook stops there" | `Escalate` `escalated` goes to the end `escalated`; nothing waits for the manager |
| out of scope: what the engineering manager does after escalation | the runbook stops at the escalation |
| out of scope: how monitoring raises the alert | the alert is handed to the run at start |
| page does not go out (`PageOnCall`, `PageBackup`) | `notSent` retries; the third failure is `unreached`, to `PageBackup` or `Escalate` (counts as not acknowledged) |
| page to the manager does not go out (`Escalate`) | `notSent` retries; the third failure is `failed` |
| no acknowledgement in time | `expired`: on-call to `PageBackup`, backup to `Escalate` |
| a paged engineer says no | `declined` (`AcknowledgeOnCall`) to `PageBackup`; `declined` (`AcknowledgeBackup`) to `Escalate` |
| the engineer steps back later | `declined` from `Decide` or `Mitigate` to `Escalate` |
| the commander does not confirm | `sendBack` or `declined` (`ConfirmService`) back to `Mitigate`, with `commanderComment` |
| "\*rediagnose\* (the diagnosis is wrong; they say why and the assistant tries again", "at most twice" | `Decide` `rediagnose` to `Diagnose`, `rediagnoseReason` set; loop bounded by `maxRediagnoses` = 2, after which only `mitigate` or `falseAlarm` are accepted |
| an unusable page report, diagnosis or postmortem | `revise` repeats `PageOnCall`, `PageBackup`, `Escalate`, `Diagnose` or `Postmortem`; the third failing report is `checkFailed` (loops, bound 3) |
| page retries (loops) | `PageOnCall` `notSent`, `PageBackup` `notSent`, `Escalate` `notSent`: bound 3 tries each |
| commander sends back (loop) | `ConfirmService` to `Mitigate`: unbounded, a person decides each time |
| the work fails or runs out of time | `failed`, `timedOut` |
| end `resolved` | requires mitigation notes, the service confirmed back (commander for SEV1, engineer for SEV2 and SEV3) and `postmortem.md` for SEV1 and SEV2 |
| end `falseAlarm` ("\*false alarm\* (close the incident)") | requires `decision` falseAlarm, chosen in `Decide` by the engineer who acknowledged |
| end `escalated` | requires the manager's page sent, `status` `escalated`, `escalatedTo` the engineering manager |
| outside: paging | fake `fixtures/bin/page` (variants `fixtures/bin/page-all-down`, `fixtures/bin/page-engineers-down`) |
| outside: monitoring | the `alert` input of the run; no call to monitoring |
| conflicts in the source | none found, so no order had to be chosen |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: IncidentResponse), out of run | | |
| pager | `PageOnCall`, `PageBackup`, `Escalate` | |
| on-call engineer / backup engineer | `AcknowledgeOnCall`, `AcknowledgeBackup`, `Decide`, `Mitigate` | `acknowledged`, `declined` (`AcknowledgeOnCall`), `declined` (`AcknowledgeBackup`), `declined` (`Decide`), `declined` (`Mitigate`), `rediagnose`, `mitigate`, `falseAlarm`, `mitigated` |
| assistant | `Diagnose`, `Postmortem` | |
| incident commander | `ConfirmService` | `confirmed`, `sendBack`, `declined` (`ConfirmService`) |
| engineering manager, out of run | | |
| (check, decision, clock) | `RouteBySeverity` | `sent`, `unreached`, `notSent`, `revise`, `checkFailed`, `diagnosed`, `drafted`, `escalated`, `critical`, `major`, `resolved` (`RouteBySeverity`), `expired`, `timedOut`, `failed` (`Escalate`) |
| (handler, join) | `IncidentResponsePostmortemFile` | `failed` (`PageOnCall`), `failed` (`PageBackup`), `failed` (`Diagnose`), `failed` (`Postmortem`), `resolved` (`IncidentResponsePostmortemFile`) |

## Goals

- `IncidentResponse`'s outcome "the incident is resolved": `RouteBySeverity` (SEV3) or `IncidentResponsePostmortemFile` (SEV1, SEV2) reaches `resolved`.
- "closed as a false alarm": `Decide` reaches `falseAlarm`.
- "escalated to the engineering manager": `Escalate` reaches `escalated`.
- Engine ends, where the outcome is not reached: `checkFailed` (a report, diagnosis or postmortem failed its check three times), `failed` (the work failed, or the manager could not be paged), `timedOut` (the work ran out of time).

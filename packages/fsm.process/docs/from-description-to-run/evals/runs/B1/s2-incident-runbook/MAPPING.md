# MAPPING

The source maps to one process, `Incident/Incident`: no work per item and nothing in parallel, so no child. Quotes are the source's words.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | (start) parameter `alert` | the run's input; monitoring starts the run |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `Incident/PageOnCall` | a person's step with a 15-minute deadline (the form's `deadline`) |
| "If nobody acknowledges in time, page the backup engineer instead" | `Incident/PageBackup` | a person's step with its own 15-minute deadline |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Incident/Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Incident/Decide` | a person's choice with text; the form shows `diagnosis.md`, the severity and the alert |
| "The engineer records what they did." | `Incident/Mitigate` | a person's step (the fix is made outside the run, its record is the answer) |
| "For SEV1 the incident commander must confirm ...; for SEV2 and SEV3 the engineer's own confirmation is enough" | `Incident/Confirmer` | a decision from data (`severity`) |
| "For SEV1 the incident commander must confirm the service is back" | `Incident/CommanderConfirm` | a person's confirmation |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Incident/EngineerConfirm` | a person's confirmation |
| "For SEV1 and SEV2, the assistant drafts ... SEV3 needs no postmortem." | `Incident/PostmortemNeed` | a decision from data (`severity`) |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Incident/Postmortem` | agent work, checked, bounded |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Incident/Escalate` | code: writes `escalation.md`, what the manager is handed |
| (engine) "The incident ends as resolved" | `Incident/Close` | a pass-through: the ways into the resolved end meet here |

## Required contents

| item | carried by |
| --- | --- |
| `diagnosis.md`: "the probable cause" | `Diagnose`'s outcome and prompt, section `## Probable cause`; the rule `diagnosed` needs text in it |
| `diagnosis.md`: "the affected services" | same, section `## Affected services` |
| `diagnosis.md`: "a severity from SEV1 to SEV3" | same, section `## Severity`; also the variable `severity` (an enum), which the rule compares with the section and the later decisions read |
| `postmortem.md` "from the alert, the diagnosis and the mitigation notes" | `Postmortem`'s inputs (`alert`, `diagnosis.md`, `mitigationNotes`) and prompt, one section each; the rule `drafted` needs text in each |
| "they say why" (rediagnose) | the `why` field of `Decide`'s form; kept in `corrections`, which `Diagnose` reads |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| nobody acknowledges within 15 minutes | `PageOnCall` `unanswered` to `PageBackup`; `PageBackup` `unanswered` to `Escalate` |
| an engineer declines the page (reject, or the form's decline) | they did not acknowledge: `declined` goes where `unanswered` goes, without waiting for the deadline |
| "*mitigate* (they will fix it now)" | `Decide` `mitigate` to `Mitigate` |
| "*false alarm* (close the incident)" | `Decide` `falseAlarm` to the `falseAlarm` end at once: no mitigation, no postmortem |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again" | `Decide` `rediagnose` to `Diagnose` (loop), the reason added to `corrections`; a blank reason is asked again (`reask`) |
| "at most twice" | parameter `maxRediagnoses` (default 2): three diagnoses in all; a third request is refused, `noneLeft` back to `Decide` with the note why |
| the service is not back ("must confirm the service is back") | `CommanderConfirm` or `EngineerConfirm` `notBack` to `Mitigate`, with what is still wrong; the notes reopen pre-filled (loop, unbounded: the source sets no bound, and any of these forms can be declined) |
| a blank record of the mitigation | `Mitigate` asks again (`reask`, unbounded: the engineer may decline) |
| a responder or the commander declines `Decide`, `Mitigate`, `CommanderConfirm` or `EngineerConfirm` | `withdrawn` to `Escalate`: of the source's ends, the one handing the work on |
| the diagnosis lacks a section, or names another severity than it returns | `Diagnose` `revise` (loop, bounded); on the third failed check `checkFailed` to `Escalate` |
| the assistant cannot diagnose (`failed`) | `Escalate`: the incident is live and the source names three ends only |
| the postmortem lacks a section | `Postmortem` `revise` (loop, bounded); on the third failed check `checkFailed` to `Close` |
| the assistant cannot draft the postmortem (`failed`) | `Close`: the service is back; `postmortemStatus` stays `due` |
| "SEV3 needs no postmortem" | `PostmortemNeed` `notNeeded` to `Close`; `needed` (SEV1, SEV2) to `Postmortem` |

A rediagnosis may change the severity: the latest one decides. No two sentences of the source decide one case differently.

## Left out, and outside

| sentence or thing | where and why |
| --- | --- |
| how the page reaches a phone, how the manager gets `escalation.md` | out of scope: the host delivers open forms and output files; the source names no paging tool |
| the monitoring system | outside; it gives only the alert's text, the start parameter `alert` (no fake) |
| "the runbook stops there" | nothing follows `Escalate`; the engineering manager acts out of the run |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `Incident`) | none | none: its input is `alert` |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`), `declined` (`PageOnCall`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `declined` (`PageBackup`) |
| engineer who acknowledged (on-call engineer / backup engineer) | `Decide`, `Mitigate`, `EngineerConfirm` | `mitigate`, `falseAlarm`, `rediagnose`, `withdrawn` (`Decide`), `recorded`, `withdrawn` (`Mitigate`), `confirmed` (`EngineerConfirm`), `notBack` (`EngineerConfirm`), `withdrawn` (`EngineerConfirm`) |
| incident commander | `CommanderConfirm` | `confirmed` (`CommanderConfirm`), `notBack` (`CommanderConfirm`), `withdrawn` (`CommanderConfirm`) |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `drafted` |
| engineering manager (out of run: `escalated`) | `Escalate` | none: receives `escalation.md` |
| (clock) | `PageOnCall`, `PageBackup` | `unanswered` |
| (check) | `Diagnose`, `Postmortem`, `Decide` | `revise`, `checkFailed`, `noneLeft` |
| (decision) | `Confirmer`, `PostmortemNeed` | `commander`, `engineer`, `needed`, `notNeeded` |
| (handler) | `Close`, `Escalate` | `resolved`, `escalated` |

## Goals

- Resolved (`resolved`): "the service is confirmed back": `CommanderConfirm` for SEV1, `EngineerConfirm` for SEV2 and SEV3; "postmortemStatus says whether postmortem.md is drafted, due or not needed": `PostmortemNeed` (`due`, `notNeeded`), `Postmortem` (`drafted`). `Close` sends the end.
- False alarm (`falseAlarm`): "the engineer closed it on the diagnosis": `Diagnose` (the diagnosis), `Decide` (the choice).
- Escalated (`escalated`): "escalation.md hands it to the engineering manager with its cause": `Escalate` writes it; the cause comes from `PageBackup`, `Decide`, `Mitigate`, `CommanderConfirm`, `EngineerConfirm`, or from `Diagnose`'s failure.
- The actions the source assigns: page (`PageOnCall`, `PageBackup`: the process asks the on-call engineer, then the backup engineer), diagnose (`Diagnose`: assistant), decide (`Decide`: the engineer who acknowledged), fix and record (`Mitigate`: the same engineer), confirm (`CommanderConfirm`: incident commander; `EngineerConfirm`: the same engineer), draft the postmortem (`Postmortem`: assistant).
- `PageOnCall` and `PageBackup` give `responder`, which the later forms name.

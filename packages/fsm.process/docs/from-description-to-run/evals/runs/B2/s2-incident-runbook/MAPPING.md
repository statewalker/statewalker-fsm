# MAPPING: Incident

Source: `source.md`, "Incident runbook (on-call)". One process, `Incident`, no children, no composite: the diagnosis, its severity and the mitigation notes are read across the phases, so they sit in the root's cells and a group would hide nothing.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | (start) | the start parameter `alert`, the alert's text |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` | a person's step with a deadline (the form's `deadline`, `15m`, a literal: `RESULT.md`, Departures) |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's step with a deadline, the same `15m` |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: a table `write` of `escalation.md`, the hand-over; sending it is the caller's |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, or rediagnose" | `Decide` | a person's choice with text; the form shows `diagnosis.md` |
| "The engineer records what they did" ("they will fix it now") | `Mitigate` | a person's step: they fix it outside the run and record it, re-asked while blank |
| "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough" | `RouteConfirmation` | a decision on `severity` |
| "the incident commander must confirm the service is back" | `ConfirmAsCommander` | a person's approval |
| "the engineer's own confirmation is enough" | `ConfirmAsEngineer` | a person's approval |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md`"; "SEV3 needs no postmortem" | `RoutePostmortem` | a decision on `severity` |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked, bounded |
| (engine) "The incident ends as resolved": one leaf where the routes with, without and lacking a postmortem meet | `Resolve` | code (a pass-through) |

## Required contents

| content | carried by |
| --- | --- |
| `diagnosis.md`: "the probable cause" | the prompt of `Diagnose` (section Probable cause); its rule refuses an empty section |
| `diagnosis.md`: "the affected services" | the prompt (section Affected services) and `services`; the rule wants at least one, each in the file |
| `diagnosis.md`: "a severity from SEV1 to SEV3" | the prompt (section Severity) and `severity`, an enum; the rule wants the same word in the file |
| "they say why" | `Decide`'s field `why`, added to `corrections`, which `Diagnose`'s prompt reads |
| `postmortem.md`: "from the alert, the diagnosis and the mitigation notes" | inputs `alert`, `diagnosis.md`, `mitigationNotes`; the prompt asks one section each; the rule refuses an empty one |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| "If nobody acknowledges in time" (on-call) | `unacknowledged` to `PageBackup`; `declined` goes there too: they did not acknowledge |
| nobody acknowledges (backup) | `unacknowledged`, `declined` to `Escalate`, end `escalated`; the expiry of both pages is run by `checks/page-timeout/run.sh` |
| "*mitigate*" | `mitigate` to `Mitigate` |
| "*false alarm* (close the incident)" | `falseAlarm`, an end; no state after it |
| "*rediagnose* ... the assistant tries again, at most twice" | `rediagnose` back to `Diagnose` (loop, bounded: two rediagnoses, three diagnoses in all; `constants.maxRediagnoses`, counted by `corrections`) |
| a third rediagnosis asked | `noneLeft` back to `Decide`, the form saying none is left: mitigate and false alarm remain |
| "they say why", but no reason given | `unexplained` back to `Decide` (loop, unbounded: the engineer may decline) |
| the service is not back ("must confirm the service is back" has no otherwise) | `notBack` back to `Mitigate` with the comment, the earlier notes filled in (loop through a person, unbounded) |
| blank mitigation notes | re-asked by the engine (`reask`) |
| a person declines a later form (`Decide`, `Mitigate`, either confirmation) | `declined` to `Escalate`, end `escalated`: the source's end that hands the work on; `escalationReason` says who and why |
| `diagnosis.md` breaks its shape | `revise` back to `Diagnose`; `checkFailed` on the third, an end (the source names no end for it) |
| the assistant fails while diagnosing | `failed`, an end |
| `postmortem.md` breaks its shape, or the assistant fails while drafting it | `revise` back to `Postmortem`; `checkFailed` or `failed` to `Resolve`: the service is back, so the end is `resolved` with `postmortem` "not drafted" |
| "The incident ends as resolved, false alarm, or escalated" | ends `resolved`, `falseAlarm`, `escalated` |

No two sentences of the source decide one case differently.

## Outside resources

| resource | how |
| --- | --- |
| monitoring | starts the run with `alert`; nothing is read back from it, so no fake |
| the paging service | the page is the form of `PageOnCall` and `PageBackup`, addressed to the role; the host delivers it |
| the systems the engineer repairs | the engineer acts there and records it in `Mitigate`; no agent touches them, no fake |
| the engineering manager's channel | `escalation.md` is what would be sent |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `Incident`) | none | none: it gives `alert` |
| on-call engineer / backup engineer | `PageOnCall`, `PageBackup`, `Decide`, `Mitigate`, `ConfirmAsEngineer` | `acknowledged`, `declined`, `mitigate`, `falseAlarm`, `rediagnose`, `mitigated`, `serviceBack` (`ConfirmAsEngineer`), `notBack` (`ConfirmAsEngineer`) |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `drafted` |
| incident commander | `ConfirmAsCommander` | `serviceBack` (`ConfirmAsCommander`), `notBack` (`ConfirmAsCommander`), `declined` (`ConfirmAsCommander`) |
| engineering manager | out of run (end `escalated`) | none: they get `escalation.md` |
| (clock) | `PageOnCall`, `PageBackup` | `unacknowledged` |
| (check) | `Diagnose`, `Postmortem`, `Decide` | `revise`, `checkFailed`, `noneLeft`, `unexplained` |
| (decision) | `RouteConfirmation`, `RoutePostmortem` | `commanderConfirms`, `engineerConfirms`, `due`, `notDue` |
| (handler) | `Resolve`, `Escalate` | `resolved`, `escalated` |

## Goals

- "resolved, the service confirmed back" (`resolved`): `ConfirmAsCommander` for SEV1, `ConfirmAsEngineer` for SEV2 and SEV3, chosen by `RouteConfirmation`, after `Mitigate`; closed by `Resolve`.
- "`postmortem` says whether `postmortem.md` is drafted, not needed or could not be drafted" (`resolved`): `RoutePostmortem`, `Postmortem`.
- "closed as a false alarm by the engineer" (`falseAlarm`): `Decide`.
- "escalated to the engineering manager, `escalation.md` saying why" (`escalated`): `PageBackup` or the declined form gives the reason, `Escalate` writes the file.
- "the assistant could not deliver a usable diagnosis" (`checkFailed`, `failed`): `Diagnose`.
- "the engineer who acknowledged" decides, mitigates and confirms: `PageOnCall` and `PageBackup` set `engineer`; the forms of `Decide`, `Mitigate` and `ConfirmAsEngineer` name it.
- "the assistant tries again": `Diagnose`, from `corrections` and the diagnosis sent back.

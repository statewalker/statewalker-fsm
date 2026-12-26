# MAPPING: incident runbook

Source: `source.md`, "Incident runbook (on-call)". One process, `IncidentRunbook`. Readings marked q1 to q4 are the owner's answers.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | the run's input |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `IncidentRunbook/PageOnCall` | a person's step with a deadline (`ackWindowMs`, default 15 minutes) |
| (engine) each page's 15 minutes start with that page | `StartOnCallWindow`, `StartBackupWindow` | decisions setting `ackDeadline`, which the page's timer reads |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's step with its own deadline of the same length |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | a pass-through to the end `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work, checked, at most three calls per visit |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice with text; the form shows the alert and the diagnosis |
| "*mitigate* (they will fix it now)" | `Decide`, `DecideLast` `mitigate` to `Mitigate` | a choice |
| "*false alarm* (close the incident)" | `Decide`, `DecideLast` `falseAlarm` to the end `falseAlarm` | a choice |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` `rediagnose` to `Diagnose` | a choice needing `reason`, carried in `correction`, counted in `rediagnoses` |
| "at most twice" (q1: afterwards rediagnose is no longer offered) | `CheckRediagnoses`, `DecideLast` | a decision from data (`maxRediagnoses`), a person's choice between mitigate and false alarm only |
| "The engineer records what they did." | `Mitigate` | a person's step; the form shows the diagnosis |
| "For SEV1 the incident commander must confirm the service is back" | `CheckSeverity` `sev1`, `ConfirmService` | a decision from data, a person's confirmation |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate` (`serviceBack`) | part of the engineer's form |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `DraftPostmortem` | agent work, checked, at most three calls per visit |
| "SEV3 needs no postmortem." | `CheckSeverity` `sev3` to `Close` | a decision from data |
| "The incident ends as resolved, false alarm, or escalated." | ends `resolved`, `falseAlarm`, `escalated` | ends |
| (engine) the two routes to "resolved" join | `Close` | a pass-through to the end `resolved` |
| what the engineering manager does with the incident | out of scope | "the runbook stops there" |

Phases: `Paging` (shares `ackDeadline`), `Diagnosis` (shares `correction`), `Resolution` (shares `mitigationNotes`, `stillWrong`).

## Required contents

| item | carried by |
| --- | --- |
| `diagnosis.md`: "the probable cause" | prompt `Diagnose`, heading checked |
| `diagnosis.md`: "the affected services" | prompt `Diagnose`, heading checked, each entry of `services` found in the file |
| `diagnosis.md`: "a severity from SEV1 to SEV3" | prompt `Diagnose`, `severity` an enum, the same value alone on a line of the file |
| `postmortem.md`: "from the alert" | prompt `DraftPostmortem`, `alert` quoted and checked |
| `postmortem.md`: "the diagnosis" | prompt `DraftPostmortem`, `diagnosis.md` an input, its severity checked |
| `postmortem.md`: "the mitigation notes" | prompt `DraftPostmortem`, `mitigationNotes` quoted and checked |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| a page is declined or rejected (q3) | counts as no acknowledgement, at once: `PageOnCall` to `StartBackupWindow`, `PageBackup` to `Escalate` |
| rediagnose without a reason | `Decide` asked again (loop, unbounded: the engineer may choose otherwise) |
| the third diagnosis is wrong too (q1) | `CheckRediagnoses` `noRediagnosisLeft` to `DecideLast`, whose form offers mitigate and false alarm only and says to mitigate by one's own judgement when the incident is real |
| the decision is dismissed (q4) | `Decide` `dismissed`, `DecideLast` `dismissed`: the same form again (loops, unbounded) |
| rediagnosis | loop `Decide` to `Diagnose`, at most 2 in the whole incident (`maxRediagnoses`): three diagnoses in all; the count is never reset |
| the engineer declines to record a mitigation (q4) | `Mitigate` `declined` to `CheckRediagnoses`, so back to `Decide` or `DecideLast` (loop, unbounded) |
| the notes are blank | `Mitigate` asked again (loop, unbounded) |
| SEV2 or SEV3 and the service is not confirmed back | `Mitigate` `notYetBack`, asked again with the notes kept (loop, unbounded) |
| the commander says the service is not back, or declines (q2) | `ConfirmService` `notBack`, `declined` to `Mitigate`, with `stillWrong` (loop, unbounded until confirmed) |
| the commander says not back without saying what is wrong | `ConfirmService` asked again (loop, unbounded: declining is always possible) |
| a document fails its check | `revise` back to the same agent state; `failed` on the third |
| the assistant fails | `failed` end (engine), after the mitigation too: `resolved` requires `postmortem.md` for SEV1 and SEV2 |
| end `resolved` | mitigation notes and a confirmation on every route in; `postmortem.md` for SEV1 and SEV2, none for SEV3 |
| end `falseAlarm` | an engineer acknowledged and read a diagnosis |
| end `escalated` | neither engineer acknowledged; no diagnosis was made |

## Departures and readings

- The page is a request addressed to the role; the source names no paging product, so there is no outside system and no `fixtures/`.
- "The engineer" of step 4 is the one who acknowledged; the form is addressed to both roles and its message names the one in `engineer`.
- The severity is the latest diagnosis's: an engineer who disagrees uses rediagnose.
- The assistant's failure ends the run as `failed`, also after the service is confirmed back: `resolved` would be untrue without the postmortem the source asks for.
- Stand-ins: the severity of a first diagnosis follows from the alert alone, and every generated path starts with the same alert, so two rows of `Diagnose` are keyed on the path's name to play SEV1 and SEV3. The rows for a rediagnosis are keyed on `correction`.
- A severity changes only through a rediagnosis: a route on which `CheckSeverity` reads SEV1 and then SEV3 without one cannot happen.
- `DecideLast` is entered only after two rediagnoses: a route on which `CheckRediagnoses` finds none left after the first diagnosis cannot happen.
- `postmortem.md` is an output of the root, not one of its `cells`: it is the result of the run, and only `DraftPostmortem` uses it.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `IncidentRunbook`) | none | none |
| on-call engineer | `PageOnCall`, `Decide`, `DecideLast`, `Mitigate` | `acknowledged` (`PageOnCall`), `declined` (`PageOnCall`), `mitigate`, `falseAlarm`, `rediagnose`, `dismissed`, `recorded`, `notYetBack`, `declined` (`Mitigate`) |
| backup engineer | `PageBackup`, `Decide`, `DecideLast`, `Mitigate` | `acknowledged` (`PageBackup`), `declined` (`PageBackup`), and as the one who acknowledged, those of `Decide`, `DecideLast` and `Mitigate` |
| assistant | `Diagnose`, `DraftPostmortem` | `diagnosed`, `drafted` |
| incident commander | `ConfirmService` | `confirmed`, `notBack`, `declined` (`ConfirmService`) |
| engineering manager (out of run: `escalated`) | `Escalate` | none |
| (clock) | `PageOnCall`, `PageBackup` | `expired` |
| (decision) | `StartOnCallWindow`, `StartBackupWindow`, `Escalate`, `CheckRediagnoses`, `CheckSeverity`, `Close` | `onCallWindowSet`, `backupWindowSet`, `escalated`, `rediagnosisLeft`, `noRediagnosisLeft`, `sev1`, `sev2`, `sev3`, `resolved` |
| (check) | `Diagnose`, `DraftPostmortem` | `revise`, `failed` |

## Goals

- `IncidentRunbook`'s outcome "`mitigationNotes` says what was done" (`resolved`): `Resolution`; "the service is confirmed back" (`resolved`): `Resolution`; "`postmortem.md` exists when severity is SEV1 or SEV2" (`resolved`): `Resolution`; "closed as a false alarm by the engineer" (`falseAlarm`): `Diagnosis`; "escalated to the engineering manager" (`escalated`): `Paging`; an agent stage broke (`failed`): `Diagnosis`, `Resolution`.
- `Paging`'s outcome "`engineer` names the role that acknowledged": `PageOnCall`, `PageBackup`; "neither engineer acknowledged and the incident is escalated": `Escalate`; the deadlines: `StartOnCallWindow`, `StartBackupWindow`.
- `Diagnosis`'s outcome "`diagnosis.md` and `severity` hold the latest diagnosis": `Diagnose`; "the engineer chose to mitigate or to close": `Decide`, `DecideLast`; which of the two asks: `CheckRediagnoses`.
- `Resolution`'s outcome "`mitigationNotes` says what the engineer did": `Mitigate`; "confirmed back by the incident commander when severity is SEV1": `CheckSeverity`, `ConfirmService`; "and by the engineer otherwise": `Mitigate`; "`postmortem.md` exists when severity is SEV1 or SEV2": `DraftPostmortem`; the incident closed: `Close`.
- Actions: "Page the on-call engineer": `PageOnCall`; "page the backup engineer": `PageBackup`; "writes `diagnosis.md`": the assistant in `Diagnose`; "records what they did": the engineer in `Mitigate`; "must confirm the service is back": the incident commander in `ConfirmService`; "drafts `postmortem.md`": the assistant in `DraftPostmortem`.

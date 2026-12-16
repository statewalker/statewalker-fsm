# MAPPING — Incident runbook → process `Incident`

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, flat chart (no composite).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start parameter `alert` (the alert text) | outside resource → parameter |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` (ask `ackOnCall`, role `onCall`, timer `ackWindowMs`, default 900000) | person's step + wait |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `PageOnCall:expired` → `PageBackup` (ask `ackBackup`, role `backup`, same window) | wait |
| 3 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `PageBackup:expired` → `Escalate` (code: writes `escalation.md`, the notice to the engineering manager) → end `escalated` | code + end |
| 4 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work |
| 4a | "the probable cause" | `diagnosis.md` section `## Probable cause` | Diagnose checklist |
| 4b | "the affected services" | `diagnosis.md` section `## Affected services` | Diagnose checklist |
| 4c | "a severity from SEV1 to SEV3" | `diagnosis.md` line `Severity: SEVn` + output variable `severity` → trigger copies it to `severityLevel` | Diagnose checklist |
| 5 | "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` (ask `decision`, roles `onCall`+`backup`, message names `responder`, shows `diagnosis.md`) | person's choice with text |
| 5a | "*mitigate* (they will fix it now)" | `Decide:mitigate` → `Mitigate` | choice |
| 5b | "*false alarm* (close the incident)" | `Decide:falseAlarm` → end `falseAlarm` (`closure: "falseAlarm"`) | choice + end |
| 5c | "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide:rediagnose` → `Diagnose` with `facts.reason` and input `rediagnoseReason`; `rediagnoses` counter, bound 2 → `limitReached` back to `Decide` | loop (person-driven, bounded) |
| 5d | "they say why" | `Decide:unclear` → `Decide` when `rediagnose` has no reason | asked until given (loop) |
| 6 | "The engineer records what they did." | `Mitigate` (ask `mitigation`, roles `onCall`+`backup`): `mitigation.actions`; blank → `unusable` → `Mitigate` | person's step; asked until given |
| 7 | "For SEV1 the incident commander must confirm the service is back" | `ConfirmBy` (engine: data decision on `severityLevel`) `sev1` → `CommanderConfirm` (approval, role `incidentCommander`) | decision + person's step |
| 8 | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `ConfirmBy:other` → `EngineerConfirm` (approval, roles `onCall`+`backup`) | person's step |
| 8a | (engine) a confirmation refused means the service is not back: "must confirm the service is back" | `*Confirm:notRestored` → `Mitigate` (reason shown in the next form) | loop (person-driven, unbounded) |
| 9 | "For SEV1 and SEV2, the assistant drafts `postmortem.md` … SEV3 needs no postmortem." | `PostmortemNeeded` (engine: data decision) `needed` → `Postmortem`; `notNeeded` → `Resolve` | decision |
| 10 | "drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` (agent; inputs `alert`, `diagnosis.md`, `mitigation`) | agent work |
| 11 | "The incident ends as resolved" | `Resolve` (code: `resolution` variable, `postmortem: written / notNeeded / missing`) → end `resolved` | code + end |
| 12 | (engine) `Diagnose` check on its output (sections, severity in SEV1–SEV3, file and variable agree, revised after a rediagnose) | `Diagnose:unusable` → `Diagnose` (bounded: 3rd failed check → `checkFailed` → `Escalate`) | loop, no person |
| 13 | (engine) `Postmortem` check (its four headings, names the severity) | `Postmortem:unusable` → `Postmortem` (bounded: 3rd → `checkFailed` → `Resolve`, `postmortem: missing`) | loop, no person |

## Done-when checks

| Item | Done when | Trigger |
| --- | --- | --- |
| acknowledgement | the paged person approves `ackOnCall`/`ackBackup` within `ackWindowMs` | `PageOnCall`, `PageBackup` (clock + form) |
| diagnosis | `diagnosis.md` has `Severity: SEV1..3` equal to `severity`, `## Probable cause` and `## Affected services` with text; after a rediagnose, differs from the accepted one | `Diagnose` |
| decision | one of three choices; rediagnose carries a non-blank reason; at most 2 rediagnoses | `Decide` |
| mitigation | `actions` not blank | `Mitigate` |
| service back | SEV1: commander approves; SEV2/3: engineer approves | `CommanderConfirm`, `EngineerConfirm` |
| postmortem | `postmortem.md` has `## Summary`, `## Root cause`, `## Mitigation`, `## Follow-up actions` and names the severity | `Postmortem` |

## Ends

| End | Requires | Routes in |
| --- | --- | --- |
| `resolved` | service confirmed back (commander for SEV1, engineer otherwise); `postmortem.md` for SEV1/SEV2 (or `resolution.postmortem = "missing"` when the assistant could not draft one) | `Resolve` ← `PostmortemNeeded:notNeeded`, `Postmortem:drafted`, `Postmortem:checkFailed`, `Postmortem:failed/timedOut` |
| `falseAlarm` | the acknowledging engineer chose false alarm on a diagnosis | `Decide:falseAlarm` |
| `escalated` | `escalation.md` addressed to the engineering manager, with the reason | `Escalate` ← `PageBackup:expired/declined`, `Decide:declined`, `Mitigate:declined`, `Diagnose:failed/timedOut/checkFailed` |

## Loops

1. Rediagnose (person, bounded 2): `Decide → Diagnose → Decide`.
2. Rediagnose without a reason (asked until given): `Decide:unclear → Decide`.
3. Rediagnose past the bound: `Decide:limitReached → Decide`.
4. Mitigation blank (asked until given): `Mitigate:unusable → Mitigate`.
5. Service not back (person, unbounded): `CommanderConfirm|EngineerConfirm:notRestored → Mitigate`.
6. Diagnose check (no person, bound 3 tries).
7. Postmortem check (no person, bound 3 tries).

## Declines

| Form | Decline goes to | Why |
| --- | --- | --- |
| `ackOnCall` (also its reject) | `PageBackup` | a responder who declines is the one who did not act |
| `ackBackup` (also its reject) | `Escalate` | same |
| `decision` | `Escalate` (`escalationReason`) | the engineer stops acting; `escalated` is the end that hands the work on |
| `mitigation` | `Escalate` | same |
| `commanderOk`, `engineerOk` | `Mitigate` (`notRestored`) | an approver who declines rejects: the service is not confirmed back |

## People

- on-call engineer: `onCall` role (`ackOnCall`, then `decision`, `mitigation`, `engineerOk` when they acknowledged)
- backup engineer: `backup` role (`ackBackup`, idem)
- "the engineer who acknowledged": forms addressed to roles `onCall` and `backup`, message names `responder` (patterns.md)
- incident commander: `incidentCommander` role (`commanderOk`)
- engineering manager: `out of run` — receives `escalation.md`; the run stops at `escalated`.

## Outside resources

- monitoring / the alert: start parameter `alert` (text). No fake folder needed: the text is the input.
- paging system: forms addressed to roles (the page is the form opening).
- notifying the engineering manager: output file `escalation.md`.

## Goals (root outcome: "The incident ends resolved, as a false alarm, or escalated; a resolved one has its service confirmed back and, for SEV1/SEV2, a postmortem.")

- someone acknowledged or the manager was told → `PageOnCall`, `PageBackup`, `Escalate`
- a diagnosis with cause, services and severity → `Diagnose`
- the acknowledging engineer's choice → `Decide`
- mitigation recorded → `Mitigate`
- service confirmed back by the right person → `ConfirmBy`, `CommanderConfirm`, `EngineerConfirm`
- postmortem when SEV1/SEV2 → `PostmortemNeeded`, `Postmortem`
- the end recorded → `Resolve` (resolved), `Decide` (falseAlarm), `Escalate` (escalated)

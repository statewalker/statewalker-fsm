# MAPPING: Incident runbook → process `Incident`

One process, `Incident` (no children). Start parameters: `alert` (the alert text monitoring raised: an outside resource, given at start) and `ackWindowMs` (the 15-minute acknowledgement window, default 900000, shortened by test paths).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start of the run, parameter `alert` | start (outside resource → parameter) |
| 1 | "Page the on-call engineer." | `Page/PageOnCall` (form `ackOnCall`, approval, role `onCall`) | a person's step |
| 2 | "They must acknowledge within 15 minutes." | `PageOnCall` trigger: clock over `ackWindowMs` (default 900000) → `expired` | a wait |
| 3 | "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageBackup` (form `ackBackup`, role `backup`), entered on `expired` (and on `declined`: a responder who declines did not act) | a person's step |
| 4 | "if the backup does not acknowledge within 15 minutes either" | `PageBackup` trigger: clock → `expired` | a wait |
| 5 | "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` (code: writes `escalation.md`), end `escalated`. The manager is `out of run`: the run stops at `escalated` and leaves the hand-off in `escalation.md` | code + end |
| 6 | "The assistant (an AI agent) reads the alert" | `Diagnose` input variable `alert` | agent work |
| 7 | "writes `diagnosis.md`: the probable cause" | `Diagnose` → `diagnosis.md` section `## Probable cause` | agent work (checklist item) |
| 8 | "the affected services" | `Diagnose` → `diagnosis.md` section `## Affected services` (one service per line) | agent work (checklist item) |
| 9 | "and a severity from SEV1 to SEV3" | `Diagnose` → `diagnosis.md` line `Severity: SEV1/SEV2/SEV3`; trigger copies it into variable `sev` | agent work (checklist item) |
| 10 | "The engineer who acknowledged reads the diagnosis" | `Decide` (form `decision`, display `diagnosis.md`, addressed to roles `onCall` and `backup`, message names `responder`) | a person's step |
| 11 | "chooses one of: *mitigate* (they will fix it now)" | `Decide` event `mitigate` → `Mitigate` | a decision (person) |
| 12 | "*false alarm* (close the incident)" | `Decide` event `falseAlarm` → end `falseAlarm`; `closedAs: "falseAlarm"` | a decision (person) + end |
| 13 | "*rediagnose* (the diagnosis is wrong; they say why" | `Decide` event `rediagnose`, the reason required (asked until given: `unclear` → `Decide`), kept in `rediagnoseReason` and sent as the reason | a decision (person), loop |
| 14 | "and the assistant tries again" | `Decide` --rediagnose--> `Diagnose`; the trigger requires a changed `diagnosis.md` | loop |
| 15 | "at most twice" | variable `rediagnoses` (0 on acknowledgement, +1 per rediagnose); a third rediagnose → `noRoundsLeft` → `Decide` again with a note | loop bound |
| 16 | "Mitigate. The engineer records what they did." | `Mitigate/RecordMitigation` (form `mitigation`: `actions`, `restored`) → variable `mitigation` | a person's step |
| 17 | "For SEV1 the incident commander must confirm the service is back" | `Mitigate/SeverityRoute` (`commanderNeeded`) → `Mitigate/ConfirmByCommander` (approval form `serviceBack`, role `incidentCommander`); reject → back to `RecordMitigation` | a decision (data) + a person's step |
| 18 | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `SeverityRoute` (`selfConfirmed`) → `Restored`; the engineer's confirmation is the `restored: true` field of `mitigation` (asked until given: `incomplete`) | a decision (data) |
| 19 | "Postmortem. For SEV1 and SEV2" | `PostmortemRoute` → `postmortemNeeded` | a decision (data) |
| 20 | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` (agent; inputs `alert`, `diagnosis.md`, `mitigation`; sections `## Alert`, `## Cause`, `## Mitigation`) | agent work |
| 21 | "SEV3 needs no postmortem." | `PostmortemRoute` → `noPostmortem` → `Resolve`; `postmortemStatus: "notNeeded"` | a decision (data) |
| 22 | "The incident ends as resolved, false alarm, or escalated." | ends `resolved` (`Resolve`), `falseAlarm` (`Decide`), `escalated` (`Escalate`) | ends |

### Rows the engine needs (engine)

| Row | Serves | State |
| --- | --- | --- |
| (engine) Page composite | stages 1–4 ("page … instead … either") | `Page` |
| (engine) Mitigate composite, `Restored` pass-through | stage 4 ("records … must confirm") | `Mitigate`, `Restored` |
| (engine) check on `diagnosis.md` (heading present, severity in SEV1..SEV3, cause and services not empty), bounded: 3 failed checks → `checkFailed` | stage 2 ("writes diagnosis.md: …") | `Diagnose` trigger, event `retry` |
| (engine) check on `postmortem.md` (three sections, severity line equal to `sev`), bounded → `PostmortemMissing` | stage 5 | `Postmortem` trigger, event `retry` |
| (engine) `PostmortemMissing` | the service is back (goal met) when the postmortem cannot be drafted: end `resolved` with `postmortemStatus: "missing"` | `PostmortemMissing` |
| (engine) `Resolve` pass-through | "ends as resolved" | `Resolve` |
| (engine) agent `failed` / `timedOut` of `Diagnose` | source silent: no diagnosis, nothing to decide on; the run ends `failed` / `timedOut` | root transitions |

### Sentences moved or left out

| Source | Where it went / why |
| --- | --- |
| "escalated to the engineering manager" | `out of run`: the manager acts after the run; the run stops at end `escalated` with `escalation.md` (alert, who was paged, why) as the hand-off |
| "(they will fix it now)" | the fixing is done by the engineer outside the run; the run records it (`RecordMitigation`) |
| "(close the incident)" | closing = the run ends `falseAlarm`; no outside tracker is named, so nothing is posted |

## Done when

| Item | "Done when" | Trigger that checks it |
| --- | --- | --- |
| acknowledgement | acknowledged within 15 minutes | `PageOnCall`, `PageBackup` (clock vs `ackWindowMs`, form approved) |
| diagnosis | `diagnosis.md` has cause, affected services, severity SEV1–SEV3 | `Diagnose` |
| rediagnosis | a changed `diagnosis.md` after a rediagnose | `Diagnose` (compares with `lastDiagnosis`) |
| decision | one of three choices; rediagnose carries a reason | `Decide` |
| mitigation, SEV1 | the incident commander confirms the service is back | `ConfirmByCommander` |
| mitigation, SEV2/SEV3 | the engineer confirms the service is back (`restored: true`) | `RecordMitigation` |
| postmortem (SEV1/SEV2) | `postmortem.md` drafted from alert, diagnosis, mitigation notes | `Postmortem` |

## Ends

| End | Required by the source | Routes into it, each checked |
| --- | --- | --- |
| `resolved` | service confirmed back (by IC for SEV1, by the engineer for SEV2/3); postmortem for SEV1/SEV2 | `Resolve` from `PostmortemRoute:noPostmortem` (SEV3), `Postmortem:drafted`, `PostmortemMissing:missing` (postmortem could not be drafted: `postmortemStatus: "missing"`) |
| `falseAlarm` | the engineer chose false alarm | `Decide:falseAlarm` (`closedAs: "falseAlarm"`) |
| `escalated` | escalated to the engineering manager | `Escalate` (writes `escalation.md` naming the engineering manager and the reason) from `Page:expired`, `Page:declined` (nobody acknowledged), `Decide:declined`, `Mitigate:declined` (the engineer declined the form: a decline goes to the end that hands the work on) |
| `failed`, `timedOut`, `checkFailed` (engine, not in source) | none | `Diagnose` agent failure / timeout / 3 failed checks |

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| rediagnose: `Decide` → `Diagnose` → `Decide` | a person | at most twice ("at most twice" = 2 rediagnoses, 3 diagnoses in all); a third ask → `noRoundsLeft` back to `Decide` |
| rediagnose without a reason: `Decide` --unclear--> `Decide` | a person (asked until given) | unbounded (person's way out: decline) |
| mitigation record incomplete (`actions` blank or `restored` false): `RecordMitigation` --incomplete--> `RecordMitigation` | a person (asked until given) | unbounded |
| IC says not back: `ConfirmByCommander` --notBack--> `RecordMitigation` | a person | unbounded |
| diagnosis check: `Diagnose` --retry--> `Diagnose` | agent check | 3 failed checks → `checkFailed` |
| postmortem check: `Postmortem` --retry--> `Postmortem` | agent check | 3 failed checks → `PostmortemMissing` → `resolved` |

## People

| Person | Asking state |
| --- | --- |
| on-call engineer (role `onCall`) | `PageOnCall`; then `Decide`, `RecordMitigation` when they acknowledged |
| backup engineer (role `backup`) | `PageBackup`; then `Decide`, `RecordMitigation` when they acknowledged |
| incident commander (role `incidentCommander`) | `ConfirmByCommander` |
| engineering manager | `out of run`: end `escalated` |

## Outside resources

| Resource | In the run |
| --- | --- |
| monitoring / the alert | start parameter `alert` (text) |
| paging system | the ack forms (`ackOnCall`, `ackBackup`) stand for the page |
| the incident record (closing it) | the run's end; nothing posted |

## Goals

Root outcome: "The incident ends resolved (service confirmed back, postmortem for SEV1/SEV2), false alarm, or escalated to the engineering manager."

- an engineer acknowledged, or nobody did → `Page`
- the incident is escalated to the engineering manager (`escalation.md`) → `Escalate`
- `diagnosis.md` names cause, services, severity → `Diagnose`
- the engineer's choice (mitigate / false alarm / rediagnose) → `Decide`
- the service is confirmed back by the right person → `Mitigate` (`RecordMitigation`, `SeverityRoute`, `ConfirmByCommander`, `Restored`)
- postmortem for SEV1/SEV2 only → `PostmortemRoute`, `Postmortem`, `PostmortemMissing`
- end `resolved` → `Resolve`

`Page` outcome: "An engineer acknowledged (`responder` names who), or neither did in time." → `PageOnCall` (on-call acknowledged or not), `PageBackup` (backup acknowledged or not).

`Mitigate` outcome: "`mitigation` records what was done, and the service is confirmed back by the engineer (SEV2/SEV3) or the incident commander (SEV1)." → `RecordMitigation` (record, engineer's confirmation), `SeverityRoute` (who confirms), `ConfirmByCommander` (IC confirmation), `Restored` (single exit).

# MAPPING: incident runbook → process `Incident`

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, `Incident`, with two composites (`Paging`, `Mitigation`).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start parameter `alert` (the alert's text) | outside resource → parameter |
| 1 | "Page the on-call engineer." | `Paging/Page`, form `page` (approval = acknowledgement) to role `oncall` | person's step |
| 2 | "They must acknowledge within 15 minutes." | `Paging/Page` clock trigger on `ackWindowMs` (default 900000) → `expired` | wait |
| 3 | "If nobody acknowledges in time, page the backup engineer instead" | `Paging/PageBackup`, form `backupPage` to role `backup` | person's step |
| 4 | "if the backup does not acknowledge within 15 minutes either" | `Paging/PageBackup` clock trigger on `ackWindowMs` → `expired` | wait |
| 5 | "the incident is escalated to the engineering manager and the runbook stops there" | `Paging/Unanswered` (engine: one exit) → `Escalate` → end `escalated`; the manager is `out of run` (the run stops at `escalated`, `incident.md` names the manager) | code + end |
| 6 | "The assistant (an AI agent) reads the alert" | `Diagnose` (agent), input variable `alert` | agent work |
| 7 | "writes `diagnosis.md`: the probable cause" | `Diagnose` → `diagnosis.md` section `## Probable cause` | agent work (checklist item) |
| 8 | "the affected services" | `Diagnose` → `diagnosis.md` section `## Affected services` | agent work (checklist item) |
| 9 | "and a severity from SEV1 to SEV3" | `Diagnose` → `diagnosis.md` section `## Severity` + output variable `severity`; trigger checks `SEV1`–`SEV3` (sends back, bounded: `tries`) and assigns `sev` | agent work + check |
| 10 | "The engineer who acknowledged reads the diagnosis" | `Decide`, form `decision` addressed to roles `oncall` and `backup`, message names who acknowledged (`responder`), displays `diagnosis.md` | person's step |
| 11 | "chooses one of: *mitigate* (they will fix it now)" | `Decide` → `mitigate` → `Mitigation` | decision (person) |
| 12 | "*false alarm* (close the incident)" | `Decide` → `falseAlarm` → `Close` → end `falseAlarm` | decision (person) + code |
| 13 | "*rediagnose* (the diagnosis is wrong; they say why" | `Decide` → `rediagnose` with `facts.reason` = the engineer's reason → `Diagnose`; a rediagnose with no reason → `unclear` back to `Decide` (asked until given) | decision + loop |
| 14 | "and the assistant tries again, at most twice)" | `rediagnoses` counter set to 0 by the paging trigger, raised by `Decide`; a third rediagnose → `noRoundsLeft` back to `Decide` with note "No rediagnosis left" | loop bound |
| 15 | "Mitigate. The engineer records what they did." | `Mitigation/Mitigate`, form `mitigation` (field `actions`) to roles `oncall`, `backup` → variable `mitigation`; blank text → `unclear` (asked until given) | person's step |
| 16 | "For SEV1 the incident commander must confirm the service is back" | `Mitigation/ConfirmRoute` (data, on `sev`) → `Mitigation/CommanderConfirm`, approval form `serviceBack` to role `incidentCommander`; reject → `notBack` → `Mitigate` with the commander's comment | decision (data) + person's step + loop |
| 17 | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigation/ConfirmRoute` → `Mitigation/EngineerConfirm`, approval form `engineerBack` to roles `oncall`, `backup`; reject → `notBack` → `Mitigate` | person's step + loop |
| 18 | "For SEV1 and SEV2, the assistant drafts `postmortem.md`" | `PostmortemRoute` (data, on `sev`) → `Postmortem` (agent) | decision (data) + agent work |
| 19 | "from the alert" | `Postmortem` input variable `alert` | agent input |
| 20 | "the diagnosis" | `Postmortem` input file `diagnosis.md` | agent input |
| 21 | "and the mitigation notes" | `Postmortem` input variable `mitigation` | agent input |
| 22 | "SEV3 needs no postmortem." | `PostmortemRoute` → `notNeeded` → `Resolve` | decision (data) |
| 23 | "The incident ends as resolved" | `Resolve` (code: writes `incident.md`, `incidentStatus: "resolved"`) → end `resolved` | code + end |
| 24 | "false alarm" | `Close` (code: `incident.md`, `incidentStatus: "falseAlarm"`) → end `falseAlarm` | code + end |
| 25 | "or escalated." | `Escalate` (code: `incident.md` naming the engineering manager and why, `incidentStatus: "escalated"`) → end `escalated` | code + end |
| e1 | (engine) "the incident is escalated" is reached from several places | one `Escalate` leaf all routes enter | (engine) |
| e2 | (engine) "the engineer who acknowledged" | `responder` variable (`oncall` / `backup`) assigned by the acknowledging trigger | (engine) |
| e3 | (engine) the diagnosis check is a loop with no person (agent output sent back) | `tries` reset to 0 by the step entering the loop (paging trigger, rediagnose), third failed check → `failed` | (engine) |
| e4 | (engine) a rediagnosis must actually revise | `Diagnose` trigger keeps `lastDiagnosis`; an unchanged `diagnosis.md` after a rediagnose is sent back | (engine) |

## Ends and what each requires

| End | Required by the source | Checked on every route in |
| --- | --- | --- |
| `resolved` | the service is confirmed back (by the incident commander for SEV1, the engineer for SEV2/3); SEV1/SEV2 have `postmortem.md`; SEV3 has none | routes: `CommanderConfirm:confirmed` (SEV1) → `Postmortem`; `EngineerConfirm:confirmed` (SEV2 → `Postmortem`, SEV3 → no postmortem). `Resolve` writes `incident.md` with `Status: resolved`. |
| `falseAlarm` | "close the incident" | only route: `Decide:falseAlarm` → `Close`, `incident.md` `Status: false alarm` |
| `escalated` | "escalated to the engineering manager"; the runbook stops | routes: nobody acknowledged (`Unanswered`); `Diagnose` failed (unreadable alert, or the check failing three times); `Decide` declined; `Mitigate` declined. All enter `Escalate`, which writes `incident.md` with `Status: escalated to the engineering manager` and the reason. |
| `failed` (engine) | source silent | `Postmortem` failed or timed out (the incident is fixed but the postmortem the source requires is missing): the run ends `failed`. |

Declines (every form can be declined):
- `page` (on-call declines or rejects the page) → treated as not acknowledged: `PageBackup` ("a responder who declines is the one who did not act").
- `backupPage` declined → `Unanswered` → `escalated` (same reason).
- `decision` declined → `escalated` (the end that is not a success and hands the work on), `escalationReason` says so.
- `mitigation` declined → `escalated`, `escalationReason` says so.
- `serviceBack` / `engineerBack` declined → read as "the service is not confirmed back" (an approver who declines rejects) → back to `Mitigate`.

## Loops

| Loop | Driven by | Bound |
| --- | --- | --- |
| `Decide:rediagnose` → `Diagnose` → `Decide` | person | at most two rediagnoses; a third → `noRoundsLeft` back to `Decide` |
| `Decide:unclear` (rediagnose without a reason) → `Decide` | person (asked until given) | none (person's way out: another choice or decline) |
| `Diagnose:invalid` → `Diagnose` (diagnosis.md missing a section, severity not SEV1–SEV3, or unchanged after a rediagnose) | no person | third failed check → `failed` → `Escalate` |
| `Mitigate:unclear` (blank actions) → `Mitigate` | person (asked until given) | none |
| `CommanderConfirm:notBack`/`declined` → `Mitigate` | person | none (person's way out: decline `mitigation`) |
| `EngineerConfirm:notBack`/`declined` → `Mitigate` | person | none |

## People

| Person | State | Notes |
| --- | --- | --- |
| on-call engineer (role `oncall`) | `Page`; `Decide`, `Mitigate`, `EngineerConfirm` when they acknowledged | |
| backup engineer (role `backup`) | `PageBackup`; `Decide`, `Mitigate`, `EngineerConfirm` when they acknowledged | addressees are roles only: the later forms go to both roles and the message names who acknowledged |
| incident commander (role `incidentCommander`) | `CommanderConfirm` | |
| engineering manager | `out of run` | the run stops at `escalated`; `incident.md` names them |

## Outside resources

| Resource | In the run |
| --- | --- |
| monitoring (raises the alert) | start parameter `alert` (text); the run starts when the alert is raised |
| paging system | the `page`/`backupPage` forms are the pages (a form addressed to the role) |
| the service itself (mitigation) | outside the run: the engineer acts and records it in the `mitigation` form; no agent, no fake |

No fixtures are needed: the agents read only the alert text and the run's own files.

## Goals

Root `Incident` (outcome: the incident ended resolved, false alarm or escalated; `incident.md` says which):
- someone acknowledged the alert, or nobody did → `Paging`
- `diagnosis.md` names the probable cause, the affected services and a severity SEV1–SEV3 → `Diagnose`
- the acknowledging engineer chose mitigate, false alarm or (at most twice) rediagnose → `Decide`
- the actions are recorded and the service confirmed back as the severity requires → `Mitigation`
- SEV1/SEV2 have `postmortem.md`, SEV3 none → `PostmortemRoute`, `Postmortem`
- `incident.md` names the end → `Resolve`, `Close`, `Escalate`

`Paging` (outcome: `responder` names who acknowledged, or nobody acknowledged within two windows):
- the on-call engineer acknowledged within the window, or did not → `Page`
- the backup engineer acknowledged within the window, or did not → `PageBackup`
- one exit for "nobody acknowledged" → `Unanswered`

`Mitigation` (outcome: `mitigation` holds what the engineer did, and the service is confirmed back by the person the severity requires):
- what the engineer did is recorded → `Mitigate`
- the confirmer follows the severity → `ConfirmRoute`
- SEV1: the incident commander confirmed → `CommanderConfirm`
- SEV2/SEV3: the engineer confirmed → `EngineerConfirm`

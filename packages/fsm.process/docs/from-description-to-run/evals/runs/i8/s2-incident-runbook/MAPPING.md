# MAPPING — Incident runbook → `Incident`

One process, `Incident` (no children). Start parameters: `alert` (the alert text monitoring raised: an outside resource) and `ackWindowMs` (the 15-minute acknowledge window, a test knob; 900000 when not given).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start parameter `alert` | outside resource (start of run) |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page` (form `ack`, role `oncall`, clock on `ackWindowMs`) | a person's step + a wait |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `Page` → `expired` → `PageBackup` (form `backupAck`, role `backup`) | a person's step + a wait |
| 3 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `PageBackup` → `expired` → `Escalate` (writes `escalation.md`) → end `escalated` | code; the manager is **out of run** (the run stops at `escalated`) |
| 4 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work |
| 4a | "the probable cause" | `diagnosis.md` section `## Probable cause` | item of Diagnose's checklist |
| 4b | "the affected services" | `diagnosis.md` section `## Affected services` | item of Diagnose's checklist |
| 4c | "a severity from SEV1 to SEV3" | `diagnosis.md` section `## Severity` + output variable `severity` ∈ {SEV1,SEV2,SEV3} | item; checked by the trigger (engine: bounded send-back, 3 tries, then `failed`) |
| 5 | "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` (form `decision`, roles `oncall`,`backup`, message names who acknowledged, shows `diagnosis.md`) | a person's decision |
| 5a | "*mitigate* (they will fix it now)" | `Decide` → `mitigate` → `Mitigation` | branch |
| 5b | "*false alarm* (close the incident)" | `Decide` → `falseAlarm` → end `falseAlarm` | branch / end |
| 5c | "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` → `rediagnose` (reason as `facts.reason`) → `Diagnose`; `rediagnoses` counter; a third one → `noRoundsLeft` → `Decide` again; no reason → `unclear` → `Decide` again | a bounded loop a person drives + asked-until-given |
| 6 | "Mitigate. The engineer records what they did." | `Mitigation/Record` (form `mitigation`: `notes`, `confirmed`) → variable `mitigation` | a person's step |
| 7 | "For SEV1 the incident commander must confirm the service is back" | `Mitigation/Check` → `commanderNeeded` → `Mitigation/Commander` (approval form `restored`, role `incidentCommander`); reject → `Record` again with the reason | data decision + a person's approval (loop) |
| 8 | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigation/Check` → `selfConfirmed` (the engineer ticked `confirmed`) or `unconfirmed` → `Record` again | data decision (loop: asked until given) |
| 8a | (engine) one exit of Mitigation for every confirmation (row 7, 8) | `Mitigation/Restored` → `restored` | pass-through |
| 9 | "For SEV1 and SEV2, the assistant drafts `postmortem.md` … SEV3 needs no postmortem." | `NeedPostmortem` (data decision on `severity`: `needed` / `notNeeded`) | decision |
| 10 | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` (agent; inputs `alert`, `mitigation`, `diagnosis.md`) | agent work |
| 10a | "from the alert" | `postmortem.md` section `## Alert` | item |
| 10b | "the diagnosis" | `postmortem.md` section `## Diagnosis` | item |
| 10c | "the mitigation notes" | `postmortem.md` section `## Mitigation` | item; all three checked by the trigger (bounded send-back, 3 tries, then `failed`) |
| 11 | "The incident ends as resolved" | `Resolved` → `resolved` | pass-through / end |
| 12 | "false alarm, or escalated" | `falseAlarm` from `Decide`; `escalated` from `Escalate` | ends |

Outside resources: the alert (start parameter `alert`, its text; no fake needed: the text is the resource); the paging system (the `ack`/`backupAck` forms stand for it); the engineering manager (out of run). No outside system is written to.

People: on-call engineer (`oncall`: `ack`, `decision`, `mitigation`), backup engineer (`backup`: `backupAck`, and `decision`/`mitigation` when they acknowledged), incident commander (`incidentCommander`: `restored`), engineering manager (**out of run**: the run stops at `escalated`, `escalation.md` says why).

## Ends

| End | Required by the source | Routes into it, each checked |
| --- | --- | --- |
| `resolved` | the engineer recorded what they did; the service is confirmed back (commander for SEV1, engineer for SEV2/3); `postmortem.md` for SEV1/SEV2, none for SEV3 | `Postmortem` → `Resolved` (SEV1, SEV2); `NeedPostmortem:notNeeded` → `Resolved` (SEV3). Mitigation only exits through `Restored`, which only follows a confirmation. |
| `falseAlarm` | the acknowledging engineer chose false alarm after reading `diagnosis.md` | `Decide:falseAlarm` only (diagnosis.md exists, since Decide is only reached from Diagnose) |
| `escalated` | nobody acknowledged (on-call, then backup) → manager | `PageBackup:expired`, `PageBackup:declined` (the backup who declines did not act); also (choices, see below) `Diagnose:failed/timedOut`, a declined `decision`, `mitigation` or `restored` form. Every route writes `escalation.md` with the reason (`Escalate`). |
| `failed` (engine) | — | `Postmortem:failed/timedOut` (the postmortem could not be drafted after the service was restored; see RESULT ambiguities) |

## Loops

1. `Diagnose` → `incomplete` → `Diagnose`: the trigger's check of the agent's output (severity not in SEV1–SEV3, or a section missing). No person: bounded to 3 tries (`diagTries`, reset by every step entering Diagnose: `Page`, `PageBackup`, `Decide`), then `failed`.
2. `Decide` → `rediagnose` → `Diagnose` → `Decide`: a person's loop, bounded by the source ("at most twice"): `rediagnoses` counter set to 0 by the acknowledging trigger, raised by Decide; a third `rediagnose` → `noRoundsLeft` → `Decide` again with the note "No rediagnoses left".
3. `Decide` → `unclear` → `Decide`: rediagnose without saying why (asked until given).
4. `Mitigation/Record` → `unclear` → `Record`: no notes recorded (asked until given).
5. `Mitigation/Check` → `unconfirmed` → `Record`: SEV2/SEV3 and the engineer did not confirm the service is back (asked until given).
6. `Mitigation/Commander` → `reject` → `Record`: SEV1, the commander says the service is not back (person loop, unbounded: the source gives no bound).
7. `Postmortem` → `incomplete` → `Postmortem`: trigger's check of the three sections; bounded to 3 tries (`pmTries`, reset by `NeedPostmortem`), then `failed`.

Declined forms: `ack` → like `expired` (backup paged); `backupAck` → `escalated`; `decision`, `mitigation`, `restored` → `escalated` (the source's end that is not a success), with `escalationReason` saying who declined.

## Engine rows

- `(engine)` `Escalate`: one leaf writing `escalation.md` so every route into `escalated` carries why (serves "the incident is escalated to the engineering manager").
- `(engine)` `Mitigation/Restored`: one exit for both confirmations (serves rows 7, 8).
- `(engine)` `Resolved`: one exit for both postmortem branches (serves "ends as resolved").
- `(engine)` `NeedPostmortem`: the SEV gate (serves "SEV3 needs no postmortem").
- `(engine)` `Mitigation/Check`: the SEV gate for who confirms (serves rows 7, 8).

## Goals

Root `Incident` outcome: "The incident ended resolved (mitigation recorded, service confirmed back, postmortem.md for SEV1/SEV2), as a false alarm, or escalated with escalation.md."

- an engineer acknowledged, or nobody did → `Page`, `PageBackup`
- `diagnosis.md` names cause, services, severity → `Diagnose`
- the engineer's choice (mitigate / false alarm / rediagnose) → `Decide`
- mitigation recorded and service confirmed back → `Mitigation` (`Record`, `Check`, `Commander`, `Restored`)
- postmortem.md for SEV1/SEV2 only → `NeedPostmortem`, `Postmortem`
- resolved end → `Resolved`
- escalated end with escalation.md → `Escalate`

`Mitigation` outcome: "mitigation holds the engineer's notes, and the service is confirmed back (by the commander for SEV1, the engineer for SEV2/SEV3)."

- notes recorded → `Record`
- who must confirm → `Check`
- commander's confirmation (SEV1) → `Commander`
- one exit → `Restored`

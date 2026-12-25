# MAPPING — Incident runbook → process `Incident`

One process, `Incident`, started by monitoring with the alert as a start parameter.

## Stages

| Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | start | The alert text is the run's input (outside system: monitoring). |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page/PageOnCall` | a person's step + a wait | Form `ackOnCall` (approval, role `onCall`), clock trigger on `ackWindowMs` (default 900000 = 15 min). |
| "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageOnCall` → `noAck` → `Page/PageBackup` | wait | The "otherwise" of the first ack. A declined ack form counts as not acknowledged (patterns.md, a responder who declines did not act). |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Page/PageBackup` → `noAck` → `Escalate` | wait → code | `Escalate` writes `escalation.md` (what the manager receives); root ends `escalated`. The manager is `out of run`. |
| (engine) one exit for both acknowledgements | `Page/Acknowledged` | code | Chart rule: several inner paths reaching one outcome end in one leaf. Records who acknowledged (`responder`) and resets `tries`. |
| "Diagnose. The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work | One checklist: three facts in `diagnosis.md` (`## Probable cause`, `## Affected services`, `Severity: SEV1|SEV2|SEV3`). Trigger checks all three and assigns `severity`. |
| (engine) the check on the diagnosis | `Diagnose` → `retry` → `Diagnose`, `checkFailed` | loop with no person | Bounded: third failed check → `checkFailed`, root ends on it (the source names no end for a diagnosis that cannot be made). |
| "Decide. The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, rediagnose" | `Decide` | a person's step (choice with text) | Form `decision` (questions: `decision` enum + `reason`), shows `diagnosis.md`, addressed to roles `onCall`, `backup`, message naming `responder`. |
| "mitigate (they will fix it now)" | `Decide` → `mitigate` → `Mitigate` | | |
| "false alarm (close the incident)" | `Decide` → `falseAlarm` → end `falseAlarm` | end | |
| "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` → `rediagnose` → `Diagnose` | loop a person drives, bounded | Reason kept in `rediagnoseReason` (Diagnose input) and sent as `facts.reason`. "At most twice" = two rediagnoses, three diagnoses in all. Past the bound the choice is answered with `limit` back to `Decide` (note "No rediagnosis left"). "They say why": a rediagnose without a reason → `unclear` back to `Decide` (asked until given). |
| "Mitigate. The engineer records what they did." | `Mitigate/RecordMitigation` | a person's step | Form `mitigation` (`actions`, minLength 1), pre-filled on a later visit; variable `mitigation`. |
| "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigate/ByConfirmer` (decision on `severity`) → `Mitigate/CommanderConfirm` or `Mitigate/EngineerConfirm` | decision + a person's step | Approval forms `commanderConfirm` (role `incidentCommander`), `engineerConfirm` (roles `onCall`, `backup`). |
| "must confirm the service is back" — the otherwise (not back) | `CommanderConfirm`/`EngineerConfirm` → `notBack` → `RecordMitigation` | loop a person drives (unbounded) | Source silent on a refusal: the service is not back, so the engineer goes on mitigating and records again; the reason is shown on the form. |
| (engine) one exit for both confirmations | `Mitigate/Restored` | code | Pass-through: sends `restored`. |
| "Postmortem. For SEV1 and SEV2, the assistant drafts `postmortem.md` … SEV3 needs no postmortem." | `NeedsPostmortem` (decision on `severity`) | decision | `needed` → `Postmortem`, `notNeeded` → `Resolved`. |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work | Inputs `alert`, `diagnosis.md`, `mitigation`. Three required contents: `## Alert`, `## Diagnosis`, `## Mitigation` headings. Check loop bounded (`pmTries`): third failed check → `checkFailed`. |
| (engine) postmortem not drafted | `Postmortem` `checkFailed`/`failed`/`timedOut` → `Resolved` | | The source's goal (service back) is met: these go to the success end with `postmortemStatus` naming the missing part (patterns.md, "once the source's goal is met"). |
| "The incident ends as resolved, false alarm, or escalated." | `Resolved` (code) → `resolved`; `Decide` → `falseAlarm`; `Escalate` → `escalated` | ends | |

## Sentences moved or left out

- "They must acknowledge within 15 minutes" — the window is a parameter `ackWindowMs` (default 900000) so tests can shorten it.
- "the runbook stops there" — the end `escalated`; what the engineering manager does next is `out of scope` (after the process ends).
- "close the incident" — the end `falseAlarm` itself; closing a ticket in an outside tracker is not named by the source, so nothing outside is done (the end's variable `decision.decision = "falseAlarm"`).
- "they will fix it now" — the fixing itself is the engineer's work outside the run; the run records it (`RecordMitigation`).

## Required contents

| List item | Carried by | Written by |
| --- | --- | --- |
| diagnosis: the probable cause | `diagnosis.md` `## Probable cause` | `Diagnose` |
| diagnosis: the affected services | `diagnosis.md` `## Affected services` | `Diagnose` |
| diagnosis: a severity SEV1–SEV3 | `diagnosis.md` `Severity: SEVn` line → variable `severity` | `Diagnose` (trigger assigns) |
| rediagnose: why | variable `rediagnoseReason` + `facts.reason` | `Decide` |
| mitigation: what they did | variable `mitigation.actions` | `RecordMitigation` |
| postmortem: from the alert | `postmortem.md` `## Alert` | `Postmortem` |
| postmortem: from the diagnosis | `postmortem.md` `## Diagnosis` | `Postmortem` |
| postmortem: from the mitigation notes | `postmortem.md` `## Mitigation` | `Postmortem` |

## Done when

- Acknowledged (on-call or backup): the ack form answered with approve before the window ends — `PageOnCall`/`PageBackup` triggers.
- Diagnosis written: the three facts above — `Diagnose` trigger.
- Service back: an approved confirmation (`commanderConfirm` for SEV1, `engineerConfirm` for SEV2/SEV3) — `CommanderConfirm`/`EngineerConfirm` triggers.
- Postmortem drafted (SEV1, SEV2): the three headings — `Postmortem` trigger.

## Otherwise / if not

- On-call does not acknowledge in time (or declines / rejects the ack) → `PageBackup`.
- Backup does not acknowledge in time (or declines / rejects) → `Escalate` → `escalated`.
- Diagnosis lacks a required fact → `retry` (bounded, `checkFailed` on the third).
- Diagnosis unchanged after a rediagnose or retry → `retry` (same bound).
- Rediagnose past the bound → `limit` back to `Decide`.
- Rediagnose without reason → `unclear` back to `Decide`.
- Confirmation refused (service not back) → `notBack` → `RecordMitigation`.
- SEV3 → no postmortem (`notNeeded`).
- Postmortem lacks a heading → `retry` (bounded, `checkFailed` → `Resolved` with `postmortemStatus`).
- Any person's form declined after acknowledging (decision, mitigation, confirmation) → `Escalate` (patterns.md, Declines: of the non-success ends, `escalated` hands the work on); `escalationReason` says which.

## Ends

| End | Source requires | Routes into it | Checked by |
| --- | --- | --- | --- |
| `resolved` | the service is back (a confirmation by the right role); a postmortem for SEV1/SEV2 | `Resolved` via `NeedsPostmortem:notNeeded` (SEV3), `Postmortem:drafted`, `Postmortem:checkFailed/failed/timedOut` (then `postmortemStatus` says it is not drafted) | `confirmedBy` variable; `postmortem.md` headings; `postmortemStatus` |
| `falseAlarm` | the acknowledging engineer chose false alarm | `Decide:falseAlarm` | `decision.decision` |
| `escalated` | escalated to the engineering manager | `Escalate` via `Page:noAck` (both windows passed), `Decide:declined`, `Mitigate:declined` | `escalation.md` names the alert and why |
| `checkFailed` (engine, root) | — (the source names none) | `Diagnose:checkFailed` | `visits.Diagnose = 3` |
| `failed`/`timedOut` (engine, root) | — | `Diagnose` agent failed / timed out | |

## Loops

- `PageOnCall` → `PageBackup` is no loop (one-way).
- Rediagnose: `Decide` → `Diagnose` → `Decide`, at most two rediagnoses (bound in `rediagnoses`).
- Asked until given: `Decide` → `unclear` → `Decide` (rediagnose without a reason); `Decide` → `limit` → `Decide`.
- Agent check: `Diagnose` → `retry` → `Diagnose` (`tries`, bound 3); `Postmortem` → `retry` → `Postmortem` (`pmTries`, bound 3).
- Mitigation: `RecordMitigation` → confirm → `notBack` → `RecordMitigation` (a person drives it: unbounded).

## People

- On-call engineer: `PageOnCall`, then (if they acknowledged) `Decide`, `RecordMitigation`, `EngineerConfirm`.
- Backup engineer: `PageBackup`, then the same steps if they acknowledged.
- Incident commander: `CommanderConfirm` (SEV1 only).
- Engineering manager: `out of run` — the run stops at `escalated` and hands them `escalation.md`.

## Cast

Roles: `monitoring` (service: starts the run with the alert), `onCall`, `backup`, `assistant` (agent), `incidentCommander`, `engineeringManager` (out of run).

| State | Participants | Event → initiator |
| --- | --- | --- |
| `Page/PageOnCall` | onCall | `acknowledged` → onCall; `noAck` → engine (clock) or onCall (declined) |
| `Page/PageBackup` | backup | `acknowledged` → backup; `noAck` → engine (clock) or backup |
| `Page/Acknowledged` | — | `acknowledged` → engine |
| `Escalate` | engineeringManager (receives) | `escalated` → engine |
| `Diagnose` | assistant | `diagnosed`, `retry`, `checkFailed` → engine (trigger on the assistant's file); `failed`, `timedOut` → engine |
| `Decide` | onCall, backup (whoever acknowledged) | `mitigate`, `falseAlarm`, `rediagnose`, `unclear`, `limit`, `declined` → the acknowledging engineer |
| `Mitigate/RecordMitigation` | onCall, backup | `recorded`, `declined` → the acknowledging engineer |
| `Mitigate/ByConfirmer` | — | `sev1`, `sev2or3` → engine |
| `Mitigate/CommanderConfirm` | incidentCommander | `confirmed`, `notBack`, `declined` → incidentCommander |
| `Mitigate/EngineerConfirm` | onCall, backup | `confirmed`, `notBack`, `declined` → the acknowledging engineer |
| `Mitigate/Restored` | — | `restored` → engine |
| `NeedsPostmortem` | — | `needed`, `notNeeded` → engine |
| `Postmortem` | assistant | `drafted`, `retry`, `checkFailed` → engine; `failed`, `timedOut` → engine |
| `Resolved` | — | `resolved` → engine |

The binding: a CLI run answers every form as `user`; the path files play each role.

## Outside resources

- Monitoring (raises the alert): the start parameter `alert` (text). No fake needed: the alert text is given in each path.
- The paging system: modelled as the ack forms (a person's acknowledgement), no fake.
- The engineering manager's channel: `escalation.md` (output file).

## Goals

Root outcome: "The incident ended resolved (the service confirmed back by the right role and, for SEV1 and SEV2, `postmortem.md` drafted or `postmortemStatus` saying why not), as a false alarm chosen by the acknowledging engineer, or escalated with `escalation.md` naming the alert and why; when the diagnosis could not be made, it ended on checkFailed or failed."

- An engineer acknowledged, or nobody did — `Page` (`PageOnCall`, `PageBackup`, `Acknowledged`), role onCall / backup.
- `diagnosis.md` names cause, services, severity — `Diagnose`, role assistant.
- The engineer chose mitigate / false alarm / rediagnose — `Decide`, role the acknowledging engineer.
- What was done is recorded — `Mitigate/RecordMitigation`, the acknowledging engineer.
- The service is confirmed back by the commander (SEV1) or the engineer (SEV2/3) — `Mitigate/ByConfirmer`, `CommanderConfirm`, `EngineerConfirm`.
- `postmortem.md` drafted for SEV1/SEV2 — `NeedsPostmortem`, `Postmortem`, role assistant.
- Ended resolved — `Resolved`; escalated with `escalation.md` — `Escalate` (handed to the engineering manager).
- Composite `Page` outcome: "An engineer acknowledged (`responder` names on-call or backup), or neither did within their windows." — PageOnCall, PageBackup, Acknowledged.
- Composite `Mitigate` outcome: "`mitigation` records what was done and `confirmedBy` names who confirmed the service is back (commander for SEV1, engineer otherwise), or a form was declined." — RecordMitigation, ByConfirmer, the confirms, Restored.

Actions the source assigns: paging (engine forms), diagnosing (assistant, `Diagnose`), choosing (engineer, `Decide`), mitigating and recording (engineer, `RecordMitigation`), confirming (commander/engineer), drafting the postmortem (assistant, `Postmortem`), escalating (engine, `Escalate`, to the manager). None left to nobody.

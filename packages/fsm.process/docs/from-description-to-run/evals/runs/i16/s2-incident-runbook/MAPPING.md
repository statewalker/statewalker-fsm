# MAPPING — Incident runbook (on-call)

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, `Incident` (root), with one composite `Page`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | the run's input (monitoring is outside the run: it starts it) |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page/PageOnCall` | a person's acknowledgement with a wait (`ackWindowMs`, default 900000) |
| "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageBackup` | a person's acknowledgement with a wait (`ackWindowMs`) |
| (engine) one exit for both acknowledgements | `Page/Acknowledged` | pass-through, event `acknowledged` |
| (engine) one exit for "nobody acknowledged" | `Page/Unacknowledged` | pass-through, event `unacknowledged` |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: writes `escalation.md` (what is handed to the manager), end `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, rediagnose" | `Decide` | a person's choice with text, showing `diagnosis.md` |
| "they say why" | `Decide` `noReason` | asked until given (loop) |
| "the assistant tries again, at most twice" | `Decide` `rediagnose` → `Diagnose`; `noRoundsLeft` | loop, bounded by `rediagnoses` ≤ 2 (three diagnoses in all) |
| "The engineer records what they did." | `Mitigate` | a person's step (`mitigation.actions`) |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate` (`mitigation.serviceBack`), `ConfirmBy` `engineerEnough` | the engineer's confirmation is part of the record; a decision from data |
| "For SEV1 the incident commander must confirm the service is back" | `ConfirmBy` `commanderNeeded`, `Commander` | a decision from data, a person's approval |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes. SEV3 needs no postmortem." | `NeedPostmortem` (`postmortemNeeded`, `noPostmortem`), `Postmortem` | a decision from data, agent work, checked, bounded |
| (engine) the postmortem failed after the service is back | `PostmortemMissing` (`recordedMissing`) | code: `notDone: "postmortem"`, on to the success end |
| "The incident ends as resolved" | `Resolved` (`resolved`) | pass-through, end |
| "false alarm (close the incident)" | `Decide` `falseAlarm` | end |
| "escalated" | `Escalate` `escalated` | end |

## Moved or left out

| sentence | where / why |
| --- | --- |
| "When monitoring raises an alert" | not a state: the alert is the start parameter `alert`; monitoring is the role that starts the run (out of run). No fake: the alert is text the caller passes. |
| "the incident is escalated to the engineering manager" | an outside action: `Escalate` writes `escalation.md` (what is sent to the manager); the manager acts outside the run. |
| "and the runbook stops there" | `escalated` is an end: nothing after it. |
| "(they will fix it now)" | the fix itself is the engineer's work outside the run; `Mitigate` records it (people.md: "a person acting in an outside system and reporting back: a form recording the result"). |
| "(close the incident)" | the `falseAlarm` end; closing it in a tracker is out of scope (no tracker named). |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| on-call does not acknowledge in time | `PageOnCall` `expired` → `PageBackup` |
| on-call declines the page | `PageOnCall` `declined` → `PageBackup` (a responder declining did not act: same as not acknowledging) |
| backup does not acknowledge in time | `PageBackup` `expired` → `Unacknowledged` → `Escalate` → `escalated` |
| backup declines the page | `PageBackup` `declined` → `Unacknowledged` → `Escalate` (`status: "declined"`) |
| the diagnosis breaks its format | `Diagnose` `revise` → `Diagnose`; `checkFailed` on the third (loop, bounded, no person) → root end `checkFailed` (the source has no end for it) |
| the assistant fails or runs out of time (diagnosis) | `failed`, `timedOut` → root end (no source end) |
| engineer chooses rediagnose with a reason | `rediagnose` → `Diagnose`, reason in `feedback` and `facts.reason` (loop, ≤ 2) |
| rediagnose without a reason | `noReason` → `Decide` with `note` (loop, asked until given) |
| rediagnose a third time | `noRoundsLeft` → `Decide` with `note` "No rediagnoses left" (bound; the form keeps its schema) |
| engineer declines Decide / Mitigate | `declined` → `Escalate` (several non-success ends: to the one handing the work on, `escalated`; `status: "declined"`) |
| mitigation record blank | `noNotes` → `Mitigate` (loop, asked until given) |
| engineer says the service is not back | `notBack` → `Mitigate` (loop: record again when it is back) |
| commander rejects ("not back") | `notRestored` → `Mitigate`, reason = the commander's comment (loop) |
| commander declines | `declined` → `Escalate` |
| the postmortem misses a section | `Postmortem` `revise` → `Postmortem`; `checkFailed` on the third → `PostmortemMissing` → `Resolved` (goal met: the service is back) |
| the assistant fails or runs out of time (postmortem) | `failed`, `timedOut` → `PostmortemMissing` → `Resolved` |

Ends: `resolved` (every route: `Mitigate` `mitigated` with `serviceBack: true`; SEV1 through `Commander` `confirmed`; SEV1/SEV2 through `Postmortem` `drafted` or `PostmortemMissing`; SEV3 through `noPostmortem`), `falseAlarm` (only from `Decide`, after a diagnosis), `escalated` (from `Unacknowledged`, `Decide`/`Mitigate`/`Commander` declines; `escalation.md` written on each), engine `checkFailed`/`failed`/`timedOut` (from `Diagnose`).

Outside resources: the alert (start parameter `alert`, text); the engineering manager (gets `escalation.md`). No fixture needed.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (out of run: starts it with `alert`) | — | — |
| onCall | `PageOnCall`; `Decide`, `Mitigate` when it acknowledged | `acknowledged`, `declined`; `mitigate`, `falseAlarm`, `rediagnose`, `noReason`, `noRoundsLeft`, `declined`; `mitigated`, `noNotes`, `notBack`, `declined` |
| backup | `PageBackup`; `Decide`, `Mitigate` when it acknowledged | as onCall |
| assistant (agent) | `Diagnose`, `Postmortem` | `diagnosed`, `revise`, `checkFailed` (the check of its output) / `drafted`, `revise`, `checkFailed` |
| commander (incident commander) | `Commander` | `confirmed`, `notRestored`, `declined` |
| manager (engineering manager, out of run: the `escalated` end) | `Escalate` | `escalated` (the handler) |
| (clock, check, decision) | `PageOnCall`, `PageBackup`, `Acknowledged`, `Unacknowledged`, `ConfirmBy`, `NeedPostmortem`, `PostmortemMissing`, `Resolved` | `expired`, `acknowledged`, `unacknowledged`, `commanderNeeded`, `engineerEnough`, `postmortemNeeded`, `noPostmortem`, `recordedMissing`, `resolved` |

`Decide` and `Mitigate` are addressed to both engineer roles; `responder` (and `answeredBy`) from the acknowledging trigger names who acknowledged in their messages (people.md).

## Goals

- `Incident` "resolved": `Mitigate` (mitigation recorded, service back by the engineer), `ConfirmBy` + `Commander` (SEV1 confirmation), `NeedPostmortem` + `Postmortem` (postmortem.md for SEV1/SEV2), `PostmortemMissing` (`notDone`), `Resolved`.
- `Incident` "falseAlarm": `Decide` (after `Diagnose`).
- `Incident` "escalated": `Escalate` (escalation.md), fed by `Page` (`Unacknowledged`) and the declines of `Decide`, `Mitigate`, `Commander`.
- `Incident` engine ends: `Diagnose`.
- `Page` "responder is onCall or backup": `PageOnCall`, `PageBackup`, `Acknowledged`; "neither acknowledged and why says so": `PageBackup`, `Unacknowledged`.
- Action "page the on-call engineer" / "page the backup": `PageOnCall` (onCall) / `PageBackup` (backup).
- Action "writes diagnosis.md": `Diagnose` (assistant). "tries again": `Diagnose` after `rediagnose` (assistant).
- Action "chooses one of": `Decide` (the acknowledging engineer).
- Action "records what they did": `Mitigate` (the acknowledging engineer).
- Action "must confirm the service is back": `Commander` (commander); "engineer's own confirmation": `Mitigate` (`serviceBack`).
- Action "drafts postmortem.md": `Postmortem` (assistant).
- Action "escalated to the engineering manager": `Escalate` (handler writes escalation.md for the manager).

# MAPPING: Incident runbook (on-call)

One run of `IncidentRunbook` handles one alert. (qN) marks a point the owner answered.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | (start) | the start parameter `alert` |
| "Page the on-call engineer. They must acknowledge within 15 minutes" | `PageOnCall` | a person's step, its form open for 15 minutes |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's step with its own 15 minutes |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | (engine) the one leaf the escalations meet in; `status` says why |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice with text |
| "The engineer records what they did" | `Mitigate` | a person's step: notes and own confirmation in one form |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate`, `CheckSeverity` | the confirmation, then a decision from data |
| "For SEV1 the incident commander must confirm the service is back" | `ConfirmService` | a person's step |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `DraftPostmortem` | agent work, checked, bounded |
| "SEV3 needs no postmortem" | `CheckSeverity` | `sev3` goes past `DraftPostmortem` |
| "The incident ends as resolved, false alarm, or escalated" | `Resolve`, `Decide`, `Escalate` | the three ends; `Resolve` is (engine), where the two resolved routes meet |

## Required contents

| item | carried by |
| --- | --- |
| "the probable cause, the affected services, and a severity from SEV1 to SEV3" | prompt `Diagnose` (three sections), checked by `diagnosed`; the severity line must equal the variable `severity` |
| "from the alert, the diagnosis and the mitigation notes" | inputs of `DraftPostmortem`; prompt `DraftPostmortem` (one section per source; the headings are ours, so a rule can check them), checked by `drafted` |
| "they say why" | `Decide`'s field `reason`, kept in `rediagnoseReason`, read by `Diagnose` |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| the on-call engineer declines the page (q3) | `declined` to `PageBackup` at once |
| the backup engineer declines or does not answer (q3) | `declined`, `expired` to `Escalate` |
| a late acknowledgement | the form expired: it can no longer be answered |
| "at most twice" | loop `Decide` `rediagnose` to `Diagnose`, bounded by the constant `maxRediagnoses`; then the form says none is left, and a further rediagnose is asked again (q1) |
| rediagnose without a reason | `Decide` asked again (loop, unbounded: the engineer may decline) |
| the engineer declines to decide (q4) | `declined` to `Escalate` |
| the engineer declines to mitigate | `declined` to `Decide` (loop, unbounded; the rediagnose count stays) |
| the engineer cannot confirm the service is back | `stillDown` to `Mitigate`, the notes kept (loop, unbounded) |
| blank notes | `Mitigate` asked again (loop, unbounded: the engineer may decline) |
| the commander does not confirm, by answer or by declining (q2) | `notBack` to `Mitigate`, `stillWrong` shown (loop, unbounded: the commander ends it) |
| notBack without saying what is wrong | `ConfirmService` asked again (loop, unbounded) |
| severity changed by a rediagnosis | the latest diagnosis's `severity` rules |
| an agent's file misses a section | `revise` back to the same agent (loop, bounded: the third failed check is `failed`) |
| the assistant cannot work | `failed` end, from `Diagnose` or `DraftPostmortem` |

Two sentences deciding one case: "For SEV1 and SEV2, the assistant drafts `postmortem.md`" and "*false alarm* (close the incident)". The more specific wins: a false alarm has no postmortem, whatever its severity.

Out of scope: how monitoring raises an alert (before the run); what the engineering manager does after the escalation (after the end); the fix itself, which the engineer does outside the run.

Departure: a form's addressee is fixed in the chart, so `Decide` and `Mitigate` address both engineer roles and their message names the one who acknowledged (`acknowledgedBy`).

Stand-ins: the SEV3 row of `Diagnose` is keyed on the path's name, since every generated path starts with the same `alert` and no input tells the SEV3 case apart.

Not run: the two `expired` routes take the source's real 15 minutes, longer than a check waits; they are proved by the routes and the rule cases only. No generated path runs the SEV2 route to its postmortem, an agent's `revise`, or the `failed` end either: the routes and the rule cases cover them.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run) | | |
| on-call engineer | `PageOnCall`, `Decide`, `Mitigate` | `acknowledged` (`PageOnCall`), `declined` (`PageOnCall`), `mitigate`, `falseAlarm`, `rediagnose`, `declined` (`Decide`), `mitigated`, `stillDown`, `declined` (`Mitigate`) |
| backup engineer | `PageBackup`, `Decide`, `Mitigate` | `acknowledged` (`PageBackup`), `declined` (`PageBackup`), and as the on-call engineer once they acknowledged |
| assistant | `Diagnose`, `DraftPostmortem` | `diagnosed`, `drafted` |
| incident commander | `ConfirmService` | `confirmed`, `notBack` |
| engineering manager (out of run: `escalated`) | `Escalate` | |
| (clock) | `PageOnCall`, `PageBackup` | `expired` |
| (check) | `Diagnose`, `DraftPostmortem` | `revise`, `failed` |
| (decision) | `CheckSeverity`, `Resolve`, `Escalate` | `sev1`, `sev2`, `sev3`, `resolved`, `escalated` |

## Goals

- "The incident is resolved" (`resolved`): `Resolve`; "mitigated, confirmed back": `Mitigate`, and `ConfirmService` when SEV1; "with postmortem.md when SEV1 or SEV2": `DraftPostmortem`, sent there by `CheckSeverity`.
- "closed as a false alarm" (`falseAlarm`): `Decide`.
- "escalated to the engineering manager with status saying why" (`escalated`): `Escalate`; `status` from `PageBackup` or `Decide`.
- "the assistant's work failed" (`failed`): `Diagnose`, `DraftPostmortem`.
- "Page the on-call engineer" is `PageOnCall`, the on-call engineer; "page the backup engineer instead" is `PageBackup`, the backup engineer.
- "writes `diagnosis.md`" is `Diagnose`, the assistant; "drafts `postmortem.md`" is `DraftPostmortem`, the assistant.
- "records what they did" is `Mitigate`, the engineer who acknowledged; "must confirm the service is back" is `ConfirmService`, the incident commander.

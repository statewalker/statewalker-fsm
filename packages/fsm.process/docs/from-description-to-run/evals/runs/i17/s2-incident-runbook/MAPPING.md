# MAPPING — incident runbook (on-call)

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, `Incident`.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` (text) | out of run: monitoring starts the run, no fake |
| "Page the on-call engineer. They must acknowledge within 15 minutes." | `PageOnCall` | a person's approval with a window (`ackWindowMs`, default 900000) |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | a person's approval with a window (same parameter) |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: writes `escalation.md` for the manager, ends `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work, checked, bounded |
| "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, rediagnose" | `Decide` | a person's choice with text, showing `diagnosis.md` |
| "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` `rediagnose` back to `Diagnose`, reason in `rediagnoseReason` | loop a person drives, bounded at two rediagnoses |
| "Mitigate. The engineer records what they did." | `Mitigate` | a person's step (questions: what they did) |
| (engine) route the confirmation by severity | `ConfirmBy` | a decision from data (`sev`) |
| "For SEV1 the incident commander must confirm the service is back" | `CommanderConfirm` | a person's approval |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `EngineerConfirm` | a person's approval |
| "For SEV1 and SEV2 … SEV3 needs no postmortem." | `PostmortemNeeded` | a decision from data (`sev`) |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked, bounded |
| (engine) the postmortem failed after the service is back: the goal is met | `NoPostmortem` | pass-through to `resolved`, `postmortemMissing` naming why |

## Required contents

| item | carried by |
| --- | --- |
| diagnosis: "the probable cause" | `Diagnose` prompt and stand-in: heading `## Probable cause`; checked by the `Diagnose` trigger |
| diagnosis: "the affected services" | heading `## Affected services` with at least one `- ` item; checked by the `Diagnose` trigger |
| diagnosis: "a severity from SEV1 to SEV3" | line `Severity: SEVn` in `diagnosis.md` and the variable `severity`, equal; checked by the trigger, normalised into `sev` |
| postmortem "from the alert" | heading `## Alert` in `postmortem.md`; input variable `alert` |
| postmortem "the diagnosis" | heading `## Diagnosis`; input file `diagnosis.md` |
| postmortem "the mitigation notes" | heading `## Mitigation`; input variable `mitigation` (assigned by `Mitigate`'s trigger) |

## Otherwise, ends, loops

| row | route |
| --- | --- |
| on-call does not acknowledge in 15 minutes (`expired`), or rejects / declines the page (`decline`) | `PageOnCall` → `PageBackup`; paths `sev1-backup` (expired), `sev3-no-postmortem` (decline) |
| backup does not acknowledge (`expired`) or declines | `PageBackup` → `Escalate`, `status` `unacknowledged`; path `escalated-unacknowledged` |
| the engineer declines `Decide`, `Mitigate`, `EngineerConfirm`; the commander declines `CommanderConfirm` | the source's non-success end handing the work on: `Escalate`, `status` `declined`; path `decide-declined` (the others share it, listed in RESULT.md) |
| "rediagnose": the engineer says why | `Decide` `rediagnose` → `Diagnose` (loop), reason as `facts.reason` and `rediagnoseReason` |
| rediagnose with no reason given | `Decide` `unusable` → `Decide` with a note (asked until given); path `rediagnose-bound` |
| "at most twice": a third rediagnose | `Decide` `noRoundsLeft` → `Decide` ("No rounds left"); path `rediagnose-bound`, its `visits` |
| the diagnosis breaks its format (missing heading, severity not SEV1–3, file and variable disagree, unchanged after a rediagnose) | `Diagnose` `revise` → `Diagnose`; `checkFailed` on the third; paths `diagnose-wrong-once`, `diagnose-bound` |
| the commander or engineer rejects: the service is not back | `CommanderConfirm` / `EngineerConfirm` `notBack` → `Mitigate`, the comment as reason (a reject the source routes nowhere goes back to the step that made the work); path `sev1-backup` |
| the postmortem breaks its format | `Postmortem` `revise` → `Postmortem`; `checkFailed` on the third → `NoPostmortem` → `resolved`; path `postmortem-bound` |
| an agent fails or runs out of time: `Diagnose` | `failed` / `timedOut` out of the root (failure of the run); untested (no honest input makes the stand-in fail) |
| an agent fails or runs out of time: `Postmortem` | → `NoPostmortem` → `resolved` (the service is back: goal met), untested |
| end `resolved` | every route in: service confirmed back (`CommanderConfirm` or `EngineerConfirm` approved); SEV1/SEV2: `postmortem.md` written or `postmortemMissing` set; paths `sev2-resolved`, `sev1-backup`, `sev3-no-postmortem`, `postmortem-bound` |
| end `falseAlarm` | `Decide` chose false alarm; path `false-alarm` |
| end `escalated` | `Escalate` wrote `escalation.md` naming `status`; paths `escalated-unacknowledged`, `decide-declined` |
| "the runbook stops there" | `escalated` is an end: nothing after it |
| what the manager does after escalation; how the alert is raised | out of scope: after the end / before the start |

## Two sentences, one case

| sentences | order chosen |
| --- | --- |
| "For SEV1 the incident commander must confirm" vs "the engineer's own confirmation is enough" (SEV2/3) | exclusive by severity: `ConfirmBy` routes `sev1` / `other`; paths `sev1-backup`, `sev2-resolved` |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring | (out of run: starts it with `alert`) | — |
| onCall | `PageOnCall`, `Decide`, `Mitigate`, `EngineerConfirm` | `acknowledged`, `decline` (`PageOnCall`), `mitigate`, `falseAlarm`, `rediagnose`, `decline`, `recorded`, `confirmed`, `notBack` |
| backup | `PageBackup`, `Decide`, `Mitigate`, `EngineerConfirm` | `acknowledged`, `decline` (`PageBackup`), and the same as onCall in later states when they acknowledged |
| assistant | `Diagnose`, `Postmortem` | `diagnosed`, `resolved` (`Postmortem`, after its check) |
| incidentCommander | `CommanderConfirm` | `confirmed`, `notBack`, `decline` |
| engineeringManager | `Escalate` (out of run: receives `escalation.md`) | — |
| (check, decision, clock) | `PageOnCall`, `PageBackup`, `Decide`, `Diagnose`, `Postmortem`, `ConfirmBy`, `PostmortemNeeded` | `expired`, `unusable`, `noRoundsLeft`, `revise`, `checkFailed`, `sev1`, `other`, `needed`, `resolved` (`PostmortemNeeded`) |
| (handler) | `Escalate`, `NoPostmortem` | `escalated`, `resolved` (`NoPostmortem`) |

"The engineer who acknowledged": `Decide`, `Mitigate`, `EngineerConfirm` address both `onCall` and `backup`; `PageOnCall`/`PageBackup` assign `engineer` and the messages name it.

## Goals

- `Incident` outcome "resolved: the service is confirmed back": `Mitigate` (notes), `CommanderConfirm` (SEV1) or `EngineerConfirm` (SEV2/3), routed by `ConfirmBy`.
- "SEV1/SEV2: `postmortem.md` holds alert, diagnosis and mitigation": `PostmortemNeeded`, `Postmortem`; else `NoPostmortem` sets `postmortemMissing`.
- "`diagnosis.md` names cause, services, severity" (read by every later step): `Diagnose`.
- "falseAlarm: the engineer closed it": `Decide`.
- "escalated: `escalation.md` tells the manager why": `PageOnCall`, `PageBackup` (nobody acknowledged), declines; `Escalate` writes it.
- Actions: page the on-call → `PageOnCall` (onCall); page the backup → `PageBackup` (backup); escalate to the manager → `Escalate` (handler, file for engineeringManager); diagnose → `Diagnose` (assistant); record mitigation → `Mitigate` (engineer); confirm → `CommanderConfirm` (incidentCommander) / `EngineerConfirm` (engineer); draft the postmortem → `Postmortem` (assistant).

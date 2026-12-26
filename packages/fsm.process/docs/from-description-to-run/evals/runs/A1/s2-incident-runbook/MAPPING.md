# MAPPING: incident runbook → `IncidentRunbook`

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, flat: its states share only root cells, so no composite.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | the run's input |
| "Page the on-call engineer. They must acknowledge within 15 minutes" | `PagePrimary` | a person's acknowledgement (approval form) with a timer of 15 minutes (`after`) |
| "If nobody acknowledges in time, page the backup engineer instead" | `PageBackup` | the same, for the backup engineer; `after` 15 minutes |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | a composed file, `escalation.md` (the hand-over: cause, alert, any diagnosis), then the end `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` | agent work; its table checks the required contents; bounded (`rounds` of 3) |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` | a person's choice, the diagnosis shown in the form |
| "The engineer records what they did" | `Mitigate` | a person's form (`notes`) |
| "For SEV1 the incident commander must confirm …; for SEV2 and SEV3 the engineer's own confirmation is enough" | `ChooseConfirmer` (engine) | a decision from data (`severity`) |
| "the incident commander must confirm the service is back" | `ConfirmByCommander` | a person's approval |
| "the engineer's own confirmation is enough" | `ConfirmByEngineer` | a person's approval |
| "For SEV1 and SEV2 …. SEV3 needs no postmortem" | `PostmortemDue` (engine) | a decision from data (`severity`) |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work; its table checks a section per source; bounded (`rounds` of 3) |
| "The incident ends as resolved" | `Close` (engine) | a join: every way to a restored service (postmortem written, not needed, missing) leaves by the one end `resolved` |

## Sentences moved or left out

| source | where and why |
| --- | --- |
| "Page" (how the page is delivered) | the open form is the page; its delivery (phone, chat) is the host's, out of scope: the source names no paging system |
| "escalated to the engineering manager" | the manager's own work follows the end: out of scope ("the runbook stops there"); they get `escalation.md` |
| "the engineer who acknowledged" | variable `acknowledgedBy`, shown in the later forms, which address both engineers' roles |

## Required contents

| item | carried by |
| --- | --- |
| `diagnosis.md`: probable cause | the prompt's section `## Probable cause`, checked by `Diagnose`'s rule |
| `diagnosis.md`: affected services | section `## Affected services` and variable `services`, each named in the file |
| `diagnosis.md`: severity SEV1 to SEV3 | section `## Severity` and variable `severity` (an enum), the same value in the file |
| `postmortem.md` from the alert, the diagnosis, the mitigation notes | sections `## Alert`, `## Diagnosis`, `## Mitigation`; inputs `alert`, `diagnosis.md`, `mitigation` |

## Otherwise, done when, loops, ends

| row | route |
| --- | --- |
| nobody acknowledges `PagePrimary` in 15 minutes, or the engineer declines | `expired` / `passed` → `PageBackup` |
| nobody acknowledges `PageBackup` in 15 minutes, or the engineer declines | `expired` / `passed` → `Escalate` |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again" | `rediagnose` → `Diagnose`, the why in `correction` and as the reason; without a why the form is asked again |
| "at most twice" | counter `rediagnoses` against `maxRediagnoses` (2): three diagnoses in all; a third request is asked again (owner: A), case in `cases.json` |
| "*false alarm* (close the incident)" | `falseAlarm` end |
| the confirmer says the service is not back (source silent) | `notBack` → `Mitigate`, the comment as reason; loop through persons, unbounded (each can decline) |
| the engineer or the commander declines a form after the acknowledgement (source silent) | `declined` → `Escalate`, `declinedStep` naming the step |
| the diagnosis never passes its check, or the assistant fails | `revise` back to `Diagnose`; `checkFailed` after 3 calls, or `failed` → `Escalate` (owner: B) |
| the postmortem never passes its check, or the assistant fails | `checkFailed`, `failed` → `Close`: the service is back, so still `resolved`, `postmortem` staying `missing` |
| done when: service back | `ConfirmByCommander` (`SEV1`) or `ConfirmByEngineer` (`SEV2`, `SEV3`) sends `confirmed` |
| ends | `resolved`, `falseAlarm`, `escalated`: "The incident ends as resolved, false alarm, or escalated" |

Outside resources: none (the alert's text is a parameter); no fakes.

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `IncidentRunbook`, parameter `alert`) | | |
| on-call engineer | `PagePrimary` | `acknowledged` (`PagePrimary`), `passed` (`PagePrimary`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `passed` (`PageBackup`) |
| engineer (whichever of the two acknowledged) | `Decide`, `Mitigate`, `ConfirmByEngineer` | `mitigate`, `falseAlarm`, `rediagnose`, `declined`, `recorded`, `confirmed`, `notBack` |
| incident commander | `ConfirmByCommander` | `confirmed`, `notBack`, `declined` |
| assistant | `Diagnose`, `Postmortem` | |
| engineering manager (out of run: `escalated`) | | |
| (check) | `Diagnose`, `Postmortem` | `diagnosed`, `written`, `revise`, `checkFailed` |
| (clock) | `PagePrimary`, `PageBackup` | `expired` |
| (decision) | `ChooseConfirmer`, `PostmortemDue` | `commanderNeeded`, `engineerEnough`, `due`, `notNeeded` |
| (handler) | `Escalate` | `escalated` |
| (join) | `Close` | `resolved` |

## Goals

- `IncidentRunbook`'s outcome, "the service is confirmed back" (`resolved`): `ConfirmByCommander` for SEV1, `ConfirmByEngineer` for SEV2 and SEV3; `Close` ends it.
- "for SEV1 and SEV2 postmortem.md is written, or `postmortem` says it is missing" (`resolved`): `PostmortemDue`, `Postmortem`.
- "the engineer judged the alert a false alarm" (`falseAlarm`): `Decide`.
- "escalation.md hands the incident to the engineering manager" (`escalated`): `Escalate`, from `PagePrimary` and `PageBackup` (nobody acknowledged), `Diagnose` (no usable diagnosis), `Decide`, `Mitigate`, `ConfirmByCommander`, `ConfirmByEngineer` (a declined step).
- Actions: "page" → the forms of `PagePrimary` (on-call engineer) and `PageBackup` (backup engineer); "writes `diagnosis.md`" → `Diagnose` (assistant); "chooses" → `Decide` (engineer); "records what they did" → `Mitigate` (engineer); "confirm" → `ConfirmByCommander` (incident commander), `ConfirmByEngineer` (engineer); "drafts `postmortem.md`" → `Postmortem` (assistant); "escalated" → `Escalate` (engineering manager receives it).

# MAPPING: Incident runbook (on-call)

Source: `evals/scenarios/s2-incident-runbook/source.md`. One process, `Incident`; one run per alert.

## Stages

| source | state | kind |
| --- | --- | --- |
| "When monitoring raises an alert" | the start of `Incident` | the start: the alert is the required parameter `alert` |
| "Page the on-call engineer. They must acknowledge within 15 minutes" | `Acknowledge` / `PageOnCall` | a person's step with a wait: an approval, `after` 15m |
| "If nobody acknowledges in time, page the backup engineer instead" | `Acknowledge` / `PageBackup` | a person's step with a wait: an approval, `after` 15m |
| "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | a composed file, `escalation.md`, handed to the manager; then the end |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3" | `Assess` / `Diagnose` | agent work, checked by its table; bounded (`rounds`) |
| "The engineer who acknowledged reads the diagnosis and chooses one of" | `Assess` / `Decide` | a person's choice, the diagnosis shown in the form |
| "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` to `Diagnose` | loop through a person, counter `rediagnoses`, bound `maxRediagnoses` |
| "The engineer records what they did" | `Restore` / `Mitigate` | a person's form: `mitigationNotes` |
| "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigate` | the same form's `serviceBack`, required true for SEV2 and SEV3 |
| "For SEV1 the incident commander must confirm the service is back" | `Restore` / `ConfirmService` | a person's approval |
| (engine) serves "For SEV1 …; for SEV2 and SEV3 …" and "SEV3 needs no postmortem" | `RouteBySeverity` | a decision from data on `severity` |
| "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work, checked by its table; bounded (`rounds`) |
| (engine) serves "The incident ends as resolved" | `Close` | a decision joining the resolved routes; sets `postmortemStatus` |

## Moved or left out

| sentence | where, why |
| --- | --- |
| "Page" (the act of paging) | the form addressed to the role is the page; a pager integration is `out of scope`: the source names no system |
| "escalated to the engineering manager" | `escalation.md` is what would be sent; the manager acts after the end, `out of scope`: "the runbook stops there" |
| "mitigate (they will fix it now)" | the fix itself is done by the engineer outside the run; `Mitigate` records it |

## Required contents

| item | carried to its writer by |
| --- | --- |
| diagnosis: probable cause, affected services, severity | the prompt `Diagnose.md`; three headings, `severity` (enum) and `affectedServices` checked by the rule for `diagnosed` |
| postmortem: from the alert, the diagnosis, the mitigation notes | inputs `alert`, `diagnosis.md`, `mitigationNotes` and the prompt `Postmortem.md`; one heading per source, checked by the rule for `drafted` |

## Done when

| kind | rule |
| --- | --- |
| page acknowledged | `forms.pageOnCall` or `forms.pageBackup` answered `approve` within 15m |
| diagnosis made | `Diagnose`: `diagnosed` |
| rediagnosis asked | `Decide`: `rediagnose` needs `why` and a rediagnosis left |
| mitigated, SEV1 | `Mitigate`: `recorded`, then `ConfirmService`: `confirmed` |
| mitigated, SEV2 and SEV3 | `Mitigate`: `recorded` with `serviceBack` true |
| postmortem drafted | `Postmortem`: `drafted` |

## Otherwise, loops

| row | route |
| --- | --- |
| nobody acknowledges in 15m, or the page is turned down | `unacknowledged` (timer) or `passedOn`: `PageOnCall` to `PageBackup`, `PageBackup` to `Escalate` |
| the diagnosis is wrong | `rediagnose` back to `Diagnose`, `feedback` as input and reason; at most twice, so three diagnoses in all |
| both rediagnoses used, rediagnose chosen again | the form asks again (`reask`): only `mitigate` or `falseAlarm` (owner) |
| rediagnose without a reason | the form asks again (`reask`) |
| SEV2 or SEV3 recorded while the service is not back | the form asks again (`reask`) |
| the commander says the service is not back | `stillDown` back to `Mitigate`, unbounded (owner); `commanderNote` shown there |
| the engineer or the commander closes a form | `steppedOut` to `Escalate`, `handOff` saying why (owner) |
| the diagnosis fails its check | `revise` back to `Diagnose`; `checkFailed` after three calls goes to `Escalate`: the source gives an incident three ends only |
| the diagnosing agent fails | `failed` to `Escalate`, for the same reason |
| the postmortem fails its check, or its agent fails | `revise` back to `Postmortem`; then `checkFailed` or `failed` to `Close`: the service is back, `postmortemStatus` is "missing" |

Two sentences deciding one case differently: none.

## Outside resources

| resource | in the run |
| --- | --- |
| monitoring | the `alert` parameter: text, no fake |
| the service itself | seen by people only; no agent touches it |

## Cast

| role | states | sends |
| --- | --- | --- |
| monitoring (starts the run: `Incident`) | | |
| on-call engineer | `PageOnCall` | `acknowledged` (`PageOnCall`), `passedOn` (`PageOnCall`) |
| backup engineer | `PageBackup` | `acknowledged` (`PageBackup`), `passedOn` (`PageBackup`) |
| on-call engineer / backup engineer | `Decide`, `Mitigate` | `mitigate`, `falseAlarm`, `rediagnose`, `steppedOut` (`Decide`, `Mitigate`), `recorded` |
| incident commander | `ConfirmService` | `confirmed`, `stillDown`, `steppedOut` (`ConfirmService`) |
| assistant | `Diagnose`, `Postmortem` | |
| engineering manager (out of run: `escalated`) | `Escalate` | |
| (check) | `Diagnose`, `Postmortem` | `diagnosed`, `drafted`, `revise`, `checkFailed` |
| (decision) | `RouteBySeverity`, `Close` | `sev1`, `sev2`, `sev3`, `resolved` |
| (handler) | `Escalate` | `escalated` |
| (clock) | `PageOnCall`, `PageBackup` | `unacknowledged` |

## Goals

- `Incident`, "the incident is resolved, with severity, mitigationNotes and postmortemStatus" (`resolved`): `Assess` (severity), `Restore` (mitigationNotes, the service confirmed back), `Postmortem` (postmortem.md, when SEV1 or SEV2), `Close` (postmortemStatus).
- `Incident`, "closed as a false alarm on diagnosis.md" (`falseAlarm`): `Assess`.
- `Incident`, "handed to the engineering manager in escalation.md" (`escalated`): `Acknowledge` (nobody acknowledged), `Assess` or `Restore` (someone stepped out), `Assess` (no usable diagnosis), `Escalate` (escalation.md).
- `Acknowledge`, "acknowledgedBy names the engineer who acknowledged": `PageOnCall`, `PageBackup`.
- `Assess`, "diagnosis.md and severity": `Diagnose`; "the engineer decided on": `Decide`.
- `Restore`, "mitigationNotes" and the engineer's confirmation for SEV2 and SEV3: `Mitigate`; "by the incident commander for SEV1": `RouteBySeverity`, `ConfirmService`.
- Action "page the on-call engineer", "page the backup engineer": `PageOnCall`, `PageBackup` (the forms).
- Action "the assistant tries again": `Diagnose`, assistant.
- Action "drafts postmortem.md": `Postmortem`, assistant.
- Action "escalated to the engineering manager": `Escalate`, `(handler)`.

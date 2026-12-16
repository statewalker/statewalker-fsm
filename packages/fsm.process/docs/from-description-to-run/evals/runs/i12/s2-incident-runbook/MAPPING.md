# MAPPING: Incident runbook → process `Incident`

One process, `Incident`, no children. Start parameters: `alert` (the monitoring alert's text), `ackWindowMs` (default 900000 = 15 minutes; paths shorten it).

## Stages

| # | Source (quoted) | State | Kind | Notes |
| --- | --- | --- | --- | --- |
| 0 | "When monitoring raises an alert:" | start parameter `alert` | start | The alert starts the run; monitoring itself is outside the run (outside resource: its alert text). |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page/PageOnCall` | a person's step + a wait | `approval` form `ack` addressed to role `onCall` (an acknowledgement; its reject read as a decline), clock trigger on `ackWindowMs`. Events `acknowledged`, `expired`, `declined`. |
| 1a | "If nobody acknowledges in time, page the backup engineer instead" | `Page/PageBackup` | a person's step + a wait | Same form for role `backup`. `expired` and `declined` of PageOnCall both go here (a responder who declines did not act). |
| 1b | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there." | `Page` exits `notAcknowledged`/`declined` → `Escalate` → end `escalated` | code | The engineering manager is `out of run`: the run stops at end `escalated`; `Escalate` writes `escalation.md` for them. |
| 2 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work | One agent state, a checklist of three parts: `## Probable cause`, `## Affected services`, a line `Severity: SEV1|SEV2|SEV3`. Trigger checks the three and assigns `severity`. |
| 2a | (engine) check of 2 sends the work back | `Diagnose:incomplete` → `Diagnose` | loop, no person | Bounded: `diagnoseTries`, `checkFailed` on the third failed check, ends the root on `checkFailed` (the source gives no end for it). |
| 3 | "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate …, false alarm …, or rediagnose" | `Decide` | a person's choice | `questions` form `decision` (`decision` enum + optional `reason`), addressed to roles `onCall`, `backup`; the message names who acknowledged (`responder`, from the ack form's `answeredBy`). Shows `diagnosis.md`. |
| 3a | "mitigate (they will fix it now)" | `Decide:mitigate` → `Mitigate` | route | |
| 3b | "false alarm (close the incident)" | `Decide:falseAlarm` → end `falseAlarm` | route to end | |
| 3c | "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide:rediagnose` → `Diagnose` | loop a person drives, bounded | Reason → `rediagnoseReason` (input of Diagnose) and `facts.reason`. "At most twice": two rediagnoses, three diagnoses in all. Counted in `rediagnoses`. A third rediagnose → `limitReached` back to `Decide` with note "No rediagnoses left". |
| 3d | "they say why" | `Decide:unclear` → `Decide` | asked until given (loop) | Rediagnose with an empty reason is asked again with a note. |
| 4 | "The engineer records what they did." | `Mitigate/RecordMitigation` | a person's step | `questions` form `mitigation` (`actions`, minLength 1), roles `onCall`, `backup`. Assigns `mitigation`. |
| 4a | "For SEV1 the incident commander must confirm the service is back; for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigate/BySeverity` | decision from data | `severity` SEV1 → `CommanderConfirm`; SEV2/SEV3 → `EngineerConfirm`. |
| 4b | "the incident commander must confirm the service is back" | `Mitigate/CommanderConfirm` | a person's approval | Role `incidentCommander`. Approve → `Restored`; reject ("not back") → `RecordMitigation` with the comment as reason. |
| 4c | "the engineer's own confirmation is enough" | `Mitigate/EngineerConfirm` | a person's approval | Roles `onCall`, `backup`. Approve → `Restored`; reject → `RecordMitigation`. |
| 4d | (engine) one exit for both confirmations | `Mitigate/Restored` | pass-through | Sends `mitigated`. |
| 5 | "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes. SEV3 needs no postmortem." | `NeedsPostmortem` (decision) + `Postmortem` (agent) | decision + agent work | SEV1/SEV2 → `Postmortem`; SEV3 → `Resolved`. Postmortem inputs: `alert`, `diagnosis.md`, `mitigation`; output `postmortem.md` with `## Alert`, `## Diagnosis`, `## Mitigation`. |
| 6 | "The incident ends as resolved, false alarm, or escalated." | ends `resolved` (via `Resolved`), `falseAlarm`, `escalated` (via `Escalate`) | ends | |
| 6a | (engine) one exit for resolved | `Resolved` | code | Assigns `postmortemStatus`: `drafted`, `notNeeded` or `missing`. |

## Sentences moved or left out
- "When monitoring raises an alert" — the raising is outside the run; the alert's text is the start parameter `alert`.
- "the runbook stops there" — the end `escalated`; what the manager then does is out of scope (after the process ends).
- "(they will fix it now)" — the fixing itself happens outside the run; the run records it in step 4.

## Required contents (lists)
- `diagnosis.md`: probable cause (`## Probable cause`), affected services (`## Affected services`), severity (`Severity: SEVn`) — written by `Diagnose`, checked by its trigger; `severity` variable carries it to `BySeverity` and `NeedsPostmortem`.
- `postmortem.md`: from the alert (`alert` variable), the diagnosis (`diagnosis.md`), the mitigation notes (`mitigation` variable) — written by `Postmortem`, one section per source asked by its prompt; the trigger checks the file exists. A `Postmortem` agent failure or timeout goes to `Resolved` with `postmortemStatus: "missing"`: the service is back, the source's goal met (engine route, common sense).
- `mitigation`: what the engineer did (`actions`), from `RecordMitigation`.

## "Done when" / checks
- diagnosis.md has the three parts → `Diagnose` trigger.
- postmortem.md written → `Postmortem` trigger. The three sections are asked by the prompt only: nothing later reads them (patterns.md: a soft rule stays in the prompt).
- service is back (SEV1: commander, SEV2/3: engineer) → `CommanderConfirm` / `EngineerConfirm` triggers.

## Otherwise / if not
- "If nobody acknowledges in time" → `PageOnCall:expired` → `PageBackup`.
- "if the backup does not acknowledge … either" → `PageBackup:expired` → `Escalate`.
- Commander / engineer says the service is not back (source silent) → back to `RecordMitigation` with the reason (patterns: reject sends the work back).
- Rediagnose past two → `Decide:limitReached` back to `Decide`.

## Ends
| End | Source requires | Routes into it | Check |
| --- | --- | --- | --- |
| `resolved` | service confirmed back (commander for SEV1); a postmortem for SEV1/SEV2 | `Resolved` after `Postmortem` or `NeedsPostmortem:notNeeded` | `vars.mitigationConfirmedBy`, `postmortemStatus`, `files.postmortem.md` |
| `falseAlarm` | incident closed | `Decide:falseAlarm` | `vars.decision` |
| `escalated` | escalated to the engineering manager | `Page` not acknowledged by backup, any decline after acknowledgement | `escalation.md` names the engineering manager and the reason |
| `checkFailed` (engine-added) | — | `Diagnose` check failing 3 times | |
| `failed`, `timedOut` (engine) | — | `Diagnose` agent failure / timeout | |

## Loops
- `Diagnose` ↔ check (`incomplete`), no person, bounded at 3 attempts → `checkFailed`.
- `Decide` → `Diagnose` → `Decide` (rediagnose), bounded at 2 rediagnoses.
- `Decide` asked until a rediagnose has a reason (`unclear`).
- `RecordMitigation` → confirm → reject → `RecordMitigation`, driven by a person, unbounded.

## Declines
- `PageOnCall` decline → `PageBackup` (did not acknowledge).
- `PageBackup` decline → `Escalate` (did not acknowledge).
- `Decide`, `RecordMitigation`, `CommanderConfirm`, `EngineerConfirm` decline → `Escalate` (the non-success end that hands the work on), `escalationReason` saying which form was declined.

## People
- On-call engineer: role `onCall` (`PageOnCall`, then `Decide`, `RecordMitigation`, `EngineerConfirm` with `backup`).
- Backup engineer: role `backup`.
- "The engineer who acknowledged": addressees are roles only, so the later forms address `onCall` and `backup`, the message naming `responder` (who answered the ack form).
- Incident commander: role `incidentCommander` (`CommanderConfirm`).
- Engineering manager: `out of run`, the run stops at `escalated` (`escalation.md` for them).
- The assistant: agent states `Diagnose`, `Postmortem`.

## Outside resources
- The monitoring alert → start parameter `alert` (text). No fixture needed: the alert text is the whole resource.

## Goals
Root outcome: "The incident ends resolved (service confirmed back, postmortem drafted for SEV1/SEV2), as a false alarm, or escalated to the engineering manager (escalation.md)."
- someone acknowledged the page, or nobody did → `Page`
- diagnosis.md with cause, services, severity → `Diagnose`
- the engineer's choice (mitigate / false alarm / rediagnose) → `Decide`
- service confirmed back by the role the severity needs → `Mitigate`
- whether a postmortem is needed → `NeedsPostmortem`
- postmortem.md drafted for SEV1/SEV2 → `Postmortem`
- resolved with a postmortem status → `Resolved`
- escalation.md for the engineering manager → `Escalate`

`Page` outcome: "`responder` names who acknowledged, or nobody acknowledged" → `PageOnCall`, `PageBackup`.
`Mitigate` outcome: "`mitigation` holds what was done and `mitigationConfirmedBy` names who confirmed the service is back" → `RecordMitigation`, `BySeverity`, `CommanderConfirm`, `EngineerConfirm`, `Restored`.

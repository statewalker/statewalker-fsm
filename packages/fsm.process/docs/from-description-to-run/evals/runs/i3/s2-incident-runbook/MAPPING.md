# MAPPING — Incident runbook → `Incident`

One process, `Incident` (root). No children: nothing in the source is per item or parallel.

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | start parameter `alert` | outside resource (the monitoring system starts the run) |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page` / `PageOnCall` | a person's step with a wait (deadline `ackWindowMs`, default 15 min) |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `Page` / `PageBackup` | a person's step with a wait (same window) |
| 3 | "if the backup does not acknowledge within 15 minutes either" | `Page` / `Unacknowledged` (engine) | pass-through: both no-answer paths of `PageBackup` leave `Page` through one event |
| 4 | "the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: records the escalation (`escalation.md`, variable `escalation`); end `escalated` |
| 5 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work (file `diagnosis.md`, variable `severity`) |
| 6 | "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, rediagnose" | `Decide` | a person's choice with text (`questions` + `decision` enum + `reason`) |
| 7 | "false alarm (close the incident)" | `Decide` → end `falseAlarm` | end |
| 8 | "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` → `Diagnose` | loop, bounded: `round` counts rediagnoses; after 2 the form `decideLast` no longer offers rediagnose |
| 9 | "Mitigate. The engineer records what they did." | `Mitigation` / `Mitigate` | a person's step (form `actions`) |
| 10 | "For SEV1 the incident commander must confirm … for SEV2 and SEV3 the engineer's own confirmation is enough" | `Mitigation` / `SeverityRoute` | decision from data (`severity`) |
| 11 | "the incident commander must confirm the service is back" | `Mitigation` / `CommanderConfirm` | a person's approval (addressee role `incidentCommander`) |
| 12 | "the engineer's own confirmation is enough" | `Mitigation` / `EngineerConfirm` | a person's approval (the responder) |
| 13 | (engine) serves "confirm the service is back" — both confirmations leave `Mitigation` through one event | `Mitigation` / `Restored` | pass-through |
| 14 | "For SEV1 and SEV2 … SEV3 needs no postmortem." | `PostmortemRoute` | decision from data (`severity`) |
| 15 | "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Postmortem` | agent work (file `postmortem.md`) |
| 16 | "The incident ends as resolved" | `Resolve` (engine) | code: writes `resolution` (severity, whether a postmortem exists); end `resolved` |

## Ends (root events)

- `resolved` — via `Resolve` (SEV1 after commander confirm + postmortem; SEV2 after own confirm + postmortem; SEV3 after own confirm, no postmortem).
- `falseAlarm` — `Decide` chose false alarm.
- `escalated` — nobody acknowledged (on-call and backup), or the assistant could not diagnose (decision, see below).
- `cancelled` — a person declined the `Decide`, `Mitigate` or a confirmation form (the skill's default for declines).

## Loops

- **Rediagnose** (`Decide` → `Diagnose` → `Decide`), at most twice: `round` 0, 1, 2; at `round` = 2 the form `decideLast` (mitigate / false alarm only) replaces `decide`.
- **Confirmation refused** (`CommanderConfirm`/`EngineerConfirm` reject → `Mitigate`): the service is not back; the engineer records further actions. Unbounded (a person drives it). The source is silent here (decision, see below).

## Outside resources

- **The monitoring alert**: start parameter `alert` (string, the alert text). The agent reads it from the variable.
- **People** (on-call, backup, incident commander, engineering manager): form addressees by role; names are optional parameters `oncall`, `backup`, used in messages only.
- **Paging / notification system**: not callable from code; the forms are the pages. The escalation to the manager is written as `escalation.md` (an output for a person or a later system).
- **Timer**: `ackWindowMs` parameter (default 15 min in code; tests pass 1000).

## Decisions where the source is silent

- A page **declined** by the paged engineer counts as "not acknowledged": on-call decline → page backup; backup decline → escalate.
- **Diagnose fails** (alert unreadable): escalate to the engineering manager (the runbook's stop for "nobody can handle this").
- **Postmortem fails** (mitigation notes say nothing): the incident is still resolved; `resolution.postmortem` is `false`.
- **Confirmation refused**: back to `Mitigate`.
- Declines of `Decide`, `Mitigate`, confirmations → `cancelled`.

## Goals

`Incident` outcome: "The incident is resolved (service confirmed back, postmortem drafted for SEV1/SEV2), closed as a false alarm, or escalated to the engineering manager."

- An engineer owns the incident (or nobody does) → `Page` (`PageOnCall`, `PageBackup`, `Unacknowledged`).
- Escalated to the engineering manager → `Escalate`.
- A diagnosis with cause, services, severity → `Diagnose`.
- The engineer's verdict on the diagnosis (mitigate / false alarm / rediagnose) → `Decide`.
- Service confirmed back by the right person → `Mitigation` (`Mitigate`, `SeverityRoute`, `CommanderConfirm`, `EngineerConfirm`, `Restored`).
- Postmortem drafted for SEV1/SEV2 → `PostmortemRoute`, `Postmortem`.
- Recorded as resolved → `Resolve`.

`Page` outcome: "An engineer acknowledged, or nobody did." → `PageOnCall` (on-call acknowledged), `PageBackup` (backup acknowledged), `Unacknowledged` (nobody did).

`Mitigation` outcome: "The service is confirmed back by the incident commander (SEV1) or the engineer (SEV2/SEV3)." → `Mitigate` (what was done), `SeverityRoute` (who confirms), `CommanderConfirm` / `EngineerConfirm` (the confirmation), `Restored` (one exit).

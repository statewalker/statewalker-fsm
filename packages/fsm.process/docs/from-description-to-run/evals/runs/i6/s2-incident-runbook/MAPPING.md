# MAPPING: Incident runbook → process `Incident`

One root process, `Incident`, no children. The alert is the start parameter `alert` (the run starts
when monitoring raises it).

## Stages

| # | Source (quoted) | State | Kind |
| --- | --- | --- | --- |
| 0 | "When monitoring raises an alert" | parameter `alert` (text of the alert) | start parameter (outside resource: the monitoring system) |
| 1 | "Page the on-call engineer. They must acknowledge within 15 minutes." | `Page/PageOnCall` (form `ack`, clock `ackWindowMs`, fallback 15 min) | a person's step + a wait |
| 2 | "If nobody acknowledges in time, page the backup engineer instead" | `PageOnCall` → `expired` → `Page/PageBackup` (form `backupAck`, same window) | a wait, then a person's step |
| 3 | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `PageBackup` → `expired` → `Escalate` (writes `escalation.md`) → end `escalated` | code + end |
| 4 | "The assistant (an AI agent) reads the alert and writes `diagnosis.md`" | `Diagnose` (agent, input `alert`) | agent work |
| 4a | "the probable cause" | `diagnosis.md` line `Probable cause:` | item of 4 |
| 4b | "the affected services" | `diagnosis.md` line `Affected services:` | item of 4 |
| 4c | "a severity from SEV1 to SEV3" | `diagnosis.md` line `Severity:` and output variable `severity` | item of 4 |
| 5 | "The engineer who acknowledged reads the diagnosis and chooses one of" | `Decide` (form `decision`, shows `diagnosis.md`, addressed to the acknowledging engineer named in `responder`) | a person's decision |
| 5a | "*mitigate* (they will fix it now)" | `Decide` → `mitigate` → `Mitigate` | branch |
| 5b | "*false alarm* (close the incident)" | `Decide` → `falseAlarm` → end `falseAlarm` | branch + end |
| 5c | "*rediagnose* (the diagnosis is wrong; they say why and the assistant tries again" | `Decide` → `rediagnose` (reason = `facts.reason`, into Diagnose's next prompt) → `Diagnose` | loop |
| 5d | "they say why" | `Decide` → `unusable` → `Decide` when rediagnose comes without a reason | loop (asked until given) |
| 5e | "at most twice" | variable `round` (1 = first diagnosis; `Decide` assigns `round + 1`); a third rediagnose → `limit` → `Decide` again | bound |
| 6 | "The engineer records what they did." | `Mitigate/RecordMitigation` (form `mitigation`, variable `mitigation`) | a person's step |
| 6a | "For SEV1 the incident commander must confirm the service is back" | `Mitigate/BySeverity` → `sev1` → `Mitigate/CommanderConfirm` (approval, role `incidentCommander`) | decision from data + a person's step |
| 6b | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `BySeverity` → `sev2or3` → `Mitigate/EngineerConfirm` (approval, role `oncall`) | a person's step |
| 6c | (engine) a confirmation that the service is NOT back: mitigation goes on | `CommanderConfirm`/`EngineerConfirm` → `notRestored` → `RecordMitigation` (pre-filled, with the reason) | loop (person-driven, unbounded) |
| 7 | "For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `Postmortem/NeedPostmortem` → `needed` → `Postmortem/DraftPostmortem` (agent; inputs `alert`, `diagnosis.md`, `mitigation`, `severity`) | decision + agent work |
| 7a | "SEV3 needs no postmortem." | `NeedPostmortem` → `notNeeded` → `Postmortem/Resolved` | decision |
| 8 | "The incident ends as resolved" | `Postmortem/Resolved` → `resolved` → end `resolved` | end |
| (engine) | serves 5/6/7: the severity the router reads | `BySeverity`, `NeedPostmortem` read `severity`; an unreadable severity counts as SEV1 (the strictest) | engine |
| (engine) | serves 1/2/3: one exit per page outcome | composite `Page` (exits `acknowledged`, `expired`, `declined`) | engine |

## Ends

| End (root event) | Reached by |
| --- | --- |
| `resolved` | `Postmortem/Resolved` (SEV1/SEV2 after `DraftPostmortem`, SEV3 directly) |
| `falseAlarm` | `Decide` → `falseAlarm` |
| `escalated` | `Escalate`, from: backup not acknowledging (`expired`), backup declining the page, the engineer declining the decision form, the engineer declining the mitigation form |
| `failed` | `Diagnose` fails or times out (alert with no readable text); `DraftPostmortem` fails or times out |

## Loops

| Loop | Transition | Bound |
| --- | --- | --- |
| rediagnose | `Decide` → `rediagnose` → `Diagnose` | at most twice (`round` ≤ 3), third ask → `limit` → `Decide` |
| rediagnose without a reason | `Decide` → `unusable` → `Decide` | person-driven |
| service not back | `CommanderConfirm` / `EngineerConfirm` → `notRestored` → `RecordMitigation` | person-driven |

## People

| Person | Asking state(s) |
| --- | --- |
| on-call engineer | `PageOnCall` (`ack`); then, as `responder`, `Decide`, `RecordMitigation`, `EngineerConfirm` |
| backup engineer | `PageBackup` (`backupAck`); then, as `responder`, the same as the on-call engineer |
| incident commander | `CommanderConfirm` (`commander`) |
| engineering manager | out of run: the run ends `escalated` with `escalation.md` for them |

## Declined forms

| Form | Goes to | Why |
| --- | --- | --- |
| `ack` (on-call) | `PageBackup` (`declined`) | the on-call did not acknowledge: the source's own "page the backup instead" |
| `backupAck` | `Escalate` → `escalated` | the backup did not acknowledge |
| `decision` | `Escalate` → `escalated` | the engineer who acknowledged does not act: escalate to the manager |
| `mitigation` | `Escalate` → `escalated` | same |
| `engineer` (confirm) | `notRestored` → `RecordMitigation` | an approver who declines does not confirm |
| `commander` (confirm) | `notRestored` → `RecordMitigation` | same |

## Outside resources

| Resource | In the run |
| --- | --- |
| the monitoring system (raises the alert) | start parameter `alert` (its text) |
| the paging system | the forms `ack` / `backupAck` addressed to roles `oncall` / `backup` |
| the engineering manager | `escalation.md` (out of run) |

## Out of scope

- What the manager does after an escalation; what happens with the postmortem after it is drafted.

## Goals

Root `Incident` outcome: "The incident ended resolved, as a false alarm, or escalated to the engineering manager."
- An engineer acknowledged the page, or nobody did → `Page`.
- Nobody acknowledged / the engineer stopped acting: the manager has `escalation.md` → `Escalate`.
- `diagnosis.md` names cause, services and severity → `Diagnose`.
- The engineer's choice (mitigate, false alarm, rediagnose) → `Decide`.
- What was done is recorded and the right person confirmed the service is back → `Mitigate`.
- SEV1/SEV2 have `postmortem.md`; SEV3 none; the incident is resolved → `Postmortem`.

Composite `Page` outcome: "An engineer (on-call or backup) acknowledged, or neither did in time."
- on-call acknowledged or not → `PageOnCall`; backup acknowledged or not → `PageBackup`.

Composite `Mitigate` outcome: "The mitigation notes are recorded and the service is confirmed back by the person the severity requires."
- notes recorded → `RecordMitigation`; who confirms → `BySeverity`; SEV1 confirmation → `CommanderConfirm`; SEV2/3 confirmation → `EngineerConfirm`.

Composite `Postmortem` outcome: "postmortem.md is drafted for SEV1/SEV2, none for SEV3, and the incident is resolved."
- whether one is needed → `NeedPostmortem`; the draft → `DraftPostmortem`; the end → `Resolved`.

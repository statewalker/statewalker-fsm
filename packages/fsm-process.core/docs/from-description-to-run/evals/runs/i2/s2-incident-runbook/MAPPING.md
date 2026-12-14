# MAPPING — Incident runbook → `Incident`

One process, `Incident` (root). The alert is the start parameter `alert`.

## Stages

| Source (quoted) | State | Kind |
| --- | --- | --- |
| "When monitoring raises an alert" | start parameter `alert` | (input) |
| "Page the on-call engineer." | `Page` (composite) | group: paging chain |
| "They must acknowledge within 15 minutes." | `Page/Primary` | a wait: person's ack with a deadline (`ackWindowMs`, default 900000) |
| "If nobody acknowledges in time, page the backup engineer instead" | `Page/Backup` | a wait: person's ack with a deadline (`ackWindowMs`) |
| "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager and the runbook stops there" | `Escalate` | code: writes `escalation.md` for the manager, ends `escalated` |
| "The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Diagnose` | agent work (outputs `diagnosis.md`, `severity`, `diagnosisRound`) |
| "The engineer who acknowledged reads the diagnosis and chooses one of: mitigate, false alarm, or rediagnose" | `Decide` | a person's decision (choice + text) |
| "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)" | `Decide` → `Diagnose` loop, counted in `round`; after 2 rediagnoses `Decide` asks `decideFinal` (no rediagnose option) | loop (bounded) |
| "false alarm (close the incident)" | `Decide` → end `falseAlarm` | end |
| "Mitigate." | `Mitigate` (composite) | group: mitigation and its confirmation |
| "The engineer records what they did." | `Mitigate/Record` | a person's step (form) |
| "For SEV1 the incident commander must confirm … for SEV2 and SEV3 the engineer's own confirmation is enough." | `Mitigate/ConfirmRoute` | a decision from data (`severity`) |
| "the incident commander must confirm the service is back" | `Mitigate/Commander` | a person's approval |
| "the engineer's own confirmation is enough" | `Mitigate/SelfConfirm` | a person's approval |
| "Postmortem." | `Close` (composite) | group: postmortem and resolution |
| "For SEV1 and SEV2 … SEV3 needs no postmortem." | `Close/PostmortemRoute` | a decision from data (`severity`) |
| "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes" | `Close/Postmortem` | agent work |
| "The incident ends as resolved" | `Close/Resolve` (engine) — serves "ends as resolved": one leaf that sends `resolved` and records the resolution | code |

## Ends

- `resolved` — `Close/Resolve` (after mitigation is confirmed, with or without postmortem).
- `falseAlarm` — `Decide` chooses false alarm.
- `escalated` — `Escalate` (backup did not acknowledge; also when the diagnosis agent fails, see decisions).

## Loops

- Rediagnose: `Decide --rediagnose--> Diagnose`, at most twice (`round` 1, 2); the third `Decide` offers only mitigate / false alarm.
- Confirmation refused (engine/common sense): `Commander --notBack--> Record`, `SelfConfirm --notBack--> Record`. Unbounded (the source sets no limit).

## Outside resources

- Monitoring: the alert arrives as the parameter `alert` (text).
- Paging system: not callable from code; the page is the ack form addressed to the on-call (`ack`) or backup (`backupAck`) engineer, names in parameters `onCall`, `backup`.
- Engineering manager: the escalation is written as `escalation.md` (an output for a person / a later system), not sent.
- Incident commander: a person answering the `confirm` approval form.

## Decisions where the source is silent (see RESULT.md)

1. Diagnosis agent fails → `Escalate` (nobody can decide without a diagnosis; the manager is the source's only escalation target).
2. Commander / engineer refuses the confirmation (service not back) → back to `Record` (the engineer keeps mitigating and records again).
3. Postmortem agent fails → still `Resolve`; the resolution notes the postmortem is missing (the incident itself is resolved).
4. After two rediagnoses the decision form no longer offers rediagnose (the source's "at most twice").
5. The engineer who acknowledged is recorded in `engineer` and named in the Decide / Record / SelfConfirm forms.

## Goals (step 3)

- `Incident` — outcome: "The incident is resolved (mitigated, confirmed, and postmortem drafted when SEV1/SEV2), closed as a false alarm, or escalated to the engineering manager."
  - "an engineer owns it" ← `Page`; "diagnosed with a severity" ← `Diagnose`; "the decision" ← `Decide`; "mitigated and confirmed" ← `Mitigate`; "postmortem when SEV1/SEV2, resolved" ← `Close`; "escalated" ← `Escalate`.
- `Page` — outcome: "An engineer (on-call or backup) acknowledged, or nobody did within two windows."
  - "on-call acknowledged / timed out" ← `Primary`; "backup acknowledged / timed out" ← `Backup`. Each child serves this outcome.
- `Mitigate` — outcome: "The mitigation is recorded and the service is confirmed back by the right person."
  - "mitigation recorded" ← `Record`; "who must confirm" ← `ConfirmRoute`; "confirmed by commander (SEV1)" ← `Commander`; "confirmed by the engineer (SEV2/3)" ← `SelfConfirm`.
- `Close` — outcome: "A postmortem exists for SEV1/SEV2, and the incident is marked resolved."
  - "postmortem needed?" ← `PostmortemRoute`; "postmortem.md" ← `Postmortem`; "resolved" ← `Resolve`.

# Mapping: incident runbook to chart

Source: `source.md`. Chart: `processes/Incident/process.fsm.json`.

| Element | Source words | State (`Process/State`) | Kind |
|---|---|---|---|
| Trigger | "When monitoring raises an alert" | parameter `alert` (`Incident`) | input |
| Stage 1, person, wait | "**Page the on-call engineer.** They must acknowledge within 15 minutes." | `Incident/PageOnCall` | approval, 15m timer |
| Stage 1, person, wait | "If nobody acknowledges in time, page the backup engineer instead" | `Incident/PageBackup` | approval, 15m timer |
| Decision | "if the backup does not acknowledge within 15 minutes either, the incident is escalated to the engineering manager" | `Incident/PageBackup` (`unacknowledged`) to `Incident/Escalate` | timer or rejection |
| Stage 1, end | "escalated to the engineering manager and the runbook stops there" | `Incident/Escalate` | scripted write of `escalation.md` |
| Stage 2 | "**Diagnose.** The assistant (an AI agent) reads the alert and writes `diagnosis.md`: the probable cause, the affected services, and a severity from SEV1 to SEV3." | `Incident/Diagnose` (in `Incident/Diagnosis`) | agent |
| Decision (retry limit) | "at most twice" | `Incident/CountRediagnoses` | rule on `maxRediagnoses` (default 2) |
| Stage 3, decision, person | "The engineer who acknowledged reads the diagnosis and chooses one of: *mitigate* (...), *false alarm* (...), or *rediagnose*" | `Incident/Decide` | questions form |
| Decision after the limit | (not in the source; answer q1) | `Incident/DecideFinal` | questions form: mitigate or falseAlarm |
| Stage 4, person | "**Mitigate.** The engineer records what they did." | `Incident/Mitigate` (in `Incident/Mitigation`) | questions form |
| Decision, person | "For SEV1 the incident commander must confirm the service is back" | `Incident/CommanderConfirm` | approval |
| Decision, person | "for SEV2 and SEV3 the engineer's own confirmation is enough" | `Incident/EngineerConfirm` | approval |
| Stage 5 | "**Postmortem.** For SEV1 and SEV2, the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes." | `Incident/Postmortem` | agent |
| Decision | "SEV3 needs no postmortem." | `Incident/EngineerConfirm` (`resolved` skips `Postmortem`) | rule |
| Parallel group | none in the source | none | none |

## Ends

| End | Source words | Reached from | What holds there |
|---|---|---|---|
| `resolved` | "The incident ends as resolved" | `Postmortem` (SEV1, SEV2); `EngineerConfirm` (SEV3) | `diagnosis.md` and the mitigation notes exist; the commander (SEV1) or the engineer (SEV2, SEV3) confirmed the service; `postmortem.md` exists for SEV1 and SEV2 |
| `falseAlarm` | "false alarm" (*close the incident*) | `Decide`, `DecideFinal` | `diagnosis.md` exists; the engineer who acknowledged chose false alarm |
| `escalated` | "or escalated" | `Escalate` | neither engineer acknowledged; `escalation.md` is written |
| `failed` | not in the source | `Diagnose`, `Postmortem` | technical end: the agent step failed |
| `checkFailed` | not in the source | `Diagnose`, `Postmortem` | technical end: the output still failed its check after 3 rounds |

## Loops

| Loop | Source words | States |
|---|---|---|
| Rediagnose, at most twice | "they say why and the assistant tries again, at most twice" | `Decide` to `Diagnose` to `CountRediagnoses` |
| Service not confirmed, no limit | not in the source (answer q2) | `CommanderConfirm` or `EngineerConfirm` to `Mitigate` |
| Ask again after a declined form | not in the source | `Decide`, `DecideFinal`, `Mitigate` to itself |
| `reask` transitions | not in the source | `PageOnCall`, `PageBackup`, `Decide`, `DecideFinal`, `Mitigate`, `CommanderConfirm`, `EngineerConfirm` to itself |
| Agent output rejected | not in the source | `Diagnose`, `Postmortem` to itself (`revise`, at most 3 rounds) |

## Sentences left out

None. The title "Incident runbook (on-call)" is a heading and has no state.

## Cast

| Role | States |
|---|---|
| on-call engineer | `PageOnCall`; if they acknowledged: `Decide`, `DecideFinal`, `Mitigate`, `EngineerConfirm` |
| backup engineer | `PageBackup`; if they acknowledged: `Decide`, `DecideFinal`, `Mitigate`, `EngineerConfirm` |
| engineering manager | `Escalate` (named as the recipient; no form is addressed to them) |
| incident commander | `CommanderConfirm` |
| assistant | `Diagnose`, `Postmortem` |

## Goals

Root outcome: "The incident is resolved with the service confirmed back, closed as a false alarm, or escalated to the engineering manager because nobody acknowledged."

- Service confirmed back: produced by `Incident/CommanderConfirm` (SEV1) or `Incident/EngineerConfirm` (SEV2, SEV3); holds at `resolved`.
- Closed as a false alarm: produced by `Incident/Decide` or `Incident/DecideFinal`; holds at `falseAlarm`.
- Escalated to the engineering manager because nobody acknowledged: produced by `Incident/Escalate`, after `PageOnCall` and `PageBackup` are unacknowledged; holds at `escalated`.

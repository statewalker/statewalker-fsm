# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1518 lines) into 43 files (8270 lines). 30 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 54 pairs, 25 covering routes; 8 ms)
cases: ok (20 table leaves, 2686 cases, 20 from cases.json; 291 ms)
  paths-needed: 14 crossings, 14 covered, 0 no path checks; keep 3 of 28 paths: commander-confirm-handed-over, commander-confirm-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-handed-over (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       confirmer-engineer-enough-postmortem-need-postmortem-due (resolved)
PASS       decide-last-false-alarm (falseAlarm)
PASS       decide-last-handed-over (escalated)
PASS       decide-rediagnose-sets (resolved)
PASS       diagnose-failed (resolved)
PASS       diagnose-revised (resolved)
PASS       engineer-confirm-handed-over (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-handed-over (escalated)
PASS       own-diagnosis-handed-over (escalated)
PASS       own-postmortem-handed-over (escalated)
PASS       page-backup-acknowledged (resolved)
PASS       page-backup-refused (escalated)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       record-diagnosis-diagnosis-recorded-asked-again (resolved)
PASS       record-diagnosis-diagnosis-recorded (resolved)
PASS       rediagnoses-bound-asked-again (resolved)
PASS       rediagnoses-bound (resolved)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 9 of 54 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:unacknowledged, Diagnosis/DecideLast:reask, PageBackupLate:unacknowledged, Mitigation/EngineerConfirm:reask, PostmortemWriting/OwnPostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-late-unacknowledged (escalated)
PASS       page-on-call-late-unacknowledged (resolved)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-late-unacknowledged`, `page-backup-late-unacknowledged`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeed: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/RecordPostmortem: postmortemRecorded → the end resolved: sent as resolved
```

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `rediagnoses-bound` | `resolved` | loop `rediagnoses` taken 2 time(s), then `diagnosedLast` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `own-diagnosis-handed-over` | `escalated` | `OwnDiagnosis` sends `handedOver` back to `Escalate` once |
| `record-diagnosis-diagnosis-recorded` | `resolved` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideLast` once |
| `mitigate-handed-over` | `escalated` | `Mitigate` sends `handedOver` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-handed-over` | `escalated` | `CommanderConfirm` sends `handedOver` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-handed-over` | `escalated` | `EngineerConfirm` sends `handedOver` back to `Escalate` once |
| `own-postmortem-handed-over` | `escalated` | `OwnPostmortem` sends `handedOver` back to `Escalate` once |
| `page-on-call-late-unacknowledged` | `resolved` | `PageOnCallLate` sends `unacknowledged` back to `PageBackup` once |
| `page-backup-late-unacknowledged` | `escalated` | `PageBackupLate` sends `unacknowledged` back to `Escalate` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-refused` | `escalated` | `PageBackup` sends `refused`, declined |
| `diagnose-failed` | `resolved` | `Diagnose` sends `failed` |
| `decide-last-false-alarm` | `falseAlarm` | `DecideLast` sends `falseAlarm` |
| `decide-last-handed-over` | `escalated` | `DecideLast` sends `handedOver`, declined |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `decide-rediagnose-sets` | `resolved` | `Decide` sets `wrongBecause` where not `has(vars.wrongBecause) && vars.wrongBecause != ""` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `confirmer-engineer-enough-postmortem-need-postmortem-due` | `resolved` | `Confirmer` sends `engineerEnough`, then `PostmortemNeed` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `rediagnoses-bound-asked-again` | `resolved` | loop `rediagnoses` taken 2 time(s), then `diagnosedLast`; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `record-diagnosis-diagnosis-recorded-asked-again` | `resolved` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideLast` once; asked again first (a needed answer left blank, a cancel declined): `OwnDiagnosis` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after two rediagnoses? | The engineer must choose mitigate or false alarm. Rediagnose is no longer offered. The text's only escalation is for nobody acknowledging, and here an engineer is engaged and can act on their own judgement, noting in the mitigation record where the diagnosis was wrong. | fact | Loop rediagnoses: the diagnosis after two rediagnoses goes to DecideLast, which offers only mitigate and false alarm; Mitigate asks where the diagnosis was wrong. |
| `loop-exhausted:Incident.loops.rediagnoses.exhausted` | after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to Escalate; the source does not say: is that right? | No, do not send it to Escalate. After two rediagnoses, return to Decide with only mitigate and false alarm available. "At most twice" limits the assistant's retries and does not end the incident, and an acknowledged engineer should keep working it (practitioner judgement, not text). | fact | Loop rediagnoses: exhausted (diagnosedLast) goes to DecideLast, the decision without rediagnose, not to Escalate. |
| `serviceNotBack` | What happens when the incident commander (SEV1) or the engineer (SEV2, SEV3) finds the service is not back? | Back to the engineer, who mitigates again and records what they did, with no limit, until the service is confirmed back. This is standard incident practice rather than text: an incident stays open while the service is down. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, with no bound; mitigationNotes keeps every round. |
| `handedOver` | Where does the incident go when the engineer who acknowledged, or the incident commander, turns a form down later on? | Escalate to the engineering manager. An incident must not be left without an owner, and the manager can reassign either role. The text names the backup only for a missed acknowledgement. | assume | handedOver of every form after the page goes to Escalate, which writes escalation.md. |
| `assistantStops` | What happens when the assistant cannot give a diagnosis or a postmortem? | The engineer goes on without it: they diagnose and set the severity themselves, or write the postmortem themselves if one is required (SEV1 or SEV2). The purpose is to restore service and record what happened, so an assistant failure should not block or hand off the incident. | assume | Diagnose: failed and checkFailed go to OwnDiagnosis, then DecideLast; Postmortem: failed and checkFailed go to OwnPostmortem. |

## Outside systems and their fakes

- monitoring: The monitoring system, which raises the alert. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The decision, the mitigation and the engineer's confirmation are offered to both the on-call and the backup engineer; the form names which one acknowledged: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged, or the incident escalated, at once: Waiting out the 15 minutes would only lose time. (source: "If nobody acknowledges in time")
- The escalation is a file, escalation.md, for the engineering manager, who has no step in the process: The runbook stops at the escalation and does not say how the manager is told. (source: "the runbook stops there")
- After the engineer's own diagnosis, rediagnose is not offered: The assistant has just failed to diagnose, and the engineer would be rejecting their own diagnosis. (source: "the assistant tries again, at most twice")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1518 lines of JSON; 1 process(es), 20 leaves (2 agent), 24 states with composites;
- library: 43 generated files, 8270 lines; 30 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call as on-call
  participant Incident_agent as Incident agent
  actor role_backup as backup
  actor role_commander as commander
  Incident->>role_on_call: PageOnCall: asks pageOnCall
  role_on_call-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoses, sentDiagnose, wrongBecause)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, assistantStopped, rediagnoses, sentDiagnose, severity
  Incident->>role_on_call: DecideLast: asks decideLast (or backup)
  role_on_call-->>Incident: answers decideLast
  Incident->>role_on_call: Decide: asks decide (or backup)
  role_on_call-->>Incident: answers decide
  Incident->>role_on_call: OwnDiagnosis: asks ownDiagnosis (or backup)
  role_on_call-->>Incident: answers ownDiagnosis
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ DecideLast
  Incident->>role_backup: PageBackup: asks pageBackup
  role_backup-->>Incident: answers pageBackup
  Note over Incident: Mitigation
  Incident->>role_on_call: Mitigate: asks mitigate (or backup)
  role_on_call-->>Incident: answers mitigate
  Incident->>role_commander: CommanderConfirm: asks commanderConfirm
  role_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call: EngineerConfirm: asks engineerConfirm (or backup)
  role_on_call-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: PostmortemWriting
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentPostmortem)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, assistantStopped, sentPostmortem
  Incident->>role_on_call: OwnPostmortem: asks ownPostmortem (or backup)
  role_on_call-->>Incident: answers ownPostmortem
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —refused→ Escalate
  Note over Incident: again: PageOnCallLate —unacknowledged→ PageBackup
  Note over Incident: again: Mitigation —handedOver→ Escalate
  Note over Incident: again: PageBackupLate —unacknowledged→ Escalate
  Note over Incident: again: PostmortemWriting —handedOver→ Escalate
```


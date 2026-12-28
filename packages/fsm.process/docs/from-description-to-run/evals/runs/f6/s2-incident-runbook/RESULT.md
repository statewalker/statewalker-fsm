# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1622 lines) into 43 files (8219 lines). 30 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 56 pairs, 22 covering routes; 9 ms)
cases: ok (22 table leaves, 1131 cases, 22 from cases.json; 258 ms)
  paths-needed: 13 crossings, 13 covered, 0 no path checks; keep 3 of 28 paths: commander-confirm-not-back-asked-again, decide-rediagnose-once-asked-again, real-as-given
  branches: 6 decision branches, 6 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-confirmation-declined (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       confirmer-engineer-enough-postmortem-need-postmortem-due (resolved)
PASS       decide-decision-declined (escalated)
PASS       decide-final-decision-declined (escalated)
PASS       decide-final-false-alarm (falseAlarm)
PASS       decide-rediagnose-once-asked-again (resolved)
PASS       decide-rediagnose-once (resolved)
PASS       diagnose-failed (resolved)
PASS       diagnose-revised (resolved)
PASS       engineer-confirm-confirmation-declined (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       engineer-diagnose-diagnosis-declined (escalated)
PASS       engineer-postmortem-postmortem-declined (escalated)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-declined (escalated)
PASS       page-backup-acknowledged (resolved)
PASS       postmortem-check-failed (resolved)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       record-diagnosis-diagnosis-recorded-asked-again (resolved)
PASS       record-diagnosis-diagnosis-recorded (resolved)
PASS       rediagnosis-left-rediagnoses-spent (resolved)
PASS       resolved (resolved)
  unproved  Incident: 9 of 56 pair(s) no path's trace takes, each on a covering route: Page/PageOnCall:deadlinePassed, Page/PageOnCall:reask, Page/PageBackup:deadlinePassed, Page/PageBackup:reask, Page/PageOnCallLate:onCallSilent, Page/PageBackupLate:escalated, Diagnosis/DecideFinal:reask, Mitigation/EngineerConfirm:reask, Review/EngineerPostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-deadline-passed (escalated)
PASS       page-on-call-late-on-call-silent (resolved)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-late-on-call-silent`, `page-backup-deadline-passed`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PageBackup: backupDeclined → the end escalated: sent as escalated
EVENT   Incident/EngineerDiagnose: diagnosisDeclined → the end escalated: sent as escalated
EVENT   Incident/Decide: decisionDeclined → the end escalated: sent as escalated
EVENT   Incident/DecideFinal: decisionDeclined → the end escalated: sent as escalated
EVENT   Incident/Mitigate: mitigationDeclined → the end escalated: sent as escalated
EVENT   Incident/CommanderConfirm: confirmationDeclined → the end escalated: sent as escalated
EVENT   Incident/EngineerConfirm: confirmationDeclined → the end escalated: sent as escalated
EVENT   Incident/PostmortemNeed: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/EngineerPostmortem: postmortemDeclined → the end escalated: sent as escalated
EVENT   Incident/RecordPostmortem: postmortemRecorded → the end resolved: sent as resolved
EVENT   Incident/PageBackupLate: backupSilent → the end escalated: sent as escalated
```

## Findings

- contested `merged-event:Incident.ends.escalated`: PageBackup end escalated both when the deadline passes and when the person declines: the end cannot tell them apart; give each its own end or record which in a cell The writer's reason: The source gives one end for an incident nobody acknowledged, with one follow-up (the engineering manager takes over). The end does tell the two apart: its outputs hold acknowledgedBy (nobody after the deadline, declined after a refusal) and escalationReason, which says which happened.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `record-diagnosis-diagnosis-recorded` | `resolved` | `RecordDiagnosis` sends `diagnosisRecorded` back to `RediagnosisLeft` once |
| `decide-rediagnose-once` | `resolved` | `Decide` sends `rediagnose` back to `Diagnose` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `page-on-call-late-on-call-silent` | `resolved` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-backup-deadline-passed` | `escalated` | `PageBackup`'s deadline passes: `deadlinePassed` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `diagnose-failed` | `resolved` | `Diagnose` sends `failed` |
| `engineer-diagnose-diagnosis-declined` | `escalated` | `EngineerDiagnose` sends `escalated` (`diagnosisDeclined`), declined |
| `rediagnosis-left-rediagnoses-spent` | `resolved` | `RediagnosisLeft` sends `rediagnosesSpent` |
| `decide-decision-declined` | `escalated` | `Decide` sends `escalated` (`decisionDeclined`), declined |
| `decide-final-false-alarm` | `falseAlarm` | `DecideFinal` sends `falseAlarm` |
| `decide-final-decision-declined` | `escalated` | `DecideFinal` sends `escalated` (`decisionDeclined`), declined |
| `mitigate-mitigation-declined` | `escalated` | `Mitigate` sends `escalated` (`mitigationDeclined`), declined |
| `commander-confirm-confirmation-declined` | `escalated` | `CommanderConfirm` sends `escalated` (`confirmationDeclined`), declined |
| `engineer-confirm-confirmation-declined` | `escalated` | `EngineerConfirm` sends `escalated` (`confirmationDeclined`), declined |
| `postmortem-check-failed` | `resolved` | `Postmortem` sends `checkFailed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `engineer-postmortem-postmortem-declined` | `escalated` | `EngineerPostmortem` sends `escalated` (`postmortemDeclined`), declined |
| `confirmer-engineer-enough-postmortem-need-postmortem-due` | `resolved` | `Confirmer` sends `engineerEnough`, then `PostmortemNeed` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `record-diagnosis-diagnosis-recorded-asked-again` | `resolved` | `RecordDiagnosis` sends `diagnosisRecorded` back to `RediagnosisLeft` once; asked again first (a needed answer left blank, a cancel declined): `EngineerDiagnose`, `Mitigate` (speculative) |
| `decide-rediagnose-once-asked-again` | `resolved` | `Decide` sends `rediagnose` back to `Diagnose` once; asked again first (a needed answer left blank, a cancel declined): `Decide` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

Notes:
- no writer of rediagnoses before it is read

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after two rediagnoses? | The engineer must choose mitigate or false alarm. The purpose is to get the incident handled by the engineer who acknowledged it, and the limit only stops further rediagnosis; escalating would stop the runbook on a live incident that already has an owner. | assume | Incident/RediagnosisLeft routes to DecideFinal, which offers only mitigate or false alarm |
| `loop-exhausted:Incident.loops.rediagnoses.exhausted` | after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to escalated; the source does not say: is that right? | No, do not send it to escalated. After two rediagnoses, remove the rediagnose choice and have the engineer choose mitigate or false alarm. The text caps the retries ('at most twice') and names escalation only for unacknowledged pages. | assume | Incident/RediagnosisLeft and DecideFinal; nothing goes to escalated for spent rediagnoses |
| `notBack` | What happens when the incident commander or the engineer finds the service is not back? | Back to the engineer, who mitigates again and adds to the notes; then confirmation is sought again. This is normal incident practice (not stated in the text): an incident stays open until service is restored. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, which adds to mitigationNotes and is confirmed again |
| `commanderDeclines` | Where does a SEV1 go when the incident commander will not give a confirmation at all? | Escalate to the engineering manager. A SEV1 requires the commander ('the incident commander must confirm the service is back'), so the engineer's own confirmation cannot replace it. A 'not back yet' reply is different: it returns to mitigation. | assume | CommanderConfirm: confirmationDeclined ends escalated |
| `engineerGivesUp` | Where does the incident go when the engineer who acknowledged gives it up at the decision, the mitigation or the confirmation? | Escalate to the engineering manager. This gets the incident to someone with authority to reassign it, without adding a second handover path that the runbook does not describe. | assume | The declined answers of Decide, DecideFinal, Mitigate, EngineerConfirm, EngineerDiagnose and EngineerPostmortem end escalated |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis or the postmortem? | The engineer writes it. An acknowledged engineer is already on the incident, and a failure of the assistant should not stop the response or drop a required postmortem. | assume | Diagnose and Postmortem: failed and checkFailed go to EngineerDiagnose and EngineerPostmortem |
| `severityScale` | What makes an incident SEV1, SEV2 or SEV3? The severity decides who confirms and whether a postmortem is due. | The assistant judges from the alert, with SEV1 the most severe, SEV2 in between and SEV3 the least. SEV1 as the highest is standard practice (not stated in the text), and no further criteria are needed for the process to run. An engineer who thinks the severity is wrong can use rediagnose and say why. | fact | Diagnose's brief, the severity cell, and Decide's rediagnose choice |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and so starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- A backup engineer who stays silent and one who turns the page down both end escalated.: The source gives one end for an incident nobody acknowledged, with one follow-up (the engineering manager takes over). The end does tell the two apart: its outputs hold acknowledgedBy (nobody after the deadline, declined after a refusal) and escalationReason, which says which happened. (source: "the incident is escalated to the engineering manager and the runbook stops there")
- The forms of the engineer who acknowledged are open to both the on-call and the backup engineer; each message names the one who acknowledged.: The model addresses roles, not the one person who answered an earlier form. (source: "The engineer who acknowledged reads the diagnosis")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged, or the incident is escalated, without waiting out the 15 minutes.: The source speaks only of silence; a refusal leaves the incident equally unacknowledged. (source: "If nobody acknowledges in time")
- The engineering manager has no step: the escalated end hands over escalationReason.: The runbook stops at the escalation. (source: "the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1622 lines of JSON; 1 process(es), 22 leaves (2 agent), 27 states with composites;
- library: 43 generated files, 8219 lines; 30 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  actor role_backup_engineer as backup engineer
  participant Incident_agent as Incident agent
  actor role_incident_commander as incident commander
  Note over Incident: Page
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: again: PageOnCallLate —onCallSilent→ PageBackup
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, assistantFailure, sentDiagnose, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinal: asks decideFinal (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinal
  Incident->>role_on_call_engineer: EngineerDiagnose: asks engineerDiagnose (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerDiagnose
  Note over Incident: again: DiagnoseFailed —diagnoseFailed→ EngineerDiagnose
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ RediagnosisLeft
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: Review
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentPostmortem)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, assistantFailure, sentPostmortem
  Incident->>role_on_call_engineer: EngineerPostmortem: asks engineerPostmortem (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerPostmortem
  Note over Incident: again: PostmortemFailed —postmortemFailed→ EngineerPostmortem
```


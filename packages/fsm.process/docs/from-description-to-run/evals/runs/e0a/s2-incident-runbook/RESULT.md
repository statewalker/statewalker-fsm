# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1530 lines) into 42 files (8133 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 54 pairs, 24 covering routes; 8 ms)
cases: ok (20 table leaves, 1214 cases, 21 from cases.json; 149 ms)
  paths-needed: 13 crossings, 13 covered, 0 no path checks; keep 3 of 27 paths: commander-confirm-confirm-declined, commander-confirm-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-confirm-declined (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       decide-final-handed-over (escalated)
PASS       decide-final-mitigating-asked-again (resolved)
PASS       decide-final-mitigating (resolved)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-confirm-declined (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-dropped (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-refused (escalated)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       record-diagnosis-diagnosis-recorded-asked-again (falseAlarm)
PASS       record-diagnosis-diagnosis-recorded (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
PASS       who-confirms-engineer-enough-postmortem-needed-postmortem-needed (resolved)
PASS       write-diagnosis-handed-over (escalated)
PASS       write-postmortem-postmortem-declined (escalated)
  unproved  Incident: 9 of 54 pair(s) no path's trace takes, each on a covering route: Paging/PageOnCall:deadlinePassed, Paging/PageOnCall:reask, Paging/PageBackup:deadlinePassed, Paging/PageBackup:reask, Paging/PageOnCallLate:onCallSilent, Paging/PageBackupLate:backupSilent, Diagnosis/DecideFinal:reask, Mitigation/EngineerConfirm:reask, Closing/WritePostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-late-backup-silent (escalated)
PASS       page-on-call-late-on-call-silent (falseAlarm)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-late-on-call-silent`, `page-backup-late-backup-silent`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/RecordPostmortem: drafted → the end resolved: sent as resolved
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `write-diagnosis-handed-over` | `escalated` | `WriteDiagnosis` sends `handedOver` back to `Escalate` once |
| `record-diagnosis-diagnosis-recorded` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `Decide` once |
| `decide-final-mitigating` | `resolved` | `DecideFinal` sends `mitigating` back to `Mitigate` once |
| `decide-final-handed-over` | `escalated` | `DecideFinal` sends `handedOver` back to `Escalate` once |
| `mitigate-mitigation-dropped` | `escalated` | `Mitigate` sends `mitigationDropped` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-confirm-declined` | `escalated` | `CommanderConfirm` sends `confirmDeclined` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-confirm-declined` | `escalated` | `EngineerConfirm` sends `confirmDeclined` back to `Escalate` once |
| `write-postmortem-postmortem-declined` | `escalated` | `WritePostmortem` sends `postmortemDeclined` back to `Escalate` once |
| `page-on-call-late-on-call-silent` | `falseAlarm` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `page-backup-late-backup-silent` | `escalated` | `PageBackupLate` sends `backupSilent` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-refused` | `escalated` | `PageBackup` sends `backupRefused`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `who-confirms-engineer-enough-postmortem-needed-postmortem-needed` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemNeeded` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `decide-final-mitigating-asked-again` | `resolved` | `DecideFinal` sends `mitigating` back to `Mitigate` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `record-diagnosis-diagnosis-recorded-asked-again` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `Decide` once; asked again first (a needed answer left blank, a cancel declined): `WriteDiagnosis` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after two rediagnoses? | The engineer must choose mitigate or false alarm; no further rediagnosis is offered. The text caps retries ("the assistant tries again, at most twice") but does not say what follows. A person has acknowledged and can act on their own judgement, and the text uses escalation only for unacknowledged pages. | assume | Loop rediagnoses: its exhausted event leads to the form DecideFinal, which offers only mitigate and false alarm. |
| `serviceNotBack` | What happens when the incident commander or the engineer says the service is not back? | Back to the engineer, who mitigates again and adds to the notes, then confirmation is asked again. This is common practice, not text: an incident stays in mitigation until the service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack leads to Mitigate, which adds to mitigationNotes and leads to the confirmation again. |
| `handOver` | Where does the incident go when someone who must decide, mitigate or confirm declines to? | Escalate to the engineering manager, and the incident ends as escalated. The text is silent on declining; this reuses its existing last resort for when nobody will take the incident on, without adding a new route. | assume | The declined answer of every form after the page leads to Escalate and the end escalated. |
| `severityCriteria` | What makes an incident SEV1, SEV2 or SEV3? The commander's confirmation and the postmortem depend on it. | SEV1: a service is down for its users. SEV2: a service is degraded. SEV3: minor, with little or no user impact. The text only says "a severity from SEV1 to SEV3", so these conventional definitions apply until the team supplies its own severity table. | assume | The brief of Diagnose and the severity field of WriteDiagnosis. |
| `assistantStops` | Where does the incident go when the assistant cannot produce the diagnosis or the postmortem? | The engineer writes it (setting the severity if it is the diagnosis) and the runbook continues. The process exists to get the incident fixed and recorded, so a failure of the assistant should not end an incident that already has an engineer on it. | assume | The process's stops: Diagnose leads to WriteDiagnosis and RecordDiagnosis, then Decide; Postmortem leads to WritePostmortem and RecordPostmortem, then resolved. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and so starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The engineer's forms after the page (WriteDiagnosis, Decide, DecideFinal, Mitigate, EngineerConfirm, WritePostmortem) are open to both the on-call and the backup engineer; the message names the one who acknowledged: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged reads the diagnosis")

## Assumptions and ambiguities

- An engineer who turns the page down is treated as not acknowledging, without waiting out the 15 minutes: The source only names silence; waiting on would lose time. (source: "If nobody acknowledges in time")
- The escalation is handed over as a file, escalation.md: The source does not say how the manager is told; the file carries what is known. (source: "escalated to the engineering manager")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1530 lines of JSON; 1 process(es), 20 leaves (2 agent), 25 states with composites;
- library: 42 generated files, 8133 lines; 29 generated paths.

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
  Note over Incident: Paging
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: again: PageOnCallLate —onCallSilent→ PageBackup
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, sentDiagnose, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinal: asks decideFinal (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinal
  Incident->>role_on_call_engineer: WriteDiagnosis: asks writeDiagnosis (or backup engineer)
  role_on_call_engineer-->>Incident: answers writeDiagnosis
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnoseAsked→ Diagnose
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ Decide
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: Closing
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentPostmortem)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, sentPostmortem
  Incident->>role_on_call_engineer: WritePostmortem: asks writePostmortem (or backup engineer)
  role_on_call_engineer-->>Incident: answers writePostmortem
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
  Note over Incident: again: Paging —backupSilent→ Escalate
  Note over Incident: again: Diagnosis —handedOver→ Escalate
  Note over Incident: again: Mitigation —mitigationDropped→ Escalate
  Note over Incident: again: Mitigation —confirmDeclined→ Escalate
  Note over Incident: again: Closing —postmortemDeclined→ Escalate
```


# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1545 lines) into 42 files (8158 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 54 pairs, 25 covering routes; 10 ms)
cases: ok (20 table leaves, 1705 cases, 21 from cases.json; 188 ms)
  paths-needed: 13 crossings, 13 covered, 0 no path checks; keep 3 of 27 paths: commander-confirm-confirmation-declined, commander-confirm-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-confirmation-declined (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       decide-final-handed-over (escalated)
PASS       decide-final-mitigating-asked-again (resolved)
PASS       decide-final-mitigating (resolved)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       draft-postmortem-failed (resolved)
PASS       draft-postmortem-revised (resolved)
PASS       engineer-confirm-confirmation-declined (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-given-up (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       record-diagnosis-diagnosis-recorded-asked-again (falseAlarm)
PASS       record-diagnosis-diagnosis-recorded (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
PASS       who-confirms-engineer-enough-postmortem-needed-postmortem-due (resolved)
PASS       write-diagnosis-diagnosis-declined (escalated)
PASS       write-postmortem-postmortem-declined (escalated)
  unproved  Incident: 9 of 54 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:onCallSilent, PageBackupLate:backupSilent, Diagnosis/DecideFinal:reask, Mitigation/EngineerConfirm:reask, Postmortem/WritePostmortem:reask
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
EVENT   Incident/DraftPostmortem: drafted → the end resolved: sent as resolved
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `write-diagnosis-diagnosis-declined` | `escalated` | `WriteDiagnosis` sends `diagnosisDeclined` back to `Escalate` once |
| `record-diagnosis-diagnosis-recorded` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideFinal` once |
| `decide-final-mitigating` | `resolved` | `DecideFinal` sends `mitigating` back to `Mitigate` once |
| `decide-final-handed-over` | `escalated` | `DecideFinal` sends `handedOver` back to `Escalate` once |
| `mitigate-mitigation-given-up` | `escalated` | `Mitigate` sends `mitigationGivenUp` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-confirmation-declined` | `escalated` | `CommanderConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-confirmation-declined` | `escalated` | `EngineerConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `write-postmortem-postmortem-declined` | `escalated` | `WritePostmortem` sends `postmortemDeclined` back to `Escalate` once |
| `page-on-call-late-on-call-silent` | `falseAlarm` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `page-backup-late-backup-silent` | `escalated` | `PageBackupLate` sends `backupSilent` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `draft-postmortem-revised` | `resolved` | the check sends a malformed answer back once: `DraftPostmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `draft-postmortem-failed` | `resolved` | `DraftPostmortem` sends `failed` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `who-confirms-engineer-enough-postmortem-needed-postmortem-due` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `decide-final-mitigating-asked-again` | `resolved` | `DecideFinal` sends `mitigating` back to `Mitigate` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `record-diagnosis-diagnosis-recorded-asked-again` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideFinal` once; asked again first (a needed answer left blank, a cancel declined): `WriteDiagnosis` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer finds the diagnosis wrong again after two rediagnoses? | The engineer must choose between mitigate and false alarm. The limit only stops further rediagnosis ("at most twice"); the engineer has acknowledged and owns the incident, so a poor AI diagnosis should not take it away from them or end the runbook before the service is fixed. | assume | Loop rediagnoses: spent, it goes to the form DecideFinal, which offers mitigate and false alarm only. |
| `serviceNotBack` | What happens when the incident commander, or the engineer for SEV2 and SEV3, says the service is not back? | The engineer mitigates again and adds to the notes, as often as needed, until the required confirmation is given. This is practice rather than text: an incident is not resolved until the service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, unbounded, which appends to mitigationNotes. |
| `engineerGivesUp` | Where does the incident go when the engineer who acknowledged cannot go on, or the person asked gives no confirmation? | It is escalated to the engineering manager, whether the engineer cannot go on or the person asked gives no confirmation. The text does not cover this; escalation is its existing route when the people paged do not respond, and it keeps a stalled incident from sitting open unowned. | assume | The declined answer of every form after the page goes to Escalate with its reason. |
| `assistantFails` | Where does the incident go when the assistant cannot produce the diagnosis or the postmortem? | The engineer writes the document: for the diagnosis, the probable cause, affected services and severity; for the postmortem, a draft from the alert, diagnosis and mitigation notes. This is practice rather than text: a failure of the assistant should not stop incident handling, and a manual fallback is the normal remedy. | fact | stops: Diagnose goes to WriteDiagnosis and RecordDiagnosis, DraftPostmortem to WritePostmortem and RecordPostmortem. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The engineer's forms after the page (WriteDiagnosis, Decide, DecideFinal, Mitigate, EngineerConfirm, WritePostmortem) can be answered by the on-call or the backup engineer, not only by the one who acknowledged: A form is addressed to roles, not to one person; its message names who acknowledged. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- The page is the form itself, and an engineer who turns it down counts as not acknowledging, at once: The source names no paging tool, and waiting out the 15 minutes after a refusal gains nothing. (source: "If nobody acknowledges in time")
- The engineering manager is handed escalation.md and answers nothing: The runbook stops there; what the manager does is outside it. (source: "the runbook stops there")
- postmortem.md has the sections Alert, Diagnosis and Mitigation: The source names these three as what it is drafted from, and no other form. (source: "from the alert, the diagnosis and the mitigation notes")
- After writing the diagnosis themselves, the engineer chooses between mitigate and false alarm only: Rediagnose means the assistant's diagnosis is wrong; here it is the engineer's own, and the assistant has just failed. (source: "the diagnosis is wrong; they say why and the assistant tries again")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/DraftPostmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1545 lines of JSON; 1 process(es), 20 leaves (2 agent), 24 states with composites;
- library: 42 generated files, 8158 lines; 29 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rejections, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, sentDiagnose, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinal: asks decideFinal (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinal
  Incident->>role_on_call_engineer: WriteDiagnosis: asks writeDiagnosis (or backup engineer)
  role_on_call_engineer-->>Incident: answers writeDiagnosis
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ DecideFinal
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: Postmortem
  Incident->>Incident_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentDraftPostmortem, severity)
  Incident_agent-->>Incident: postmortem.md, DraftPostmortem_rounds, sentDraftPostmortem
  Incident->>role_on_call_engineer: WritePostmortem: asks writePostmortem (or backup engineer)
  role_on_call_engineer-->>Incident: answers writePostmortem
  Note over Incident: again: DraftPostmortem —failed→ DraftPostmortemStopped
  Note over Incident: again: Diagnosis —handedOver→ Escalate
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —backupDeclined→ Escalate
  Note over Incident: again: PageOnCallLate —onCallSilent→ PageBackup
  Note over Incident: again: Mitigation —mitigationGivenUp→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: PageBackupLate —backupSilent→ Escalate
  Note over Incident: again: Postmortem —postmortemDeclined→ Escalate
```


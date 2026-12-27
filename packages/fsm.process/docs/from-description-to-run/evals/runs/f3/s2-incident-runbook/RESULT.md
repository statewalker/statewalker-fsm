# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1587 lines) into 58 files (10397 lines). 45 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 58 pairs, 23 covering routes; 10 ms)
cases: ok (20 table leaves, 1216 cases, 29 from cases.json; 238 ms)
  paths-needed: 11 crossings, 11 covered, 0 no path checks; keep 2 of 41 paths: confirmer-commander-needed-postmortem-needed-postmortem-due, real-as-given
  branches: 10 decision branches, 10 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-not-confirmed-2 (resolved)
PASS       commander-confirm-not-confirmed-asked-again (resolved)
PASS       commander-confirm-not-confirmed (resolved)
PASS       confirmer-commander-needed-false-alarm (falseAlarm)
PASS       confirmer-commander-needed-postmortem-needed-postmortem-due (resolved)
PASS       confirmer-commander-needed-postmortem-needed-resolved (resolved)
PASS       confirmer-engineer-enough-false-alarm (falseAlarm)
PASS       decide-last-mitigate-asked-again (resolved)
PASS       decide-last-mitigate (resolved)
PASS       decide-last-undecided (falseAlarm)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       diagnosis-handover-escalated (escalated)
PASS       diagnosis-handover-on-call-stopped-handover-escalated (escalated)
PASS       diagnosis-handover-on-call-stopped-postmortem-handover-escalated (escalated)
PASS       diagnosis-handover-on-call-stopped-resolved (resolved)
PASS       diagnosis-handover-on-call-stopped (falseAlarm)
PASS       engineer-confirm-not-confirmed-2 (resolved)
PASS       engineer-confirm-not-confirmed (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       handover-escalated (escalated)
PASS       handover-on-call-stopped-diagnosis-handover-escalated (escalated)
PASS       handover-on-call-stopped-postmortem-handover-escalated (escalated)
PASS       mitigate-not-mitigated (falseAlarm)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-handover-acknowledged (falseAlarm)
PASS       page-handover-escalated-2 (escalated)
PASS       page-postmortem-acknowledged (resolved)
PASS       page-postmortem-escalated-2 (escalated)
PASS       postmortem-failed (resolved)
PASS       postmortem-handover-escalated (escalated)
PASS       postmortem-needed-postmortem-due (resolved)
PASS       postmortem-revised (resolved)
PASS       record-diagnosis-diagnosis-recorded-asked-again (falseAlarm)
PASS       record-diagnosis-diagnosis-recorded (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 8 of 58 pair(s) no path's trace takes, each on a covering route: PageOnCall:pageExpired, PageOnCall:reask, PageBackup:reask, DecideLast:reask, PageHandover:reask, Mitigation/EngineerConfirm:reask, Report/WritePostmortem:reask, Report/PagePostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-escalated (escalated)
PASS       page-handover-escalated (escalated)
PASS       page-on-call-page-backup-both-late (escalated)
PASS       page-on-call-page-expired (falseAlarm)
PASS       page-postmortem-escalated (escalated)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PageBackup: pageDeclined → the end escalated: sent as escalated
EVENT   Incident/PageBackup: pageExpired → the end escalated: sent as escalated
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/RecordPostmortem: postmortemRecorded → the end resolved: sent as resolved
EVENT   Incident/Handover: backupStopped → the end escalated: sent as escalated
EVENT   Incident/PageHandover: pageDeclined → the end escalated: sent as escalated
EVENT   Incident/PageHandover: pageExpired → the end escalated: sent as escalated
EVENT   Incident/DiagnosisHandover: backupStopped → the end escalated: sent as escalated
EVENT   Incident/PostmortemHandover: backupStopped → the end escalated: sent as escalated
EVENT   Incident/PagePostmortem: pageDeclined → the end escalated: sent as escalated
EVENT   Incident/PagePostmortem: pageExpired → the end escalated: sent as escalated
```

## Findings

- contested `merged-event:Incident.ends.escalated`: PageBackup, PageHandover, PagePostmortem end escalated both when the deadline passes and when the person declines: the end cannot tell them apart; give each its own end or record which in a cell The writer's reason: The source names one end for a backup who does not acknowledge, and the manager takes the incident either way. The two stay apart as events (pageExpired, pageDeclined) and in the cell backupPage: declined when turned down, unset when the time ran out.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `record-diagnosis-diagnosis-recorded` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `Decide` once |
| `decide-last-mitigate` | `resolved` | `DecideLast` sends `mitigate` back to `Mitigate` once |
| `commander-confirm-not-confirmed` | `resolved` | `CommanderConfirm` sends `notConfirmed` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-confirmed` | `resolved` | `EngineerConfirm` sends `notConfirmed` back to `Mitigate` twice, the second round with the same answers |
| `postmortem-needed-postmortem-due` | `resolved` | `PostmortemNeeded` sends `postmortemDue` back to `Postmortem` once |
| `page-handover-acknowledged` | `falseAlarm` | `PageHandover` sends `acknowledged` back to `Decide` once |
| `diagnosis-handover-on-call-stopped` | `falseAlarm` | `DiagnosisHandover` sends `onCallStopped` back to `PageBackup` once |
| `page-postmortem-acknowledged` | `resolved` | `PagePostmortem` sends `acknowledged` back to `WritePostmortem` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-expired` | `falseAlarm` | `PageOnCall`'s deadline passes: `pageExpired` |
| `page-backup-escalated` | `escalated` | `PageBackup`'s deadline passes: `escalated` |
| `page-handover-escalated` | `escalated` | `PageHandover`'s deadline passes: `escalated` |
| `page-postmortem-escalated` | `escalated` | `PagePostmortem`'s deadline passes: `escalated` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `decide-last-undecided` | `falseAlarm` | `DecideLast` sends `undecided`, declined |
| `mitigate-not-mitigated` | `falseAlarm` | `Mitigate` sends `notMitigated`, declined |
| `commander-confirm-not-confirmed-2` | `resolved` | `CommanderConfirm` sends `notConfirmed`, declined |
| `engineer-confirm-not-confirmed-2` | `resolved` | `EngineerConfirm` sends `notConfirmed`, declined |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `handover-escalated` | `escalated` | `Handover` sends `escalated` |
| `page-handover-escalated-2` | `escalated` | `PageHandover` sends `escalated`, declined |
| `diagnosis-handover-escalated` | `escalated` | `DiagnosisHandover` sends `escalated` |
| `postmortem-handover-escalated` | `escalated` | `PostmortemHandover` sends `escalated` |
| `page-postmortem-escalated-2` | `escalated` | `PagePostmortem` sends `escalated`, declined |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `confirmer-commander-needed-postmortem-needed-postmortem-due` | `resolved` | `Confirmer` sends `commanderNeeded`, then `PostmortemNeeded` sends `postmortemDue` |
| `confirmer-commander-needed-postmortem-needed-resolved` | `resolved` | `Confirmer` sends `commanderNeeded`, then `PostmortemNeeded` sends `resolved` |
| `handover-on-call-stopped-diagnosis-handover-escalated` | `escalated` | `Handover` sends `onCallStopped`, then `DiagnosisHandover` sends `escalated` |
| `handover-on-call-stopped-postmortem-handover-escalated` | `escalated` | `Handover` sends `onCallStopped`, then `PostmortemHandover` sends `escalated` |
| `diagnosis-handover-on-call-stopped-handover-escalated` | `escalated` | `DiagnosisHandover` sends `onCallStopped`, then `Handover` sends `escalated` |
| `diagnosis-handover-on-call-stopped-postmortem-handover-escalated` | `escalated` | `DiagnosisHandover` sends `onCallStopped`, then `PostmortemHandover` sends `escalated` |
| `confirmer-commander-needed-false-alarm` | `falseAlarm` | `Confirmer` sends `commanderNeeded`, then the end `falseAlarm` |
| `confirmer-engineer-enough-false-alarm` | `falseAlarm` | `Confirmer` sends `engineerEnough`, then the end `falseAlarm` |
| `diagnosis-handover-on-call-stopped-resolved` | `resolved` | `DiagnosisHandover` sends `onCallStopped`, then the end `resolved` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `decide-last-mitigate-asked-again` | `resolved` | `DecideLast` sends `mitigate` back to `Mitigate` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `record-diagnosis-diagnosis-recorded-asked-again` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `Decide` once; asked again first (a needed answer left blank, a cancel declined): `WriteDiagnosis` (speculative) |
| `commander-confirm-not-confirmed-asked-again` | `resolved` | `CommanderConfirm` sends `notConfirmed` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | The engineer finds the diagnosis wrong a third time, after both new tries: what happens? | The engineer must choose mitigate or false alarm. Rediagnose is no longer offered, and the engineer mitigates on their own judgement. The text limits retries ("at most twice") and gives no escalation here; the engineer is already on the incident, so handing it off would only delay the fix. | assume | Loop rediagnoses: its exhausted event goes to DecideLast, which offers only mitigate and falseAlarm. |
| `serviceNotBack` | The incident commander (SEV1) or the engineer (SEV2, SEV3) does not confirm that the service is back: what happens? | Back to the engineer, who mitigates again and records it, as often as needed, until the service is confirmed back. This is common practice rather than text: an incident stays open until service is restored. | fact | CommanderConfirm and EngineerConfirm: notConfirmed goes back to Mitigate, without a bound. |
| `pageDeclined` | An engineer turns the page down before the 15 minutes are over: go on at once, or wait them out? | Go on at once: if the on-call engineer declines, page the backup; if the backup declines, escalate to the engineering manager. This is paging practice rather than text: the 15 minutes is a limit on waiting for an answer, not a mandatory delay. | fact | PageOnCall: pageDeclined goes to PageBackup; PageBackup: pageDeclined goes to escalated. |
| `engineerStops` | The engineer who acknowledged cannot go on (turns down the decision or the mitigation): who takes the incident? | Page the backup engineer, with the same 15 minutes to acknowledge. If the person stopping is the backup, or the backup does not acknowledge or also cannot go on, escalate to the engineering manager. This follows the runbook's own chain of on-call, then backup, then manager. | assume | Handover, DiagnosisHandover and PostmortemHandover: when the on-call engineer stops, the backup is paged with 15 minutes (PageHandover, PageBackup, PagePostmortem); when the backup stops or does not acknowledge, escalated. |
| `assistantFails` | The assistant cannot produce a valid diagnosis or postmortem: what happens? | The engineer writes it themselves and the runbook continues. A diagnosis still needs the probable cause, affected services and a SEV1 to SEV3 severity. The assistant is a helper, so its failure should not stall or escalate an incident that an engineer has already taken on. | assume | Diagnose and Postmortem: failed and checkFailed go to WriteDiagnosis and WritePostmortem; RecordDiagnosis and RecordPostmortem write the files. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The engineer's forms (Decide, Mitigate, EngineerConfirm) are open to both the on-call and the backup engineer, and their message names who acknowledged.: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")
- PageBackup, PageHandover and PagePostmortem end at escalated both when the 15 minutes pass and when the backup engineer turns the page down.: The source names one end for a backup who does not acknowledge, and the manager takes the incident either way. The two stay apart as events (pageExpired, pageDeclined) and in the cell backupPage: declined when turned down, unset when the time ran out. (source: "if the backup does not acknowledge within 15 minutes either, the incident is escalated")

## Assumptions and ambiguities

- The page is the form the engineer is asked to acknowledge; no outside pager is called.: The source names no paging tool. (source: "Page the on-call engineer.")
- The escalation is the run's end `escalated`; the engineering manager has no step.: The source stops the runbook there. (source: "the runbook stops there")
- SEV1 is the most severe and SEV3 the least; the assistant judges the severity from the alert.: The source gives the scale without criteria. (source: "a severity from SEV1 to SEV3")
- A backup engineer who takes over reads the diagnosis and decides afresh; with no diagnosis, the assistant tries once more for them before they write it; with the service back, they write the postmortem.: The owner's answer pages the backup but does not say where they pick the incident up. (source: "The engineer who acknowledged")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1587 lines of JSON; 1 process(es), 20 leaves (2 agent), 24 states with composites;
- library: 58 generated files, 10397 lines; 45 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call as on-call
  participant Incident_agent as Incident agent
  actor role_backup as backup
  actor role_incident_commander as incident commander
  Incident->>role_on_call: PageOnCall: asks pageOnCall
  role_on_call-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseWhy)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_on_call: WriteDiagnosis: asks writeDiagnosis (or backup)
  role_on_call-->>Incident: answers writeDiagnosis
  Note over Incident: again: Diagnose —failed→ WriteDiagnosis
  Incident->>role_backup: PageBackup: asks pageBackup
  role_backup-->>Incident: answers pageBackup
  Incident->>role_on_call: Decide: asks decide (or backup)
  role_on_call-->>Incident: answers decide
  Note over Incident: Mitigation
  Incident->>role_on_call: Mitigate: asks mitigate (or backup)
  role_on_call-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call: EngineerConfirm: asks engineerConfirm (or backup)
  role_on_call-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notConfirmed→ Mitigate
  Note over Incident: again: EngineerConfirm —notConfirmed→ Mitigate
  Incident->>role_on_call: DecideLast: asks decideLast (or backup)
  role_on_call-->>Incident: answers decideLast
  Note over Incident: Report
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Incident->>role_on_call: WritePostmortem: asks writePostmortem (or backup)
  role_on_call-->>Incident: answers writePostmortem
  Incident->>role_backup: PagePostmortem: asks pagePostmortem
  role_backup-->>Incident: answers pagePostmortem
  Note over Incident: again: Postmortem —failed→ WritePostmortem
  Note over Incident: again: PagePostmortem —acknowledged→ WritePostmortem
  Incident->>role_backup: PageHandover: asks pageHandover
  role_backup-->>Incident: answers pageHandover
  Note over Incident: again: PageOnCall —pageExpired→ PageBackup
  Note over Incident: again: Diagnosis —diagnosisRecorded→ Decide
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: Decide —rediagnose→ Diagnosis
  Note over Incident: again: DiagnosisHandover —onCallStopped→ PageBackup
  Note over Incident: again: Mitigation —notMitigated→ Handover
  Note over Incident: again: DecideLast —mitigate→ Mitigation
  Note over Incident: again: DecideLast —undecided→ Handover
  Note over Incident: again: PostmortemNeeded —postmortemDue→ Report
  Note over Incident: again: PageHandover —acknowledged→ Decide
```


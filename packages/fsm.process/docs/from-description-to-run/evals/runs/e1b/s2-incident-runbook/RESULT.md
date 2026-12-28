# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1184 lines) into 41 files (6971 lines). 28 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 46 pairs, 21 covering routes; 5 ms)
cases: ok (16 table leaves, 944 cases, 19 from cases.json; 102 ms)
  paths-needed: 7 crossings, 7 covered, 0 no path checks; keep 2 of 26 paths: decide-final-decision-declined, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-confirmation-declined (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       confirmer-engineer-enough-postmortem-needed-postmortem-due (resolved)
PASS       decide-final-decision-declined (escalated)
PASS       decide-final-mitigate-chosen-asked-again (resolved)
PASS       decide-final-mitigate-chosen (resolved)
PASS       diagnose-check-failed (escalated)
PASS       diagnose-failed (escalated)
PASS       diagnose-revised (falseAlarm)
PASS       draft-postmortem-check-failed (resolved)
PASS       draft-postmortem-failed (resolved)
PASS       draft-postmortem-revised (resolved)
PASS       engineer-confirm-confirmation-declined (escalated)
PASS       engineer-confirm-not-back-asked-again (resolved)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-declined (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 7 of 46 pair(s) no path's trace takes, each on a covering route: Paging/PageOnCall:deadlinePassed, Paging/PageOnCall:reask, Paging/PageBackup:deadlinePassed, Paging/PageBackup:reask, Paging/PageOnCallLate:onCallSilent, Paging/PageBackupLate:backupSilent, Diagnosis/DecideFinal:reask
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
EVENT   Incident/Decide: falseAlarmChosen → the end falseAlarm: sent as falseAlarm
EVENT   Incident/DecideFinal: falseAlarmChosen → the end falseAlarm: sent as falseAlarm
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/DraftPostmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/DraftPostmortemStopped: draftPostmortemStopped → the end resolved: sent as resolved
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
| `decide-final-mitigate-chosen` | `resolved` | `DecideFinal` sends `mitigateChosen` back to `Mitigate` once |
| `decide-final-decision-declined` | `escalated` | `DecideFinal` sends `decisionDeclined` back to `Escalate` once |
| `mitigate-mitigation-declined` | `escalated` | `Mitigate` sends `mitigationDeclined` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-confirmation-declined` | `escalated` | `CommanderConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-confirmation-declined` | `escalated` | `EngineerConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `page-on-call-late-on-call-silent` | `falseAlarm` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `page-backup-late-backup-silent` | `escalated` | `PageBackupLate` sends `backupSilent` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `draft-postmortem-revised` | `resolved` | the check sends a malformed answer back once: `DraftPostmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-check-failed` | `escalated` | `Diagnose` sends `checkFailed` |
| `diagnose-failed` | `escalated` | `Diagnose` sends `failed` |
| `draft-postmortem-check-failed` | `resolved` | `DraftPostmortem` sends `checkFailed` |
| `draft-postmortem-failed` | `resolved` | `DraftPostmortem` sends `failed` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `confirmer-engineer-enough-postmortem-needed-postmortem-due` | `resolved` | `Confirmer` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `decide-final-mitigate-chosen-asked-again` | `resolved` | `DecideFinal` sends `mitigateChosen` back to `Mitigate` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |
| `engineer-confirm-not-back-asked-again` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `EngineerConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after the assistant tried again twice? | The engineer must choose between mitigate and false alarm. The text caps retries ("at most twice") and does not make this an escalation; the diagnosis is advice, and the engineer can still fix the problem and record what they actually did, or close the incident. | assume | Loop rediagnoses: rediagnosesSpent leads from Decide to the form DecideFinal, which offers mitigate and false alarm only. |
| `serviceNotBack` | What happens when the incident commander, or the engineer for SEV2 and SEV3, finds the service not back? | The engineer mitigates again and adds to the notes, as often as needed. This is common incident practice rather than text: an incident stays in mitigation until the service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack leads to Mitigate, unbounded, which adds to mitigationNotes. |
| `engineerGivesUp` | Where does the incident go when someone who must decide, mitigate or confirm turns that down? | It is escalated to the engineering manager, and the runbook stops there. The text does not cover a refusal; this follows its only fallback for when the on-call people do not take the incident forward, and keeps it from stalling. | assume | The declined answers of Decide, DecideFinal, Mitigate, CommanderConfirm and EngineerConfirm lead to Escalate and the end escalated. |

## Outside systems and their fakes

- monitoring: The monitoring system whose alert starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The forms after the page are open to both engineers, and their messages name the one who acknowledged: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged at once: Waiting out the 15 minutes would only lose time. (source: "If nobody acknowledges in time")
- When the assistant can give no diagnosis, the incident is escalated: The source does not say; a person must still take the incident. (source: "the incident is escalated to the engineering manager")
- When the assistant cannot draft the postmortem, the incident still ends resolved, with postmortemStatus missing: The service is confirmed back; the status tells the caller that the draft is still owed. (source: "the assistant drafts `postmortem.md`")
- The assistant judges the severity itself, SEV1 being the most severe: The source gives no criteria for the severities. (source: "a severity from SEV1 to SEV3")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/DraftPostmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1184 lines of JSON; 1 process(es), 16 leaves (2 agent), 20 states with composites;
- library: 41 generated files, 6971 lines; 28 generated paths.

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
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnoseAsked→ Diagnose
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Incident->>Incident_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentDraftPostmortem)
  Incident_agent-->>Incident: postmortem.md, DraftPostmortem_rounds, postmortemStatus, sentDraftPostmortem
  Note over Incident: again: Paging —backupSilent→ Escalate
  Note over Incident: again: Diagnosis —decisionDeclined→ Escalate
  Note over Incident: again: Diagnosis —diagnoseStopped→ Escalate
  Note over Incident: again: Mitigation —mitigationDeclined→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: DraftPostmortem —failed→ DraftPostmortemStopped
```


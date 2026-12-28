# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1340 lines) into 42 files (7405 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: DecideAlone.severityGiven "The engineer chose to fix the incident now and gave its severity." joins two facts ("and gave"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Incident 50 pairs, 23 covering routes; 7 ms)
cases: ok (18 table leaves, 2484 cases, 20 from cases.json; 241 ms)
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 2 of 27 paths: last-decide-decision-declined, real-needs-postmortem-postmortem-needed-arm-1
  branches: 4 decision branches, 4 taken by a path
PASS       commander-confirm-not-confirmed-2 (resolved)
PASS       commander-confirm-not-confirmed-asked-again (resolved)
PASS       commander-confirm-not-confirmed (resolved)
PASS       decide-alone-decision-declined (escalated)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-confirmation-declined (escalated)
PASS       engineer-confirm-not-back-asked-again (resolved)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       last-decide-decision-declined (escalated)
PASS       last-decide-mitigate-chosen (resolved)
PASS       mitigate-mitigation-dropped (escalated)
PASS       needs-postmortem-postmortem-needed-arm-1 (resolved)
PASS       note-severity-severity-noted (resolved)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       postmortem-check-failed (resolved)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound-asked-again (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
PASS       who-confirms-engineer-enough-needs-postmortem-postmortem-needed (resolved)
  unproved  Incident: 8 of 50 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:onCallSilent, Diagnosis/LastDecide:reask, PageBackupLate:backupSilent, Diagnosis/DecideAlone:reask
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
EVENT   Incident/NeedsPostmortem: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/PostmortemStopped: postmortemStopped → the end resolved: sent as resolved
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `lastDiagnosed` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `decide-alone-decision-declined` | `escalated` | `DecideAlone` sends `decisionDeclined` back to `Escalate` once |
| `note-severity-severity-noted` | `resolved` | `NoteSeverity` sends `severityNoted` back to `Mitigate` once |
| `mitigate-mitigation-dropped` | `escalated` | `Mitigate` sends `mitigationDropped` back to `Escalate` once |
| `commander-confirm-not-confirmed` | `resolved` | `CommanderConfirm` sends `notConfirmed` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-confirmation-declined` | `escalated` | `EngineerConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `page-on-call-late-on-call-silent` | `falseAlarm` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `page-backup-late-backup-silent` | `escalated` | `PageBackupLate` sends `backupSilent` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `last-decide-mitigate-chosen` | `resolved` | `LastDecide` sends `mitigateChosen` |
| `last-decide-decision-declined` | `escalated` | `LastDecide` sends `decisionDeclined`, declined |
| `commander-confirm-not-confirmed-2` | `resolved` | `CommanderConfirm` sends `notConfirmed`, declined |
| `postmortem-check-failed` | `resolved` | `Postmortem` sends `checkFailed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `needs-postmortem-postmortem-needed-arm-1` | `resolved` | `NeedsPostmortem` sends `postmortemNeeded` by the arm 1 of its condition: `vars.severity == "SEV1"` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `who-confirms-engineer-enough-needs-postmortem-postmortem-needed` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `NeedsPostmortem` sends `postmortemNeeded` |
| `commander-confirm-not-confirmed-asked-again` | `resolved` | `CommanderConfirm` sends `notConfirmed` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank): `Mitigate`, `CommanderConfirm` (speculative) |
| `rediagnoses-bound-asked-again` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `lastDiagnosed`; asked again first (a needed answer left blank): `Decide` (speculative) |
| `engineer-confirm-not-back-asked-again` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank): `EngineerConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | The engineer rejects the diagnosis a third time, after two rediagnoses. What happens? | The engineer must choose between mitigate and false alarm. Rediagnose is no longer offered after two retries. The text says "rediagnose (the diagnosis is wrong; they say why and the assistant tries again, at most twice)", which limits that option and gives no escalation for using it up. | fact | The loop rediagnoses on Diagnose: the third diagnosis (after the second retry) goes to LastDecide, which offers mitigate and false alarm only |
| `notBack` | The service is not confirmed back after the mitigation (by the commander for SEV1, by the engineer otherwise). What happens? | The engineer mitigates again, told what is still wrong, and confirmation is asked again. This is standard incident practice, not text: an incident stays in mitigation until service is confirmed restored. | fact | CommanderConfirm (notConfirmed) and EngineerConfirm (notBack) go to Mitigate with stillWrong; its notes lead to the confirmation again |
| `engineerDropsOut` | The engineer who acknowledged turns down the decision, the mitigation or the confirmation. Where does the incident go? | It is escalated to the engineering manager. The text does not cover this. I would accept escalation because a responder who has stepped away needs a person to reassign the incident, and the runbook already uses the manager when no engineer will take it. | assume | The declines of Decide, LastDecide, DecideAlone, Mitigate and EngineerConfirm go to Escalate |
| `noDiagnosis` | The assistant cannot give a diagnosis at all. What happens? | The engineer goes on without the assistant's diagnosis and supplies the severity (SEV1 to SEV3) themselves, since the confirmation and postmortem steps depend on it. The purpose is to restore service, and a failed assistant should not stop an engineer who has already acknowledged. | assume | stops of Diagnose go to DecideAlone, where the engineer gives the severity; NoteSeverity puts it in diagnosis.md |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and so starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- Only the engineer who acknowledged should decide, mitigate and confirm; those forms are open to both the on-call and the backup engineer: A form addresses roles, not the person who answered earlier; its message names who acknowledged. (source: "The engineer who acknowledged reads the diagnosis")

## Assumptions and ambiguities

- An engineer who turns the page down is treated as one who did not acknowledge, without waiting for the 15 minutes to pass: The next person can be paged at once. (source: "If nobody acknowledges in time")
- The escalation is a file, escalation.md, for the engineering manager, who answers nothing in the run: The source names no channel, and the runbook stops there. (source: "escalated to the engineering manager and the runbook stops there")
- When the postmortem cannot be drafted the incident still ends resolved, and postmortemStatus says it was not drafted: The service is already confirmed back. (source: "The incident ends as resolved")
- An incident commander who turns the form down has not confirmed: the engineer is told and records a further round: A SEV1 is not resolved without the commander's confirmation. (source: "the incident commander must confirm")
- Without a diagnosis the engineer chooses between mitigate and false alarm; the severity is asked only to mitigate: The assistant has already failed, so rediagnose is not offered, and nothing after a false alarm reads the severity. (source: "chooses one of")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1340 lines of JSON; 1 process(es), 18 leaves (2 agent), 21 states with composites;
- library: 42 generated files, 7405 lines; 29 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoses, sentDiagnose, whyWrong)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, rediagnoses, sentDiagnose, severity
  Incident->>role_on_call_engineer: LastDecide: asks lastDecide (or backup engineer)
  role_on_call_engineer-->>Incident: answers lastDecide
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideAlone: asks decideAlone (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideAlone
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notConfirmed→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentPostmortem)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemStatus, sentPostmortem
  Note over Incident: again: Diagnosis —severityNoted→ Mitigation
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —backupDeclined→ Escalate
  Note over Incident: again: PageOnCallLate —onCallSilent→ PageBackup
  Note over Incident: again: Mitigation —mitigationDropped→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: PageBackupLate —backupSilent→ Escalate
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
```


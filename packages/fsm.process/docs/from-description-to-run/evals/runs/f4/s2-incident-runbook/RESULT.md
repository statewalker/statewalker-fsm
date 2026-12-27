# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1591 lines) into 46 files (8658 lines). 32 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: PageOnCall.onCallTimedOut "The on-call engineer did not acknowledge within 15 minutes.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Incident/process.fsm.json: PageBackup.backupTimedOut "The backup engineer did not acknowledge within 15 minutes.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
routes: ok (Incident 58 pairs, 27 covering routes; 8 ms)
cases: ok (19 table leaves, 1469 cases, 23 from cases.json; 166 ms)
  paths-needed: 15 crossings, 15 covered, 0 no path checks; keep 3 of 30 paths: commander-confirms-confirmation-declined, commander-confirms-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirms-confirmation-declined (escalated)
PASS       commander-confirms-not-back-asked-again (resolved)
PASS       commander-confirms-not-back (resolved)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-last-failed (falseAlarm)
PASS       diagnose-last-revised (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       draft-postmortem-failed (resolved)
PASS       draft-postmortem-revised (resolved)
PASS       engineer-confirms-confirmation-declined (escalated)
PASS       engineer-confirms-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       final-decide-decision-declined (escalated)
PASS       final-decide-mitigate (resolved)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       record-mitigation-mitigation-declined (escalated)
PASS       rediagnoses-bound (falseAlarm)
PASS       resolved (resolved)
PASS       save-diagnosis-diagnosis-saved-asked-again (falseAlarm)
PASS       save-diagnosis-diagnosis-saved (falseAlarm)
PASS       save-diagnosis-last-diagnosis-saved-asked-again (falseAlarm)
PASS       save-diagnosis-last-diagnosis-saved (falseAlarm)
PASS       who-confirms-engineer-enough-postmortem-needed-postmortem-needed (resolved)
PASS       write-diagnosis-diagnosis-declined (escalated)
PASS       write-diagnosis-last-diagnosis-declined (escalated)
PASS       write-postmortem-postmortem-declined (escalated)
  unproved  Incident: 7 of 58 pair(s) no path's trace takes, each on a covering route: Paging/PageOnCall:onCallTimedOut, Paging/PageOnCall:reask, Paging/PageBackup:backupTimedOut, Paging/PageBackup:reask, Diagnosis/FinalDecide:reask, Mitigation/EngineerConfirms:reask, Postmortem/WritePostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-backup-timed-out (escalated)
PASS       page-on-call-on-call-timed-out (falseAlarm)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-on-call-timed-out`, `page-backup-backup-timed-out`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/DraftPostmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/SavePostmortem: postmortemSaved → the end resolved: sent as resolved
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 1 time(s), then `lastRediagnose` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `save-diagnosis-diagnosis-saved` | `falseAlarm` | `SaveDiagnosis` sends `diagnosisSaved` back to `Decide` once |
| `write-diagnosis-last-diagnosis-declined` | `escalated` | `WriteDiagnosisLast` sends `diagnosisDeclined` back to `Escalate` once |
| `save-diagnosis-last-diagnosis-saved` | `falseAlarm` | `SaveDiagnosisLast` sends `diagnosisSaved` back to `FinalDecide` once |
| `final-decide-mitigate` | `resolved` | `FinalDecide` sends `mitigate` back to `RecordMitigation` once |
| `final-decide-decision-declined` | `escalated` | `FinalDecide` sends `decisionDeclined` back to `Escalate` once |
| `record-mitigation-mitigation-declined` | `escalated` | `RecordMitigation` sends `mitigationDeclined` back to `Escalate` once |
| `commander-confirms-not-back` | `resolved` | `CommanderConfirms` sends `notBack` back to `RecordMitigation` twice, the second round with the same answers |
| `commander-confirms-confirmation-declined` | `escalated` | `CommanderConfirms` sends `confirmationDeclined` back to `Escalate` once |
| `engineer-confirms-not-back` | `resolved` | `EngineerConfirms` sends `notBack` back to `RecordMitigation` twice, the second round with the same answers |
| `engineer-confirms-confirmation-declined` | `escalated` | `EngineerConfirms` sends `confirmationDeclined` back to `Escalate` once |
| `write-postmortem-postmortem-declined` | `escalated` | `WritePostmortem` sends `postmortemDeclined` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `diagnose-last-revised` | `falseAlarm` | the check sends a malformed answer back once: `DiagnoseLast` |
| `draft-postmortem-revised` | `resolved` | the check sends a malformed answer back once: `DraftPostmortem` |
| `page-on-call-on-call-timed-out` | `falseAlarm` | `PageOnCall`'s deadline passes: `onCallTimedOut` |
| `page-backup-backup-timed-out` | `escalated` | `PageBackup`'s deadline passes: `backupTimedOut` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `write-diagnosis-diagnosis-declined` | `escalated` | `WriteDiagnosis` sends `diagnosisDeclined`, declined |
| `diagnose-last-failed` | `falseAlarm` | `DiagnoseLast` sends `failed` |
| `draft-postmortem-failed` | `resolved` | `DraftPostmortem` sends `failed` |
| `who-confirms-engineer-enough-postmortem-needed-postmortem-needed` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemNeeded` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `save-diagnosis-last-diagnosis-saved-asked-again` | `falseAlarm` | `SaveDiagnosisLast` sends `diagnosisSaved` back to `FinalDecide` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `WriteDiagnosisLast` (speculative) |
| `commander-confirms-not-back-asked-again` | `resolved` | `CommanderConfirms` sends `notBack` back to `RecordMitigation` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `RecordMitigation`, `CommanderConfirms` (speculative) |
| `save-diagnosis-diagnosis-saved-asked-again` | `falseAlarm` | `SaveDiagnosis` sends `diagnosisSaved` back to `Decide` once; asked again first (a needed answer left blank, a cancel declined): `WriteDiagnosis` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer finds the diagnosis wrong a third time, after two rediagnoses? | The engineer must choose mitigate or false alarm. The text allows the assistant to try again "at most twice", so rediagnose is no longer offered. The engineer who acknowledged still owns the incident and can act on their own judgment of the cause, whereas the runbook only describes escalation for unacknowledged pages. | assume | Decide sends the first rediagnosis to Diagnose and the second to DiagnoseLast, whose diagnosis goes to FinalDecide: it offers only mitigate and false alarm. |
| `serviceNotBack` | What happens when the incident commander (or the engineer) says the service is not back? | The engineer mitigates again and updates the record, then confirmation is asked for again (by the incident commander for SEV1, by the engineer for SEV2 and SEV3). This is common incident practice rather than something the text states: an incident stays open until service is confirmed restored. | fact | CommanderConfirms and EngineerConfirms: notBack returns to RecordMitigation with the reason; WhoConfirms then asks the same confirmer again. |
| `engineerDeclines` | What happens when the engineer who acknowledged, or the incident commander, turns down a later step (the decision, the mitigation, the confirmation)? | Escalate to the engineering manager. The text does not cover this. Escalation is already a defined ending for when the responsible people do not take the incident on, and it puts a person with authority in charge instead of leaving a live incident stalled. It also works for the incident commander, whom a backup engineer could not replace. | assume | The declines of Decide, FinalDecide, RecordMitigation, CommanderConfirms, EngineerConfirms and of the forms writing a diagnosis or the postmortem go to Escalate. |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis or the postmortem? | The engineer writes it: the diagnosis (probable cause, affected services, severity SEV1 to SEV3) or the postmortem, and the process carries on as normal. A failure of the AI assistant should not stop incident response or turn an already resolved incident into an escalated one. | assume | Diagnose, DiagnoseLast and DraftPostmortem route failed and checkFailed to WriteDiagnosis, WriteDiagnosisLast and WritePostmortem, whose saved files rejoin the usual route. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The decision, the mitigation and the engineer's confirmation can be answered by either engineer, not only the one who acknowledged.: A form addresses roles, not the person who answered an earlier one; its message names who acknowledged. (source: "The engineer who acknowledged reads the diagnosis")
- postmortem.md is not among the outputs of the resolved end.: An end's outputs are written on every route into it, and SEV3 has no postmortem; the file stays in the run's folder and severity tells whether there is one. (source: "SEV3 needs no postmortem")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged at once.: Waiting out the 15 minutes would only lose time. (source: "If nobody acknowledges in time")
- SEV1 is the gravest severity; the assistant judges which one applies.: The source names the severities without defining them; only SEV1 needs the commander. (source: "a severity from SEV1 to SEV3")
- The escalation is a file, escalation.md, for the engineering manager, who does nothing in the run.: The source stops the runbook there and names no tool to reach the manager. (source: "the runbook stops there")
- An engineer who turns down writing the diagnosis or the postmortem hands the incident to the engineering manager.: The owner escalates when a responsible person turns down a later step; escalation.md then says what is still missing. (source: "the incident is escalated to the engineering manager")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/DiagnoseLast` | assistant | normal | medium | `diagnosed` |
| `Incident/DraftPostmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1591 lines of JSON; 1 process(es), 19 leaves (3 agent), 24 states with composites;
- library: 46 generated files, 8658 lines; 32 generated paths.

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
  Note over Incident: again: PageOnCall —onCallTimedOut→ PageBackup
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, sentDiagnose, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: WriteDiagnosis: asks writeDiagnosis (or backup engineer)
  role_on_call_engineer-->>Incident: answers writeDiagnosis
  Incident->>Incident_agent: DiagnoseLast (diagnosis.md, alert, rediagnoseReason, sentDiagnoseLast)
  Incident_agent-->>Incident: diagnosis.md, DiagnoseLast_rounds, sentDiagnoseLast, severity
  Incident->>role_on_call_engineer: FinalDecide: asks finalDecide (or backup engineer)
  role_on_call_engineer-->>Incident: answers finalDecide
  Incident->>role_on_call_engineer: WriteDiagnosisLast: asks writeDiagnosisLast (or backup engineer)
  role_on_call_engineer-->>Incident: answers writeDiagnosisLast
  Note over Incident: again: Diagnose —failed→ WriteDiagnosis
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: DiagnoseLast —failed→ WriteDiagnosisLast
  Note over Incident: again: SaveDiagnosis —diagnosisSaved→ Decide
  Note over Incident: again: SaveDiagnosisLast —diagnosisSaved→ FinalDecide
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: RecordMitigation: asks recordMitigation (or backup engineer)
  role_on_call_engineer-->>Incident: answers recordMitigation
  Incident->>role_incident_commander: CommanderConfirms: asks commanderConfirms
  role_incident_commander-->>Incident: answers commanderConfirms
  Incident->>role_on_call_engineer: EngineerConfirms: asks engineerConfirms (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirms
  Note over Incident: again: CommanderConfirms —notBack→ RecordMitigation
  Note over Incident: again: EngineerConfirms —notBack→ RecordMitigation
  Note over Incident: Postmortem
  Incident->>Incident_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentDraftPostmortem)
  Incident_agent-->>Incident: postmortem.md, DraftPostmortem_rounds, sentDraftPostmortem
  Incident->>role_on_call_engineer: WritePostmortem: asks writePostmortem (or backup engineer)
  role_on_call_engineer-->>Incident: answers writePostmortem
  Note over Incident: again: DraftPostmortem —failed→ WritePostmortem
  Note over Incident: again: Paging —backupTimedOut→ Escalate
  Note over Incident: again: Diagnosis —diagnosisDeclined→ Escalate
  Note over Incident: again: Diagnosis —decisionDeclined→ Escalate
  Note over Incident: again: Mitigation —mitigationDeclined→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: Postmortem —postmortemDeclined→ Escalate
```


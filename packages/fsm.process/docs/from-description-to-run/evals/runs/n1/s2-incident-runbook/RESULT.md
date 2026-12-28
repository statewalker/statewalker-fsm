# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1891 lines) into 54 files (10822 lines). 41 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: RecordOnCall.recorded "The engineer recorded the mitigation and confirmed the service is back." joins two facts ("and confirmed"): one event per fact, or the fact they share (chart.md, An event is one fact)
processes/Incident/process.fsm.json: RecordBackup.recorded "The engineer recorded the mitigation and confirmed the service is back." joins two facts ("and confirmed"): one event per fact, or the fact they share (chart.md, An event is one fact)
routes: ok (Incident 56 pairs, 26 covering routes; 12 ms)
cases: ok (21 table leaves, 7162 cases, 27 from cases.json; 662 ms)
  paths-needed: 17 crossings, 17 covered, 0 no path checks; keep 3 of 37 paths: escalated, postmortem-failed, real-commander-service-back-sets-2
  branches: 8 decision branches, 8 taken by a path
PASS       commander-not-back-2 (resolved)
PASS       commander-not-back-asked-again (resolved)
PASS       commander-not-back (resolved)
PASS       commander-service-back-sets-2 (resolved)
PASS       commander-service-back-sets (resolved)
PASS       decide-backup-false-alarm-sets-2 (falseAlarm)
PASS       decide-backup-false-alarm (falseAlarm)
PASS       decide-backup-mitigate-sets-2 (resolved)
PASS       decide-backup-undecided (resolved)
PASS       decide-on-call-false-alarm-sets-2 (falseAlarm)
PASS       decide-on-call-mitigate-sets-2 (resolved)
PASS       decide-on-call-undecided (resolved)
PASS       diagnose-check-failed (resolved)
PASS       diagnose-revised (resolved)
PASS       diagnose-stopped (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       manager-taken-sets (escalated)
PASS       manager-turned-down (escalated)
PASS       page-backup-acknowledged-sets-2 (resolved)
PASS       page-backup-acknowledged-sets (resolved)
PASS       page-on-call-acknowledged-sets (resolved)
PASS       postmortem-failed (workStopped)
PASS       postmortem-revised (resolved)
PASS       record-backup-not-back-2 (resolved)
PASS       record-backup-not-back (resolved)
PASS       record-on-call-not-back-2 (resolved)
PASS       record-on-call-not-back (resolved)
PASS       rediagnoses-backup-bound-asked-again (resolved)
PASS       rediagnoses-backup-bound (resolved)
PASS       rediagnoses-backup-twice (falseAlarm)
PASS       rediagnoses-on-call-bound-asked-again (resolved)
PASS       rediagnoses-on-call-bound (resolved)
PASS       rediagnoses-on-call-twice (falseAlarm)
PASS       resolved (resolved)
PASS       work-stopped (workStopped)
  unproved  Incident: 9 of 56 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:unanswered, Manager:deadlinePassed, Manager:reask, PageBackupLate:unanswered, ManagerLate:noAnswer
(the paths a deadline ends, the timers shortened:)
PASS       manager-late-no-answer (escalated)
PASS       page-backup-late-unanswered (escalated)
PASS       page-backup-manager-both-late (escalated)
PASS       page-on-call-late-unanswered (resolved)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-late-unanswered`, `page-backup-late-unanswered`, `manager-late-no-answer`, `page-on-call-page-backup-both-late`, `page-backup-manager-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeeded: minor → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/Tell: told → the end workStopped: sent as workStopped
```

## Acceptance criteria nothing proves

- `Incident/Postmortem`: The draft says only what the alert, the diagnosis and the notes support.

## Review

Three readers who did not write the library read the source and every process as generated, each following one kind of thread to its end: what people say (words), what is promised or bounded (bounds), what the work finds or makes (results).

| round | read | sent to the writer | left open | dropped (quote what is not there) |
| --- | --- | --- | --- | --- |
| 1 | bounds | 3 | 2 | 0 |
| 1 | results | 3 | 1 | 0 |
| 1 | words | 2 | 2 | 0 |
| 2 | bounds | 1 | 0 | 0 |
| 2 | results | 1 | 0 | 0 |
| 2 | words | 2 | 0 | 0 |

Sent to the writer:

- high `Incident/Decide`: The `decide` ask here and the `record` ask in Incident/Mitigate/Record are addressed to both the on-call and the backup engineer, and only the message text says which one it is for. A run therefore accepts a decision, a settled severity or a SEV2/SEV3 service-back confirmation from the engineer who did not acknowledge, including an on-call engineer whose page already expired. (it says: "The engineer who acknowledged reads the diagnosis and chooses one of") Suggested: Address each of the two asks only to the role that `acknowledgedBy` names, for example with one ask or state per engineer.
- medium `Incident/Diagnose`: `rounds.max` 3 counts visits to Diagnose, which the two rediagnoses need in full (the first diagnosis plus two more), and a `revise` after a refused answer is also a visit. If any answer is refused once, a later allowed rediagnosis hits `checkFailed` without the assistant trying, the rediagnosis is still counted, and Decide says no new diagnosis was given. This holds if the round count is not reset when Decide sends the diagnosis back. (it says: "the assistant tries again, at most twice") Suggested: Count the check retries separately for each diagnosis, or raise `rounds.max` so that three diagnoses each keep their own retries (for example 9).
- low `Incident/Postmortem`: When the third diagnosis is rejected (`rediagnosesSpent`), the reason goes only into `rejectionReasons`, which Postmortem does not read, and the following `mitigate` needs no note. With an empty note the postmortem draft presents the rejected diagnosis as the accepted one. (it says: "noting that the diagnosis was wrong") Suggested: Have `rediagnosesSpent` set a record that the last diagnosis was judged wrong, with the reason, and give it to Postmortem and Record.
- high `Incident/Escalate`: When neither engineer acknowledges, the run only writes escalation.md and ends as `escalated`. No ask or message reaches the engineering manager, who is not even a role, yet the end reports that "the incident is with the engineering manager", so an unattended incident can sit with nobody knowing. (it says: "the incident is escalated to the engineering manager and the runbook stops there") Suggested: Add the engineering manager as a role and send them the alert and escalation.md before ending, without the run depending on further incident work from them.
- high `Incident/Postmortem`: Postmortem is not given rejectionReasons, and a note is optional on mitigate. After two rediagnoses, a third reason goes only into rejectionReasons (`rediagnosesSpent`); if the engineer then mitigates with an empty note, the postmortem presents the rejected diagnosis as sound, and no result records that it was wrong. The same happens when a rediagnosis stops in DiagnoseStopped and the engineer mitigates without repeating the reason. (it says: "The engineer chooses mitigate (acting on their own judgement of the cause and noting that the diagnosis was wrong) or false alarm.") Suggested: Give Postmortem rejectionReasons, telling it which reasons still stand against the final diagnosis, and require a note on mitigate once the rediagnoses are spent.
- low `Incident/DiagnoseStopped`: DiagnoseStopped restores proposedSeverity to the last accepted value but leaves diagnosis.md as the refused attempts wrote it. Decide then shows that refused text under "The assistant gave no new diagnosis", possibly with a severity that differs from the prefilled one, and Postmortem treats it as the outdated earlier diagnosis. Suggested: Restore the last accepted diagnosis.md (sentDiagnose) there, or have diagnosisStopped say that the file shown may be an unchecked draft.
- high `Incident/Decide`: The `decide` form, and likewise `record` in Mitigate, is addressed to both the on-call and the backup engineer. Only a line of the message names who acknowledged, so the other engineer can answer: after a backup acknowledgement the silent on-call engineer can still close the incident as a false alarm or record the fix, and on the common route the backup, who was never paged, can do the same. (it says: "The engineer who acknowledged reads the diagnosis and chooses one of") Suggested: Address Decide and Record only to the role in acknowledgedBy, for example by one ask or state per role chosen on that value.
- high `Incident/Escalate`: When neither page is acknowledged (expired or turned down), the run only writes escalation.md and ends `escalated`. No ask or message is addressed to the engineering manager, who is not even a role, so the person who now has to act is never told by the run. (it says: "the incident is escalated to the engineering manager and the runbook stops there") Suggested: Add the engineering manager as a role and send that role the hand-over (alert and why) as a message or notice that does not hold the run open, before it ends `escalated`.
- high `Incident/Decide`: Since the split into DecideOnCall and DecideBackup, `rediagnosesOnCall` and `rediagnosesBackup` are declared only on those inner states. They are not in the Decide phase's inputs or outputs, in any phase cells or in the Incident cells, although `rediagnose` leaves the phase and Diagnose brings the run back into it. Unless the engine keeps such undeclared data after the phase is left, each re-entry reads 0, so `rediagnosesSpent` never fires and a third and later rediagnosis is accepted until Diagnose runs out of rounds. (it says: "the assistant tries again, at most twice") Suggested: Declare both counters in the Incident cells (and as Decide inputs and outputs, with `rejectionReasons` also added to its inputs), so the count survives leaving and re-entering the phase.
- medium `Incident (outputs and contract results)`: The last review's rejected-diagnosis finding is only partly fixed: `standingRejection` and `rejectionReasons` reach the Record asks and Postmortem, but no result of the run. Take a third rejection (`rediagnosesSpent`), or a failed rediagnosis (`DiagnoseStopped`), then mitigate with an empty note: a SEV3 ends `resolved`, and a SEV1/2 whose Postmortem stops ends `workStopped`, with an unmarked `diagnosis.md`, an empty `decisionNote` and a `stopped.md` that does not say the diagnosis was found wrong. (it says: "The engineer chooses mitigate (acting on their own judgement of the cause and noting that the diagnosis was wrong) or false alarm.") Suggested: Add `standingRejection` to Incident's output variables and contract results, so that every end keeps why the diagnosis on file was found wrong.
- high `Incident/Decide`: The counters rediagnosesOnCall and rediagnosesBackup are declared only on DecideOnCall and DecideBackup. They are not in Decide's inputs or outputs, nor in any cells, while `rediagnose` leaves Decide for Diagnose. Judging from these declarations (not run), the count is gone on the next visit, so rediagnose stays on offer without the limit of two and `rediagnosesSpent` is never taken. (it says: "the assistant tries again, at most twice") Suggested: Declare both counters in Incident's cells and list them in Decide's inputs and outputs, as the earlier `rediagnoses` was.
- low `Incident/Mitigate`: A remark the incident commander writes when approving a SEV1 goes into commanderNote, which is local to Mitigate. The phase ends at once and neither the postmortem, a result nor any message reads it, so it is lost. Suggested: Add commanderNote to Mitigate's outputs and the run's results, and to what Postmortem reads.

What the last round sent back was then checked by code only.

Open, each worth an issue:

- medium `Incident/Decide`: After two rediagnoses the form still offers `rediagnose`; only a sentence in the message says the two are used up. An engineer who picks it is asked for a reason if none was given, has it appended to `rejectionReasons`, and is then returned to Decide with no new diagnosis. (it says: "Rediagnose is no longer offered.") Suggested: When `rediagnoses` is 2 or more, show a form whose `decision` enum holds only `mitigate` and `falseAlarm`.
- medium `Incident/Escalate`: When neither engineer acknowledges, the only action is writing `escalation.md` before the run ends as `escalated`; nothing is addressed to the engineering manager. The end then states that the incident is with the manager although no step has told them. (it says: "the incident is escalated to the engineering manager and the runbook stops there") Suggested: Send the manager the alert and the fact that nobody acknowledged, as a notice addressed to an engineering-manager role that does not hold the run open, before it ends.
- medium `Incident/Decide`: Decide and Record are addressed to both the on-call and the backup engineer roles, and only the message text names which one acknowledged. After the backup takes over, the on-call engineer who never acknowledged can still answer and choose false alarm, set the severity or record the mitigation. (it says: "The engineer who acknowledged reads the diagnosis and chooses one of") Suggested: Address Decide and Record only to the role in acknowledgedBy, for example with a separate ask for each role chosen by its value.
- medium `Incident/Postmortem`: After two rediagnoses, a third rejection with its reason takes `rediagnosesSpent`, which stores the reason only in rejectionReasons. If the engineer then picks mitigate and leaves the note blank, having just explained, decisionNote is empty. Postmortem does not read rejectionReasons, so a SEV1 or SEV2 draft presents the rejected diagnosis as correct; the same happens when a rediagnosis stopped and the old diagnosis stays. (it says: "the assistant drafts `postmortem.md` from the alert, the diagnosis and the mitigation notes") Suggested: Keep the reason against the diagnosis that still stands in its own cell (set at rediagnosesSpent, and at rediagnose for when no new diagnosis comes, cleared when a new one is accepted), and have Postmortem read it and say the diagnosis was judged wrong.
- low `Incident/Mitigate`: A remark the incident commander writes when approving goes into commanderNote, which is a cell of Mitigate that ends with the phase: no later step, result or person reads it. Earlier rejection reasons are also overwritten there round by round, so the postmortem never sees why the commander found the service still down. (it says: "For SEV1 the incident commander must confirm the service is back") Suggested: Append each commander comment to a record that leaves Mitigate, such as mitigationNotes marked as the commander's, or a process-level cell that Postmortem reads and the run returns.

## Findings

None is open.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `work-stopped` | `workStopped` | the shortest route to the end `workStopped` |
| `rediagnoses-on-call-bound` | `resolved` | loop `rediagnosesOnCall` taken 2 time(s), then `rediagnosesSpent` |
| `rediagnoses-backup-bound` | `resolved` | loop `rediagnosesBackup` taken 2 time(s), then `rediagnosesSpent` |
| `decide-on-call-undecided` | `resolved` | `DecideOnCall` sends `undecided` back to `DecideOnCall` twice, the second round with the same answers |
| `decide-backup-undecided` | `resolved` | `DecideBackup` sends `undecided` back to `DecideBackup` twice, the second round with the same answers |
| `record-on-call-not-back` | `resolved` | `RecordOnCall` sends `notBack` back to `RecordOnCall` twice, the second round with the same answers |
| `record-backup-not-back` | `resolved` | `RecordBackup` sends `notBack` back to `RecordBackup` twice, the second round with the same answers |
| `commander-not-back` | `resolved` | `Commander` sends `notBack` back to `WhoRecords` twice, the second round with the same answers |
| `page-on-call-late-unanswered` | `resolved` | `PageOnCallLate` sends `unanswered` back to `PageBackup` once |
| `page-backup-late-unanswered` | `escalated` | `PageBackupLate` sends `unanswered` back to `Manager` once |
| `manager-late-no-answer` | `escalated` | `ManagerLate` sends `noAnswer` back to `Escalate` once |
| `diagnose-stopped` | `resolved` | `DiagnoseStopped` sends `diagnoseStopped` back to `WhoDecides` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-manager-both-late` | `escalated` | the deadlines of `PageBackup` and `Manager` both pass |
| `manager-turned-down` | `escalated` | `Manager` sends `turnedDown`, declined |
| `diagnose-check-failed` | `resolved` | `Diagnose` sends `checkFailed` |
| `decide-backup-false-alarm` | `falseAlarm` | `DecideBackup` sends `falseAlarm` |
| `record-on-call-not-back-2` | `resolved` | `RecordOnCall` sends `notBack`, declined |
| `record-backup-not-back-2` | `resolved` | `RecordBackup` sends `notBack`, declined |
| `commander-not-back-2` | `resolved` | `Commander` sends `notBack`, declined |
| `postmortem-failed` | `workStopped` | `Postmortem` sends `failed` |
| `page-on-call-acknowledged-sets` | `resolved` | `PageOnCall` sets `ackNote` where `has(answer.comment)` |
| `page-backup-acknowledged-sets` | `resolved` | `PageBackup` sets `ackNote` where `has(answer.comment)` |
| `page-backup-acknowledged-sets-2` | `resolved` | `PageBackup` sets `ackNote` where not `has(answer.comment)` |
| `manager-taken-sets` | `escalated` | `Manager` sets `managerNote` where `has(answer.comment)` |
| `decide-on-call-mitigate-sets-2` | `resolved` | `DecideOnCall` sets `decisionNote` where not `has(answer.note)` |
| `decide-on-call-false-alarm-sets-2` | `falseAlarm` | `DecideOnCall` sets `decisionNote` where not `has(answer.note)` |
| `decide-backup-mitigate-sets-2` | `resolved` | `DecideBackup` sets `decisionNote` where not `has(answer.note)` |
| `decide-backup-false-alarm-sets-2` | `falseAlarm` | `DecideBackup` sets `decisionNote` where not `has(answer.note)` |
| `commander-service-back-sets` | `resolved` | `Commander` sets `commanderNote` where `has(answer.comment)` |
| `commander-service-back-sets-2` | `resolved` | `Commander` sets `commanderNote` where not `has(answer.comment)` |
| `rediagnoses-on-call-twice` | `falseAlarm` | loop `rediagnosesOnCall` taken twice, then left before its bound |
| `rediagnoses-backup-twice` | `falseAlarm` | loop `rediagnosesBackup` taken twice, then left before its bound |
| `rediagnoses-on-call-bound-asked-again` | `resolved` | loop `rediagnosesOnCall` taken 2 time(s), then `rediagnosesSpent`; asked again first (a needed answer left blank): `DecideOnCall`, `RecordOnCall` (speculative) |
| `rediagnoses-backup-bound-asked-again` | `resolved` | loop `rediagnosesBackup` taken 2 time(s), then `rediagnosesSpent`; asked again first (a needed answer left blank): `DecideBackup`, `RecordBackup` (speculative) |
| `commander-not-back-asked-again` | `resolved` | `Commander` sends `notBack` back to `WhoRecords` twice, the second round with the same answers; asked again first (a needed answer left blank): `Commander` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `i1` | The engineer has sent the diagnosis back twice, and the third diagnosis is still wrong. What can happen next? | Rediagnose is no longer offered. The engineer chooses mitigate (acting on their own judgement of the cause and noting that the diagnosis was wrong) or false alarm. No new hand-off to the engineering manager is added: the text escalates only when nobody acknowledges. The limit of two comes from the text ('the assistant tries again, at most twice'); what remains after it is my choice, because a wrong diagnosis does not stop the engineer from fixing the problem. | assume | The loops on DecideOnCall and DecideBackup: once two are spent, the form asks for mitigate or falseAlarm; a further rediagnose only reopens it, and its reason is kept in standingRejection for Record and the postmortem. |
| `i2` | On a SEV1, the engineer records the fix, but the incident commander finds the service is still down. Where does the incident go? | Back to the same engineer with the commander's reason. They mitigate again and record what they did, and the commander checks again. This repeats until the commander confirms, with no fixed limit. The text requires that 'the incident commander must confirm the service is back'; the loop is standard practice, not text. | fact | Commander.notBack leads to WhoRecords, back to the engineer who acknowledged, with commanderNote; no loop bound. |
| `i3` | The engineer chose mitigate, but the fix does not work and they cannot confirm the service is back. Can they do anything other than keep trying? | The incident stays open in Mitigate and the engineer keeps working until they can confirm the service is back. It cannot end as resolved without that confirmation, and it does not return to diagnosis. Pulling in other people, including the manager, happens outside the runbook; no new escalation branch is added, since the text escalates only when nobody acknowledges the page. | assume | RecordOnCall.notBack and RecordBackup.notBack reopen the same form, mitigationNotes kept and added to. |
| `i4` | An engineer acknowledges the page, then goes silent: an hour later they have neither made a decision on the diagnosis nor recorded a mitigation. Does anything happen by itself? | No. The text puts a 15-minute limit only on acknowledging the page ('They must acknowledge within 15 minutes'). After that the incident stays open and waits for the engineer, with no automatic paging of the backup or escalation. I accept this as the smallest reading; reminders would be optional, not required. | assume | Only the pages, and the notice to the manager, have a deadline; undecided and notBack keep the incident open with the same engineer. |
| `i5` | The assistant rates an incident SEV3, but the engineer agrees with the cause and considers it a SEV1. Whose severity decides whether the commander must confirm and a postmortem is written? | The engineer's. At Decide, when choosing mitigate, they accept the assistant's severity or change it, without using up a rediagnosis. The severity they settle on governs commander confirmation and the postmortem. This is practice, not text: the assistant's severity is a proposal, and the human responder has the final say. | fact | The severity field of DecideOnCall and DecideBackup sets severity (prefilled with proposedSeverity); WhoConfirms and PostmortemNeeded read severity. |
| `i6` | The assistant has drafted the postmortem for a SEV1 or SEV2. Must someone accept it before the incident ends as resolved? | No. The step only asks that 'the assistant drafts `postmortem.md`', so the incident ends as resolved once the draft is written. Review and refinement happen outside this runbook. | fact | Postmortem.drafted leads to the end resolved. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert and starts the run with it. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

None.

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging it, at once.: Waiting out the 15 minutes would only delay the next page. (source: "If nobody acknowledges in time")
- When the assistant gives no diagnosis, the engineer decides without it and gives the severity.: The engineer has taken the incident and can fix it on their own judgement. (source: "(engine) an agent that gives no usable answer")
- The engineering manager is sent the incident as a form; the run ends escalated on any answer, and after 15 minutes without one.: The manager must be told, yet the runbook stops there and asks no more of them; the limit is that of the other pages. (source: "the incident is escalated to the engineering manager and the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1891 lines of JSON; 1 process(es), 21 leaves (2 agent), 24 states with composites;
- library: 54 generated files, 10822 lines; 41 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_engineering_manager as engineering manager
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Incident->>Incident_agent: Diagnose (diagnosis.md, ackNote, alert, rediagnosesBackup, rediagnosesOnCall, rejectionReasons, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, acceptedProposedSeverity, diagnosisStopped, proposedSeverity, sentDiagnose, standingRejection
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: Decide
  Incident->>role_backup_engineer: DecideBackup: asks decideBackup
  role_backup_engineer-->>Incident: answers decideBackup
  Incident->>role_on_call_engineer: DecideOnCall: asks decideOnCall
  role_on_call_engineer-->>Incident: answers decideOnCall
  Incident->>role_engineering_manager: Manager: asks manager
  role_engineering_manager-->>Incident: answers manager
  Note over Incident: Mitigate
  Incident->>role_backup_engineer: RecordBackup: asks recordBackup
  role_backup_engineer-->>Incident: answers recordBackup
  Incident->>role_on_call_engineer: RecordOnCall: asks recordOnCall
  role_on_call_engineer-->>Incident: answers recordOnCall
  Incident->>role_incident_commander: Commander: asks commander
  role_incident_commander-->>Incident: answers commander
  Note over Incident: again: RecordOnCall —recorded→ WhoConfirms
  Note over Incident: again: Commander —notBack→ WhoRecords
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, commanderNote, decisionNote, diagnosisStopped, mitigationNotes, severity, standingRejection)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageOnCallLate —unanswered→ PageBackup
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: DiagnoseStopped —diagnoseStopped→ Decide
  Note over Incident: again: Manager —turnedDown→ Escalate
  Note over Incident: again: PageBackupLate —unanswered→ Manager
  Note over Incident: again: ManagerLate —noAnswer→ Escalate
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
```


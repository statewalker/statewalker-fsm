# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1396 lines) into 42 files (7684 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 51 pairs, 24 covering routes; 9 ms)
cases: ok (18 table leaves, 1805 cases, 21 from cases.json; 279 ms)
  paths-needed: 9 crossings, 9 covered, 0 no path checks; keep 2 of 27 paths: decide-finally-decision-declined, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirms-confirmation-declined (escalated)
PASS       commander-confirms-not-back-asked-again (resolved)
PASS       commander-confirms-not-back (resolved)
PASS       decide-finally-decision-declined (escalated)
PASS       decide-finally-mitigate-asked-again (resolved)
PASS       decide-finally-mitigate (resolved)
PASS       decide-without-diagnosis-decision-declined (escalated)
PASS       decide-without-diagnosis-mitigate (resolved)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirms-confirmation-declined (escalated)
PASS       engineer-confirms-not-back-asked-again (resolved)
PASS       engineer-confirms-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-declined (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-turned-down (escalated)
PASS       postmortem-check-failed (resolved)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
PASS       who-confirms-engineer-enough-needs-postmortem-postmortem-due (resolved)
  unproved  Incident: 8 of 51 pair(s) no path's trace takes, each on a covering route: PageOnCall:deadlinePassed, PageOnCall:reask, PageBackup:deadlinePassed, PageBackup:reask, PageOnCallLate:onCallSilent, PageBackupLate:backupSilent, Diagnosis/DecideFinally:reask, Diagnosis/DecideWithoutDiagnosis:reask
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `decide-finally-mitigate` | `resolved` | `DecideFinally` sends `mitigate` back to `Mitigate` once |
| `decide-finally-decision-declined` | `escalated` | `DecideFinally` sends `decisionDeclined` back to `Escalate` once |
| `decide-without-diagnosis-mitigate` | `resolved` | `DecideWithoutDiagnosis` sends `mitigate` back to `Mitigate` once |
| `decide-without-diagnosis-decision-declined` | `escalated` | `DecideWithoutDiagnosis` sends `decisionDeclined` back to `Escalate` once |
| `mitigate-mitigation-declined` | `escalated` | `Mitigate` sends `mitigationDeclined` back to `Escalate` once |
| `commander-confirms-not-back` | `resolved` | `CommanderConfirms` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirms-confirmation-declined` | `escalated` | `CommanderConfirms` sends `confirmationDeclined` back to `Escalate` once |
| `engineer-confirms-not-back` | `resolved` | `EngineerConfirms` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirms-confirmation-declined` | `escalated` | `EngineerConfirms` sends `confirmationDeclined` back to `Escalate` once |
| `page-on-call-late-on-call-silent` | `falseAlarm` | `PageOnCallLate` sends `onCallSilent` back to `PageBackup` once |
| `page-backup-late-backup-silent` | `escalated` | `PageBackupLate` sends `backupSilent` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-turned-down` | `escalated` | `PageBackup` sends `turnedDown`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `postmortem-check-failed` | `resolved` | `Postmortem` sends `checkFailed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `who-confirms-engineer-enough-needs-postmortem-postmortem-due` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `NeedsPostmortem` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `decide-finally-mitigate-asked-again` | `resolved` | `DecideFinally` sends `mitigate` back to `Mitigate` once; asked again first (a needed answer left blank): `Decide`, `Mitigate` (speculative) |
| `commander-confirms-not-back-asked-again` | `resolved` | `CommanderConfirms` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank): `CommanderConfirms` (speculative) |
| `engineer-confirms-not-back-asked-again` | `resolved` | `EngineerConfirms` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank): `EngineerConfirms` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer finds the diagnosis wrong again after two rediagnoses? | Ask the engineer to choose between mitigate and false alarm. The limit of two only removes the rediagnose option; a possibly live incident should stay with the engineer already working it, not stop the runbook. | assume | Loop rediagnoses: past two, Decide sends rediagnosesSpent to DecideFinally, which offers only mitigate and false alarm. |
| `loop-exhausted:Incident.loops.rediagnoses.exhausted` | after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to Escalate; the source does not say: is that right? | No. After two rediagnoses, do not escalate automatically. Return to Decide with only mitigate and false alarm offered. The text's 'at most twice' caps the retries, and its only stated escalation is for unacknowledged pages. | assume | Loop rediagnoses: past two, Decide sends rediagnosesSpent to DecideFinally, which offers only mitigate and false alarm. |
| `serviceNotBack` | What happens when the incident commander or the engineer says the service is not back? | Back to the engineer, who mitigates again and records what they did, then confirmation is asked again. This is common practice, not stated in the text: an incident is not resolved until the service is confirmed back. | fact | CommanderConfirms and EngineerConfirms: notBack goes to Mitigate, then through WhoConfirms to the confirmation again. |
| `personDeclines` | Where does the incident go when the engineer who acknowledged, or the incident commander, turns down a later step? | Escalate to the engineering manager. Someone who had taken on the incident and now declines a step needs a person with authority to reassign it, and the text's backup path is only for a missed acknowledgement. | assume | The declined answers of Decide, DecideFinally, DecideWithoutDiagnosis, Mitigate, CommanderConfirms and EngineerConfirms go to Escalate. |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis? | Let the engineer decide without a diagnosis, saying clearly that none was produced, and have the engineer set the severity (SEV1 to SEV3), since later steps depend on it. An acknowledged engineer can work from the alert, so a failed assistant should not hold up mitigation. | assume | Diagnose: failed and checkFailed go to NoteNoDiagnosis, then DecideWithoutDiagnosis, where the engineer sets the severity. |
| `postmortemFails` | How does a resolved SEV1 or SEV2 incident end when the assistant cannot draft the postmortem? | Resolved, saying the postmortem is missing so that someone writes it by hand. This is common practice, not stated in the text: the service is already confirmed back, and a failed draft does not reopen the incident. | fact | Postmortem: failed and checkFailed set postmortemMissing and end resolved. |

## Outside systems and their fakes

- monitoring: The monitoring system, which raises the alert that starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The forms of the engineer who acknowledged are open to both the on-call and the backup engineer; the messages name the one who acknowledged: A form addresses roles, not the particular person who answered an earlier one. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged at once: Waiting out the 15 minutes would gain nothing. (source: "If nobody acknowledges in time")
- The escalation is a file, escalation.md, for the engineering manager, who answers nothing in this run: The source names no channel, and the runbook stops there. (source: "the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1396 lines of JSON; 1 process(es), 18 leaves (2 agent), 21 states with composites;
- library: 42 generated files, 7684 lines; 29 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, sentDiagnose, whyWrong)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, acceptedSeverity, sentDiagnose, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinally: asks decideFinally (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinally
  Incident->>role_on_call_engineer: DecideWithoutDiagnosis: asks decideWithoutDiagnosis (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideWithoutDiagnosis
  Note over Incident: again: Diagnose —failed→ DiagnoseStopped
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirms: asks commanderConfirms
  role_incident_commander-->>Incident: answers commanderConfirms
  Incident->>role_on_call_engineer: EngineerConfirms: asks engineerConfirms (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirms
  Note over Incident: again: CommanderConfirms —notBack→ Mitigate
  Note over Incident: again: EngineerConfirms —notBack→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —turnedDown→ Escalate
  Note over Incident: again: PageOnCallLate —onCallSilent→ PageBackup
  Note over Incident: again: Mitigation —mitigationDeclined→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: PageBackupLate —backupSilent→ Escalate
  Note over Incident: again: Postmortem —failed→ PostmortemStopped
```


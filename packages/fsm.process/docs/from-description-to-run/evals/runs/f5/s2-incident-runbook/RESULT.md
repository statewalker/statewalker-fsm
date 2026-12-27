# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1381 lines) into 42 files (7563 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: PageOnCall.onCallSilent "The on-call engineer did not acknowledge within 15 minutes.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
processes/Incident/process.fsm.json: PageBackup.backupSilent "The backup engineer did not acknowledge within 15 minutes.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
routes: ok (Incident 49 pairs, 23 covering routes; 9 ms)
cases: ok (16 table leaves, 1098 cases, 21 from cases.json; 248 ms)
  paths-needed: 11 crossings, 11 covered, 0 no path checks; keep 2 of 27 paths: commander-confirm-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-not-back-2 (resolved)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       compose-diagnosis-diagnosis-written-asked-again (resolved)
PASS       compose-diagnosis-diagnosis-written (resolved)
PASS       decide-final-false-alarm (falseAlarm)
PASS       decide-final-handed-over (escalated)
PASS       diagnose-failed (resolved)
PASS       diagnose-revised (resolved)
PASS       engineer-confirm-confirmation-declined (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-declined (escalated)
PASS       page-backup-acknowledged (resolved)
PASS       page-backup-backup-declined (escalated)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound-asked-again (resolved)
PASS       rediagnoses-bound (resolved)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
PASS       who-confirms-engineer-enough-postmortem-needed-postmortem-due (resolved)
PASS       write-diagnosis-diagnosis-declined (escalated)
PASS       write-postmortem-postmortem-declined (escalated)
  unproved  Incident: 7 of 49 pair(s) no path's trace takes, each on a covering route: PageOnCall:onCallSilent, PageOnCall:reask, PageBackup:backupSilent, PageBackup:reask, Diagnosis/DecideFinal:reask, Mitigation/EngineerConfirm:reask, WritePostmortem:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-backup-silent (escalated)
PASS       page-on-call-on-call-silent (resolved)
PASS       page-on-call-page-backup-both-late (escalated)
```

**Shortened timers.** The library keeps the source's own times, so run as it is, a path that waits prints `NOT ENDED`. The paths above ran in copies whose timers pass at once (only the clock differs):

- the forms' deadlines pass too: `page-on-call-on-call-silent`, `page-backup-backup-silent`, `page-on-call-page-backup-both-late`.

To run them again, compile and check the model as a whole (`formalize3/check.sh model.json <work>`), or make a copy by hand: `node formalize3/compiler/short.ts <work> <copy> waits` (or `deadlines`), then the skill's `check.sh <copy>`.

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/ComposePostmortem: postmortemWritten → the end resolved: sent as resolved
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
| `rediagnoses-bound` | `resolved` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `compose-diagnosis-diagnosis-written` | `resolved` | `ComposeDiagnosis` sends `diagnosisWritten` back to `Decide` once |
| `decide-final-handed-over` | `escalated` | `DecideFinal` sends `handedOver` back to `Escalate` once |
| `mitigate-mitigation-declined` | `escalated` | `Mitigate` sends `mitigationDeclined` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-confirmation-declined` | `escalated` | `EngineerConfirm` sends `confirmationDeclined` back to `Escalate` once |
| `write-postmortem-postmortem-declined` | `escalated` | `WritePostmortem` sends `postmortemDeclined` back to `Escalate` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-on-call-silent` | `resolved` | `PageOnCall`'s deadline passes: `onCallSilent` |
| `page-backup-backup-silent` | `escalated` | `PageBackup`'s deadline passes: `backupSilent` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-failed` | `resolved` | `Diagnose` sends `failed` |
| `write-diagnosis-diagnosis-declined` | `escalated` | `WriteDiagnosis` sends `diagnosisDeclined`, declined |
| `decide-final-false-alarm` | `falseAlarm` | `DecideFinal` sends `falseAlarm` |
| `commander-confirm-not-back-2` | `resolved` | `CommanderConfirm` sends `notBack`, declined |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `who-confirms-engineer-enough-postmortem-needed-postmortem-due` | `resolved` | `WhoConfirms` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemDue` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `rediagnoses-bound-asked-again` | `resolved` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent`; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `compose-diagnosis-diagnosis-written-asked-again` | `resolved` | `ComposeDiagnosis` sends `diagnosisWritten` back to `Decide` once; asked again first (a needed answer left blank, a cancel declined): `WriteDiagnosis` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after two new diagnoses? | The engineer chooses between mitigate and false alarm only. If they mitigate, they work from their own findings and record them in the mitigation notes. This keeps the incident with the engineer already working on it: the text limits only the retries ("at most twice") and does not make a disputed diagnosis a reason to escalate. | assume | Loop rediagnoses: exhausted goes to step DecideFinal (mitigate or false alarm only); Mitigate asks for the engineer's own findings in the notes. |
| `loop-exhausted:Incident.loops.rediagnoses.exhausted` | after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to Escalate; the source does not say: is that right? | No, do not escalate. After the second rediagnosis, return to Decide with only mitigate and false alarm available, because an acknowledged engineer can still act and the text escalates only when nobody acknowledges. | assume | Loop rediagnoses: a third request to rediagnose goes to DecideFinal, the decision with only mitigate and false alarm, not to Escalate. |
| `serviceNotBack` | What happens when the incident commander or the engineer does not confirm that the service is back? | The engineer mitigates again, told what is still wrong. This is normal incident practice rather than something in the text: an incident is not resolved until the service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, whose message shows notBackReason. |
| `engineerStepsBack` | Where does the incident go when the engineer who acknowledged turns down a later step (the decision, the mitigation or their own confirmation)? | Escalate to the engineering manager. The text pages the backup only when the primary does not acknowledge, and a live incident whose owner has stepped back needs someone with authority to reassign it. | assume | The declined answers of Decide, DecideFinal, WriteDiagnosis, Mitigate, EngineerConfirm and WritePostmortem go to Escalate. |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis or the postmortem? | The engineer writes it. A diagnosis written by the engineer must still give the probable cause, affected services and a severity from SEV1 to SEV3, because later steps depend on the severity. A failure of the assistant should not stop or escalate an incident while an engineer is available. | assume | Diagnose failed and checkFailed go to WriteDiagnosis (cause, services and severity required), then ComposeDiagnosis; Postmortem failed and checkFailed go to WritePostmortem, then ComposePostmortem. |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- Every step of the engineer who acknowledged (decision, mitigation, own confirmation, a diagnosis or postmortem the assistant could not write) is open to both the on-call and the backup engineer; the form names which of them acknowledged.: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the next one is paged, or the incident escalated, at once.: Waiting out the 15 minutes would gain nothing. (source: "If nobody acknowledges in time")
- The escalation is a file, escalation.md, with the alert, the reason and what is known so far.: The source names no channel to the engineering manager; the manager needs to know what is handed on. (source: "the incident is escalated to the engineering manager")
- SEV1 is the most severe; the assistant judges the severity from the alert.: The source gives no criteria for the three severities. (source: "a severity from SEV1 to SEV3")
- After a disputed last diagnosis, its severity still decides who confirms and whether a postmortem is due.: Neither the source nor the owner gives the engineer a way to change the severity when no new diagnosis is left. (source: "a severity from SEV1 to SEV3")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1381 lines of JSON; 1 process(es), 16 leaves (2 agent), 19 states with composites;
- library: 42 generated files, 7563 lines; 29 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason, sentDiagnose)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, sentDiagnose, severity
  Incident->>role_on_call: Decide: asks decide (or backup)
  role_on_call-->>Incident: answers decide
  Incident->>role_on_call: WriteDiagnosis: asks writeDiagnosis (or backup)
  role_on_call-->>Incident: answers writeDiagnosis
  Incident->>role_on_call: DecideFinal: asks decideFinal (or backup)
  role_on_call-->>Incident: answers decideFinal
  Note over Incident: again: Diagnose —failed→ WriteDiagnosis
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: ComposeDiagnosis —diagnosisWritten→ Decide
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
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, sentPostmortem)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, sentPostmortem
  Incident->>role_on_call: WritePostmortem: asks writePostmortem (or backup)
  role_on_call-->>Incident: answers writePostmortem
  Note over Incident: again: PageOnCall —onCallSilent→ PageBackup
  Note over Incident: again: Diagnosis —handedOver→ Escalate
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —backupDeclined→ Escalate
  Note over Incident: again: PageBackup —backupSilent→ Escalate
  Note over Incident: again: Mitigation —mitigationDeclined→ Escalate
  Note over Incident: again: Mitigation —confirmationDeclined→ Escalate
  Note over Incident: again: Postmortem —failed→ WritePostmortem
  Note over Incident: again: WritePostmortem —postmortemDeclined→ Escalate
```


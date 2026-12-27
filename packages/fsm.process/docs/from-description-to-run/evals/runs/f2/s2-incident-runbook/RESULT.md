# RESULT

Verified with stand-ins, no real agent tried: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1319 lines) into 42 files (7223 lines). 29 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 50 pairs, 25 covering routes; 8 ms)
cases: ok (16 table leaves, 1084 cases, 21 from cases.json; 165 ms)
  paths-needed: 10 crossings, 10 covered, 0 no path checks; keep 2 of 27 paths: commander-confirm-not-back-asked-again, real-postmortem-needed-postmortem-needed-arm-1
  branches: 4 decision branches, 4 taken by a path
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       commander-confirm-unconfirmed (escalated)
PASS       confirmer-engineer-enough-postmortem-needed-postmortem-needed (resolved)
PASS       decide-finally-mitigating-asked-again (resolved)
PASS       decide-finally-mitigating (resolved)
PASS       decide-finally-undecided (escalated)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       diagnose-self-undiagnosed (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       engineer-confirm-unconfirmed (escalated)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-given-up (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       postmortem-failed (resolved)
PASS       postmortem-needed-postmortem-needed-arm-1 (resolved)
PASS       postmortem-revised (resolved)
PASS       postmortem-self-postmortem-given-up (escalated)
PASS       record-diagnosis-diagnosis-recorded-asked-again (falseAlarm)
PASS       record-diagnosis-diagnosis-recorded (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 7 of 50 pair(s) no path's trace takes, each on a covering route: Page/PageOnCall:onCallSilent, Page/PageOnCall:reask, Page/PageBackup:backupSilent, Page/PageBackup:reask, Diagnosis/DecideFinally:reask, Mitigation/EngineerConfirm:reask, PostmortemSelf:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-backup-silent (escalated)
PASS       page-on-call-on-call-silent (falseAlarm)
PASS       page-on-call-page-backup-both-late (escalated)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Incident/PostmortemStage: dissolved into its parent: it shares 2 cell(s) inside while 5 cross it (a composite groups states that share cells)
EVENT   Incident/PostmortemNeeded: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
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
| `record-diagnosis-diagnosis-recorded` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideFinally` once |
| `decide-finally-mitigating` | `resolved` | `DecideFinally` sends `mitigating` back to `Mitigate` once |
| `decide-finally-undecided` | `escalated` | `DecideFinally` sends `undecided` back to `Escalate` once |
| `mitigate-mitigation-given-up` | `escalated` | `Mitigate` sends `mitigationGivenUp` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-unconfirmed` | `escalated` | `CommanderConfirm` sends `unconfirmed` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-unconfirmed` | `escalated` | `EngineerConfirm` sends `unconfirmed` back to `Escalate` once |
| `postmortem-self-postmortem-given-up` | `escalated` | `PostmortemSelf` sends `postmortemGivenUp` back to `Escalate` once |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-on-call-silent` | `falseAlarm` | `PageOnCall`'s deadline passes: `onCallSilent` |
| `page-backup-backup-silent` | `escalated` | `PageBackup`'s deadline passes: `backupSilent` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `diagnose-self-undiagnosed` | `escalated` | `DiagnoseSelf` sends `undiagnosed`, declined |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `postmortem-needed-postmortem-needed-arm-1` | `resolved` | `PostmortemNeeded` sends `postmortemNeeded` by the arm 1 of its condition: `vars.severity == "SEV1"` |
| `rediagnoses-twice` | `falseAlarm` | loop `rediagnoses` taken twice, then left before its bound |
| `confirmer-engineer-enough-postmortem-needed-postmortem-needed` | `resolved` | `Confirmer` sends `engineerEnough`, then `PostmortemNeeded` sends `postmortemNeeded` |
| `decide-finally-mitigating-asked-again` | `resolved` | `DecideFinally` sends `mitigating` back to `Mitigate` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `Mitigate` (speculative) |
| `record-diagnosis-diagnosis-recorded-asked-again` | `falseAlarm` | `RecordDiagnosis` sends `diagnosisRecorded` back to `DecideFinally` once; asked again first (a needed answer left blank, a cancel declined): `DiagnoseSelf` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `CommanderConfirm` (speculative) |

Notes:
- path postmortem-needed-postmortem-needed-arm-2 dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | What happens when the engineer still finds the diagnosis wrong after the assistant tried again twice? | The engineer must choose between mitigate and false alarm; rediagnose is no longer offered. This is a choice, not stated in the text: the aim is to restore service, the engineer who knows why the diagnosis is wrong can still fix it, and escalating would stop the runbook. If the diagnosed severity is also wrong, the engineer should be able to correct it, since it decides who confirms and whether there is a postmortem. | assume | loops.rediagnoses.exhausted routes to DecideFinally, which offers mitigate and false alarm and lets the engineer correct severity |
| `serviceNotBack` | What happens when the incident commander, or the engineer for SEV2 and SEV3, finds the service not back? | It goes back to the engineer, who mitigates again, records what they did, and has it confirmed again. This is common incident practice rather than text: an incident is not resolved until service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate with the reason, then to confirmation again |
| `engineerGivesUp` | Where does the incident go when the engineer who acknowledged cannot decide, mitigate or confirm, or the commander gives no confirmation? | Escalate to the engineering manager. The text only escalates when nobody acknowledges, but the manager is the one escalation point it names, and a stalled incident should not be left unattended. | assume | The declined answer of every form after the acknowledgement goes to Escalate |
| `severityScale` | What makes an incident SEV1, SEV2 or SEV3? The severity decides who confirms and whether there is a postmortem. | SEV1: a service is down or unusable for customers; SEV2: a service is degraded; SEV3: little or no effect on customers. The text gives no definitions; this is a common scale, acceptable until the team supplies its own. | assume | Diagnose's brief; the severity fields of DiagnoseSelf and DecideFinally |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis or the postmortem? | The engineer goes on without it: they diagnose from the alert themselves and set the severity, or write the postmortem themselves for SEV1 and SEV2. This is practice, not text: incident response should not be blocked or handed off just because an assisting tool failed. | fact | Diagnose failed/checkFailed go to DiagnoseSelf, RecordDiagnosis, DecideFinally; Postmortem failed/checkFailed go to PostmortemSelf, RecordPostmortem |

## Outside systems and their fakes

- monitoring: The monitoring system whose alert starts the runbook. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- Every form of the engineer (Decide, DiagnoseSelf, DecideFinally, Mitigate, EngineerConfirm, PostmortemSelf) is open to both the on-call and the backup engineer, not only to the one who acknowledged: A form addresses roles, not the person who answered an earlier one; its message names the engineer who acknowledged. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down is treated at once as one who does not acknowledge: Waiting out the 15 minutes would gain nothing. (source: "If nobody acknowledges in time")
- The page is the form sent to the engineer; no pager system is modelled: The source names no paging tool. (source: "Page the on-call engineer.")
- The escalation hands the manager a note, escalation.md, made of what the run knows: The source does not say how the manager gets the incident; the runbook stops there. (source: "the incident is escalated to the engineering manager")
- postmortem.md has one section for each of its three sources: The source gives no layout; the sections let a rule check that each was used. (source: "from the alert, the diagnosis and the mitigation notes")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1319 lines of JSON; 1 process(es), 16 leaves (2 agent), 20 states with composites;
- library: 42 generated files, 7223 lines; 29 generated paths.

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
  Note over Incident: again: PageOnCall —onCallSilent→ PageBackup
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, whyWrong)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DiagnoseSelf: asks diagnoseSelf (or backup engineer)
  role_on_call_engineer-->>Incident: answers diagnoseSelf
  Incident->>role_on_call_engineer: DecideFinally: asks decideFinally (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinally
  Note over Incident: again: Diagnose —failed→ DiagnoseSelf
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ DecideFinally
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity, whyWrong)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Incident->>role_on_call_engineer: PostmortemSelf: asks postmortemSelf (or backup engineer)
  role_on_call_engineer-->>Incident: answers postmortemSelf
  Note over Incident: again: Page —backupSilent→ Escalate
  Note over Incident: again: Diagnosis —undecided→ Escalate
  Note over Incident: again: Diagnosis —undiagnosed→ Escalate
  Note over Incident: again: Mitigation —mitigationGivenUp→ Escalate
  Note over Incident: again: Mitigation —unconfirmed→ Escalate
  Note over Incident: again: Postmortem —failed→ PostmortemSelf
  Note over Incident: again: PostmortemSelf —postmortemGivenUp→ Escalate
```


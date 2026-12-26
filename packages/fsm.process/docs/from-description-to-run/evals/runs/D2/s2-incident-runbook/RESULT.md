# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (773 lines) into 21 files (3137 lines). 9 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 35 pairs, 16 covering routes; 5 ms)
cases: ok (10 table leaves, 2421 cases, 15 from cases.json; 120 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 10 paths: engineer-confirm-service-not-back, real-engineer-confirm-service-not-back
PASS       check-failed (checkFailed)
PASS       commander-confirm-escalated (escalated)
PASS       engineer-confirm-escalated (escalated)
PASS       engineer-confirm-service-not-back (resolved)
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       mitigate-escalated (escalated)
PASS       rediagnoses-bound (escalated)
  unproved  Incident: 15 of 35 pair(s) no path's trace takes, each on a covering route: PageOnCall:onCallSilent, PageOnCall:reask, PageBackup:acknowledged, PageBackup:reask, Diagnosis/Decide:reask, Mitigate:reask, CommanderConfirm:serviceConfirmed, CommanderConfirm:serviceNotBack, CommanderConfirm:reask, EngineerConfirm:reask, PostmortemNeed:postmortemNeeded, Postmortem:resolved …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PageBackup: backupDeclined → the end escalated: sent as escalated
EVENT   Incident/PageBackup: backupSilent → the end escalated: sent as escalated
EVENT   Incident/Decide: rediagnosesSpent → the end escalated: sent as escalated
EVENT   Incident/Decide: decisionDeclined → the end escalated: sent as escalated
EVENT   Incident/Mitigate: mitigationDeclined → the end escalated: sent as escalated
EVENT   Incident/CommanderConfirm: confirmationDeclined → the end escalated: sent as escalated
EVENT   Incident/EngineerConfirm: confirmationDeclined → the end escalated: sent as escalated
EVENT   Incident/PostmortemNeed: postmortemSkipped → the end resolved: sent as resolved
EVENT   Incident/Postmortem: postmortemDrafted → the end resolved: sent as resolved
```

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `rediagnoses-bound` | `escalated` | loop `rediagnoses` taken 2 time(s), then `escalated` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `commander-confirm-service-not-back` | `resolved` | `CommanderConfirm` sends `serviceNotBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-service-not-back` | `resolved` | `EngineerConfirm` sends `serviceNotBack` back to `Mitigate` twice, the second round with the same answers |
| `diagnose-revised` | `resolved` | `Diagnose`'s check sends a malformed answer back once |
| `postmortem-revised` | `resolved` | `Postmortem`'s check sends a malformed answer back once |
| `mitigate-escalated` | `escalated` | `Mitigate` sends `escalated` |
| `commander-confirm-escalated` | `escalated` | `CommanderConfirm` sends `escalated` |
| `engineer-confirm-escalated` | `escalated` | `EngineerConfirm` sends `escalated` |

Notes:
- path resolved dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)
- path page-backup-acknowledged dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)
- path commander-confirm-service-not-back dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)
- path diagnose-revised dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)
- path postmortem-revised dropped: not realizable by the generated data (Confirmer sends engineerEnough, not commanderNeeded)

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `serviceNotBack` | When the incident commander (SEV1) or the engineer (SEV2, SEV3) finds the service is not back, where does the incident go? | Back to the engineer, who mitigates again with the reason. This is practice, not text: an unconfirmed fix means the incident is still open and mitigation continues. | fact | CommanderConfirm and EngineerConfirm: serviceNotBack → Mitigate, with notBackReason (as the default) |
| `rediagnosesSpent` | After two rediagnoses, what happens when the engineer finds the third diagnosis wrong too? | Escalated to the engineering manager. The text caps retries ("at most twice") but does not say what follows; escalating is chosen because a live incident still undiagnosed after three attempts needs more help, not a forced choice between mitigate and false alarm. | fact | Loop rediagnoses on Decide: rediagnosesSpent → the end escalated (as the default) |

## Outside systems and their fakes

- monitoring: The monitoring system that raises the alert. No fake: the agents' outputs record what would be sent..

## Departures (what the model cannot express)

- Decide, Mitigate and EngineerConfirm are addressed to the role `engineer`, with acknowledgedBy shown in the message.: A form addresses a role, not the particular person who acknowledged. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the backup is paged at once, or the incident is escalated.: Waiting out the 15 minutes would gain nothing. (source: "If nobody acknowledges in time")
- An engineer or commander who declines a later step escalates the incident.: Escalated is the only named end that hands the work on. (source: "escalated")

## Out of scope

- What the engineering manager does with an escalated incident.: The runbook stops at the escalation; the caller hands the run over on the `escalated` end. (source: "the runbook stops there")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `postmortemDrafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 773 lines of JSON; 1 process(es), 10 leaves (2 agent), 12 states with composites;
- library: 21 generated files, 3137 lines; 9 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor Person
  participant Incident_agent as Incident agent
  Incident->>Person: PageOnCall: asks pageOnCall
  Person-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, rediagnoseReason)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>Person: Decide: asks decide
  Person-->>Incident: answers decide
  Note over Incident: again: Decide —diagnosisWrong→ Diagnose
  Incident->>Person: PageBackup: asks pageBackup
  Person-->>Incident: answers pageBackup
  Incident->>Person: Mitigate: asks mitigate
  Person-->>Incident: answers mitigate
  Incident->>Person: CommanderConfirm: asks commanderConfirm
  Person-->>Incident: answers commanderConfirm
  Incident->>Person: EngineerConfirm: asks engineerConfirm
  Person-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageOnCall —onCallSilent→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: CommanderConfirm —serviceNotBack→ Mitigate
  Note over Incident: again: EngineerConfirm —serviceConfirmed→ PostmortemNeed
  Note over Incident: again: EngineerConfirm —serviceNotBack→ Mitigate
```


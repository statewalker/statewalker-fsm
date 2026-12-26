# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (814 lines) into 28 files (4239 lines). 16 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 38 pairs, 18 covering routes; 5 ms)
cases: ok (11 table leaves, 3373 cases, 19 from cases.json; 218 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 17 paths: engineer-confirm-not-back, real-resolved
PASS       check-failed (checkFailed)
PASS       commander-confirm-not-back (escalated)
PASS       decide-final-escalated (escalated)
PASS       decide-final-mitigate (resolved)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-not-back-2 (resolved)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       mitigate-escalated (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-escalated (escalated)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 11 of 38 pair(s) no path's trace takes, each on a covering route: PageOnCall:unacknowledged, PageOnCall:reask, PageBackup:reask, Decide:reask, Mitigate:reask, DecideFinal:reask, CommanderConfirm:serviceBack, CommanderConfirm:reask, EngineerConfirm:reask, Postmortem:failed, Postmortem:checkFailed
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PageBackup: pageDeclined → the end escalated: sent as escalated
EVENT   Incident/PageBackup: unacknowledged → the end escalated: sent as escalated
EVENT   Incident/Decide: handedOver → the end escalated: sent as escalated
EVENT   Incident/DecideFinal: handedOver → the end escalated: sent as escalated
EVENT   Incident/Mitigate: mitigationGivenUp → the end escalated: sent as escalated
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
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 2 time(s), then `rediagnosesSpent` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `decide-final-mitigate` | `resolved` | `DecideFinal` sends `mitigate` back to `Mitigate` once |
| `commander-confirm-not-back` | `escalated` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `diagnose-revised` | `falseAlarm` | `Diagnose`'s check sends a malformed answer back once |
| `postmortem-revised` | `resolved` | `Postmortem`'s check sends a malformed answer back once |
| `page-backup-escalated` | `escalated` | `PageBackup` sends `escalated` |
| `decide-final-escalated` | `escalated` | `DecideFinal` sends `escalated` |
| `engineer-confirm-not-back-2` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `mitigate-escalated` | `escalated` | `Mitigate` sends `escalated` |

Notes:
- path resolved-2 dropped: not realizable by the generated data (PostmortemNeeded sends postmortemNeeded, not resolved)
- path decide-final-mitigate-2 dropped: not realizable by the generated data (PostmortemNeeded sends postmortemNeeded, not resolved)
- path commander-confirm-not-back-2 dropped: not realizable by the generated data (PostmortemNeeded sends postmortemNeeded, not resolved)
- Incident/PageOnCall: its deadline (15m, then unacknowledged) is proved by the routes layer only: no generated path waits that long
- Incident/PageBackup: its deadline (15m, then escalated) is proved by the routes layer only: no generated path waits that long

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnoseSpent` | What happens when the engineer still finds the diagnosis wrong after two rediagnoses? | The engineer must choose between mitigate and false alarm. The runbook exists to get the incident handled, and the engineer can fix it on their own reading even if the written diagnosis is wrong, whereas escalating would stop the runbook before any mitigation or postmortem (the text escalates only when nobody acknowledges). | fact | Loop rediagnoses: Decide sends rediagnosesSpent to DecideFinal, which offers mitigate and false alarm only |
| `serviceNotBack` | What happens when the incident commander (SEV1) or the engineer (SEV2, SEV3) finds the service is not back? | The engineer mitigates again, told what is still wrong. This is practice, not text: an incident stays open and in mitigation until recovery is confirmed, and it is not resolved before then. | fact | CommanderConfirm and EngineerConfirm send notBack to Mitigate, which shows notBackReason |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert. No fake: the agents' outputs record what would be sent..

## Departures (what the model cannot express)

- Decide, DecideFinal, Mitigate and EngineerConfirm are for the engineer who acknowledged; they address the role "responding engineer", and all but EngineerConfirm name in their message who acknowledged: A form can address a role only, not the particular person who answered an earlier one. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- An engineer declining the page counts as not acknowledging: the backup is paged at once, or the incident is escalated: Waiting out the 15 minutes would change nothing. (source: "If nobody acknowledges in time")
- An engineer who gives up the decision or the mitigation escalates the incident: Escalated is the only end the source names that hands the work on. (source: "The incident ends as resolved, false alarm, or escalated")
- The engineering manager is no role of the run: The runbook stops at the escalation: they do no step of it. (source: "escalated to the engineering manager and the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `resolved` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 814 lines of JSON; 1 process(es), 11 leaves (2 agent), 12 states with composites;
- library: 28 generated files, 4239 lines; 16 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>Person: PageBackup: asks pageBackup
  Person-->>Incident: answers pageBackup
  Incident->>Person: Decide: asks decide
  Person-->>Incident: answers decide
  Incident->>Person: Mitigate: asks mitigate
  Person-->>Incident: answers mitigate
  Incident->>Person: DecideFinal: asks decideFinal
  Person-->>Incident: answers decideFinal
  Incident->>Person: CommanderConfirm: asks commanderConfirm
  Person-->>Incident: answers commanderConfirm
  Incident->>Person: EngineerConfirm: asks engineerConfirm
  Person-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageOnCall —unacknowledged→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: DecideFinal —mitigate→ Mitigate
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —serviceBack→ PostmortemNeeded
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
```


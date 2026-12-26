# RESULT

Verified: 1 process(es) compiled by the D compiler from `model.json` (937 lines) into 32 files (5127 lines). 20 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 48 pairs, 20 covering routes; 9 ms)
cases: ok (15 table leaves, 3606 cases, 24 from cases.json; 376 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 3 of 21 paths: commander-confirm-not-back-2, page-takeover-refused, real-resolved
PASS       check-failed (checkFailed)
PASS       commander-confirm-not-back-2 (resolved)
PASS       decide-final-decision-declined (falseAlarm)
PASS       decide-final-mitigate-chosen-2 (resolved)
PASS       decide-final-mitigate-chosen (resolved)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-not-back-2 (resolved)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-takeover-refused (escalated)
PASS       postmortem-revised-2 (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (falseAlarm)
PASS       resolved-2 (resolved)
PASS       resolved (resolved)
PASS       takeover-start-already-diagnosed-resolved-2 (resolved)
PASS       takeover-start-already-diagnosed-resolved (resolved)
  unproved  Incident: 15 of 48 pair(s) no path's trace takes, each on a covering route: PageOnCall:unacknowledged, PageOnCall:reask, PageBackup:unacknowledged, PageBackup:reask, Decide:reask, Mitigate:mitigationDeclined, Mitigate:reask, DecideFinal:reask, WhoGaveUp:backupGaveUp, PageTakeover:unacknowledged, PageTakeover:reask, CommanderConfirm:reask …
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
ok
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
| `page-takeover-refused` | `escalated` | `PageTakeover` sends `refused` back to `Escalate` once |
| `decide-final-mitigate-chosen` | `resolved` | `DecideFinal` sends `mitigateChosen` back to `Mitigate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `diagnose-revised` | `falseAlarm` | `Diagnose`'s check sends a malformed answer back once |
| `postmortem-revised` | `resolved` | `Postmortem`'s check sends a malformed answer back once |
| `decide-final-decision-declined` | `falseAlarm` | `DecideFinal` sends `decisionDeclined` |
| `takeover-start-already-diagnosed-resolved` | `resolved` | `TakeoverStart` sends `alreadyDiagnosed`, then the end `resolved` |
| `resolved-2` | `resolved` | the shortest route to the end `resolved` |
| `decide-final-mitigate-chosen-2` | `resolved` | `DecideFinal` sends `mitigateChosen` back to `Mitigate` once |
| `commander-confirm-not-back-2` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back-2` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `postmortem-revised-2` | `resolved` | `Postmortem`'s check sends a malformed answer back once |
| `takeover-start-already-diagnosed-resolved-2` | `resolved` | `TakeoverStart` sends `alreadyDiagnosed`, then the end `resolved` |

Notes:
- no writer of acknowledgedBy before it is read
- no writer of rediagnoses before it is read
- path who-gave-up-backup-gave-up dropped: not realizable by the generated data (WhoGaveUp sends onCallGaveUp, not backupGaveUp)
- path takeover-start-no-rediagnose-left dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path takeover-start-already-diagnosed dropped: not realizable by the generated data (WhoGaveUp sends backupGaveUp, not onCallGaveUp)
- path commander-confirm-not-back dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path who-gave-up-on-call-gave-up-resolved dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path who-confirms-commander-needed-resolved dropped: not realizable by the generated data (WhoConfirms sends commanderNeeded, not engineerEnough)
- path who-confirms-engineer-enough-false-alarm dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path mitigate-mitigation-declined dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path who-gave-up-on-call-gave-up-resolved-2 dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- path who-confirms-commander-needed-false-alarm dropped: not realizable by the generated data (TakeoverStart sends alreadyDiagnosed, not noRediagnoseLeft)
- Incident/PageOnCall: its deadline (15m, then unacknowledged) is proved by the routes layer only: no generated path waits that long
- Incident/PageBackup: its deadline (15m, then unacknowledged) is proved by the routes layer only: no generated path waits that long
- Incident/PageTakeover: its deadline (15m, then unacknowledged) is proved by the routes layer only: no generated path waits that long

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnose-spent` | What happens when the engineer asks for a third rediagnosis, after the two allowed? | Ask the engineer again, to choose mitigate or false alarm only. "At most twice" removes rediagnose as an option but does not end the incident, and escalating would stop the runbook while an acknowledged engineer can still fix a possibly live problem. | assume | Decide's rediagnosesSpent goes to DecideFinal, which offers mitigate or false alarm only |
| `service-not-back` | Where does the incident go when the service is not confirmed back after the mitigation? | Back to the engineer to mitigate again. This is common practice rather than text: an incident is not resolved until the service is confirmed back, so mitigation continues until it is. | fact | CommanderConfirm and EngineerConfirm send notBack to Mitigate, with the reason |
| `page-refused` | What happens when a paged engineer refuses the page before the 15 minutes are up? | Go on at once, as if the time had run out. This is common on-call practice rather than text: the 15 minutes is the longest to wait for an acknowledgement, and after an explicit refusal waiting only delays the response. A refusal by the primary pages the backup, and a refusal by the backup escalates to the engineering manager. | fact | PageOnCall's refused goes to PageBackup; PageBackup's and PageTakeover's to Escalate |
| `engineer-steps-away` | Where does the incident go when the engineer who acknowledged gives up deciding or mitigating? | Page the backup engineer, because the runbook's purpose is to keep an engineer working on the incident and the backup is its stand-in for the primary. The usual 15-minute acknowledgement applies. If the backup does not acknowledge, or it is the backup who gives up, escalate to the engineering manager. | assume | Decide, DecideFinal and Mitigate declined go to WhoGaveUp: the on-call engineer's to PageTakeover (the backup, 15 minutes, else Escalate), the backup's to Escalate; TakeoverStart resumes from the diagnosis already made |

## Outside systems and their fakes

- monitoring: The monitoring that raises the alert. No fake: the agents' outputs record what would be sent..

## Departures (what the model cannot express)

- Decide, Mitigate and EngineerConfirm address the role `engineer`, and their messages name who acknowledged (on-call or backup): The model addresses a role, not the particular person who answered an earlier form. (source: "The engineer who acknowledged")

## Assumptions and ambiguities

- The escalation is a notice, escalation.md; the engineering manager answers nothing in the run: The source stops the runbook at the escalation. (source: "the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `resolved` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 937 lines of JSON; 1 process(es), 15 leaves (2 agent), 16 states with composites;
- library: 32 generated files, 5127 lines; 20 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, rediagnoseReason)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>Person: PageBackup: asks pageBackup
  Person-->>Incident: answers pageBackup
  Incident->>Person: Decide: asks decide
  Person-->>Incident: answers decide
  Incident->>Person: Mitigate: asks mitigate
  Person-->>Incident: answers mitigate
  Incident->>Person: DecideFinal: asks decideFinal
  Person-->>Incident: answers decideFinal
  Incident->>Person: PageTakeover: asks pageTakeover
  Person-->>Incident: answers pageTakeover
  Incident->>Person: CommanderConfirm: asks commanderConfirm
  Person-->>Incident: answers commanderConfirm
  Incident->>Person: EngineerConfirm: asks engineerConfirm
  Person-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageOnCall —unacknowledged→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageBackup —unacknowledged→ Escalate
  Note over Incident: again: Decide —rediagnoseAsked→ Diagnose
  Note over Incident: again: Mitigate —mitigationDeclined→ WhoGaveUp
  Note over Incident: again: DecideFinal —mitigateChosen→ Mitigate
  Note over Incident: again: DecideFinal —decisionDeclined→ WhoGaveUp
  Note over Incident: again: WhoGaveUp —backupGaveUp→ Escalate
  Note over Incident: again: PageTakeover —refused→ Escalate
  Note over Incident: again: PageTakeover —unacknowledged→ Escalate
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —confirmed→ PostmortemNeeded
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: again: TakeoverStart —noRediagnoseLeft→ DecideFinal
  Note over Incident: again: TakeoverStart —alreadyDiagnosed→ Decide
```


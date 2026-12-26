# RESULT

**Unverified**: 1 process(es) compiled by the D compiler from `model.json` (897 lines) into 26 files (3981 lines). 12 generated path(s) pass; 2 finding(s) below. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 42 pairs, 21 covering routes; 6 ms)
cases: ok (12 table leaves, 2588 cases, 17 from cases.json; 174 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 15 paths: commander-confirm-not-back, real-resolved
PASS       check-failed (checkFailed)
PASS       commander-confirm-gave-up (escalated)
PASS       commander-confirm-not-back (resolved)
PASS       decide-final-gave-up (escalated)
PASS       decide-final-mitigating (resolved)
NOT ENDED  engineer-confirm-gave-up (expected escalated; waits on nothing: Incident/CommanderConfirm)
    status: running
    root: Incident/CommanderConfirm (running, Incident)
      open: root/CommanderConfirm/commanderConfirm  SEV1 incident:
NOT ENDED  engineer-confirm-not-back (expected resolved; waits on nothing: Incident/CommanderConfirm)
    status: running
    root: Incident/CommanderConfirm (running, Incident)
      open: root/CommanderConfirm/commanderConfirm  SEV1 incident:
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       mitigate-gave-up (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       rediagnoses-bound (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 19 of 42 pair(s) no path's trace takes, each on a covering route: PageOnCall:unanswered, PageOnCall:reask, PageBackup:unavailable, PageBackup:unanswered, PageBackup:reask, Decide:reask, Mitigate:reask, DecideFinal:reask, Confirmer:engineerEnough, CommanderConfirm:reask, EngineerConfirm:confirmed, EngineerConfirm:notBack …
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
| `decide-final-mitigating` | `resolved` | `DecideFinal` sends `mitigating` back to `Mitigate` once |
| `decide-final-gave-up` | `escalated` | `DecideFinal` sends `gaveUp` back to `Escalate` once |
| `mitigate-gave-up` | `escalated` | `Mitigate` sends `gaveUp` back to `Escalate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-gave-up` | `escalated` | `CommanderConfirm` sends `gaveUp` back to `Escalate` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-gave-up` | `escalated` | `EngineerConfirm` sends `gaveUp` back to `Escalate` once |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnoseSpent` | The engineer still finds the diagnosis wrong after two rediagnoses: what happens? | The engineer may only choose mitigate or false alarm. The text caps rediagnosis ("at most twice") and escalates only for unacknowledged pages; an engineer who knows the diagnosis is wrong can still fix the problem and record what they did, so the incident is not dropped. | assume | Decide's rediagnosesSpent goes to DecideFinal, whose form offers only mitigate and false alarm |
| `serviceNotBack` | The incident commander (or, for SEV2 and SEV3, the engineer) finds the service is not back: where does the incident go? | Back to the engineer to mitigate again. This is practice, not text: an incident stays in mitigation until recovery is confirmed, and it is not resolved before then. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, with the problem as the reason |
| `pageDeclined` | An engineer answers the page that they cannot take the incident: is it handed on at once? | Hand on at once, as if the page had gone unanswered: a declined primary page goes to the backup, and a declined backup page goes to the engineering manager. This is practice, not text: the 15 minutes is the longest wait for a silent pager, and waiting after an explicit refusal only delays the response. | fact | PageOnCall: unavailable goes to PageBackup; PageBackup: unavailable goes to Escalate |
| `responderGivesUp` | After the page is acknowledged, the engineer or the incident commander declines their step: what happens? | Escalate to the engineering manager. The text does not cover this; one rule that works for both the engineer and the incident commander is to hand it to a person who can reassign it, using an ending the runbook already has ("escalated"). | assume | Decide, DecideFinal, Mitigate, CommanderConfirm and EngineerConfirm: gaveUp goes to Escalate |

## Outside systems and their fakes

- monitoring: The monitoring system that raises the alert. No fake: the agents' outputs record what would be sent..

## Departures (what the model cannot express)

- Deciding and mitigating are addressed to the role `engineer`, not to the very person who acknowledged; acknowledgedBy records which one and the forms name them: A form addresses a role, not one particular person. (source: "The engineer who acknowledged")
- The alert has a default, `(monitoring gave no alert text)`, though every real run should pass the alert's text: The generated paths pass no value for a start parameter without a default, and the run is refused; the default says plainly that the text is missing rather than inventing an alert. (source: "monitoring raises an alert")

## Assumptions and ambiguities

- The page is the form itself, delivered by whatever carries forms to people: The source names no paging tool. (source: "Page the on-call engineer")
- Escalating leaves escalation.md for the engineering manager, who does nothing in the runbook: The source says the runbook stops there; the manager needs what is known. (source: "the runbook stops there")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `resolved` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 897 lines of JSON; 1 process(es), 12 leaves (2 agent), 13 states with composites;
- library: 26 generated files, 3981 lines; 14 generated paths.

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
  Incident->>Person: CommanderConfirm: asks commanderConfirm
  Person-->>Incident: answers commanderConfirm
  Incident->>Person: EngineerConfirm: asks engineerConfirm
  Person-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageOnCall —unanswered→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageBackup —unanswered→ Escalate
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: Decide —gaveUp→ Escalate
  Note over Incident: again: Mitigate —gaveUp→ Escalate
  Note over Incident: again: DecideFinal —mitigating→ Mitigate
  Note over Incident: again: DecideFinal —gaveUp→ Escalate
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: CommanderConfirm —gaveUp→ Escalate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —gaveUp→ Escalate
  Note over Incident: again: PostmortemNeeded —postmortemDue→ Postmortem
```


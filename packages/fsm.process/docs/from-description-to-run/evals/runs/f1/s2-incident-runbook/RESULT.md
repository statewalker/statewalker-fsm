# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1306 lines) into 37 files (6345 lines). 23 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 50 pairs, 25 covering routes; 6 ms)
cases: ok (15 table leaves, 907 cases, 21 from cases.json; 126 ms)
  paths-needed: 7 crossings, 7 covered, 0 no path checks; keep 2 of 22 paths: postmortem-by-hand-written, real-resolved
  branches: 4 decision branches, 4 taken by a path
PASS       check-failed (checkFailed)
PASS       commander-confirm-commander-unanswered (escalated)
PASS       commander-confirm-not-back (resolved)
PASS       decide-last-false-alarm (falseAlarm)
PASS       decide-last-undecided (escalated)
PASS       diagnose-last-revised (resolved)
PASS       diagnose-revised (resolved)
PASS       engineer-confirm-engineer-unanswered (escalated)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       mitigate-not-mitigated (escalated)
PASS       page-backup-acknowledged (resolved)
PASS       page-backup-turned-down (escalated)
PASS       postmortem-by-hand-written (resolved)
PASS       postmortem-check-failed (resolved)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (resolved)
PASS       resolved (resolved)
  unproved  Incident: 12 of 50 pair(s) no path's trace takes, each on a covering route: PageOnCall:notAcknowledged, PageOnCall:reask, PageBackup:notAcknowledged, PageBackup:reask, Diagnosis/Decide:reask, Mitigation/Mitigate:reask, Diagnosis/DiagnoseLast:failed, Diagnosis/DecideLast:reask, Mitigation/CommanderConfirm:reask, Mitigation/EngineerConfirm:reask, Diagnosis/DiagnoseLast:checkFailed, PostmortemByHand:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-not-acknowledged (escalated)
PASS       page-on-call-not-acknowledged (resolved)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PostmortemNeed: notNeeded → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
EVENT   Incident/PostmortemByHand: notWritten → the end resolved: sent as resolved
EVENT   Incident/SavePostmortem: saved → the end resolved: sent as resolved
```

## Findings

- owner `agent-failure:Incident.steps[DiagnoseLast].next.failed`: when an agent step of Incident fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? DiagnoseLast (losing diagnosis.md)

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `check-failed` | `checkFailed` | the shortest route to the end `checkFailed` |
| `failed` | `failed` | the shortest route to the end `failed` |
| `rediagnoses-bound` | `resolved` | loop `rediagnoses` taken 1 time(s), then `lastRediagnose` |
| `page-backup-acknowledged` | `resolved` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `decide-last-undecided` | `escalated` | `DecideLast` sends `undecided` back to `HandOver` once |
| `mitigate-not-mitigated` | `escalated` | `Mitigate` sends `notMitigated` back to `HandOver` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `commander-confirm-commander-unanswered` | `escalated` | `CommanderConfirm` sends `commanderUnanswered` back to `HandOver` once |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-engineer-unanswered` | `escalated` | `EngineerConfirm` sends `engineerUnanswered` back to `HandOver` once |
| `diagnose-revised` | `resolved` | the check sends a malformed answer back once: `Diagnose` |
| `diagnose-last-revised` | `resolved` | the check sends a malformed answer back once: `DiagnoseLast` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-not-acknowledged` | `resolved` | `PageOnCall`'s deadline passes: `notAcknowledged` |
| `page-backup-not-acknowledged` | `escalated` | `PageBackup`'s deadline passes: `notAcknowledged` |
| `page-backup-turned-down` | `escalated` | `PageBackup` sends `turnedDown`, declined |
| `decide-last-false-alarm` | `falseAlarm` | `DecideLast` sends `falseAlarm` |
| `postmortem-check-failed` | `resolved` | `Postmortem` sends `checkFailed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `postmortem-by-hand-written` | `resolved` | `PostmortemByHand` sends `written` |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | The assistant has tried again twice and the engineer still finds the diagnosis wrong: what happens? | The engineer must choose between mitigate and false alarm; rediagnose is no longer offered. This fits the purpose because the incident is live and the acknowledged engineer can still fix it, whereas escalating would stop the runbook, which the text provides only when nobody acknowledges. | assume | Decide sends the first rediagnose to Diagnose and the second (lastRediagnose) to DiagnoseLast, whose diagnosis goes to DecideLast: it offers only mitigate and false alarm. |
| `agent-failure:Incident.steps[Postmortem].next.failed` | when an agent step of Incident fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Postmortem (losing diagnosis.md, mitigationNotes) | Do not end the run as failed. The incident has already been mitigated and confirmed, so it stays resolved. Keep diagnosis.md and the mitigation notes, flag that the postmortem draft failed, and hand it to the acknowledging engineer to write by hand. This is practice, not text. | fact | Postmortem routes failed and checkFailed to PostmortemByHand, whose message flags the failed draft; SavePostmortem writes postmortem.md; every route ends resolved, with diagnosis.md, mitigationNotes and postmortemStatus. |
| `serviceNotBack` | The incident commander (SEV1) or the engineer (SEV2, SEV3) finds the service is not back: what happens? | The engineer mitigates again, told what is still wrong, records what they did, and confirmation is sought again. An incident is not resolved until the service is confirmed back. This is practice, not text. | fact | CommanderConfirm and EngineerConfirm send notBack to Mitigate with what is still wrong; Mitigate leads to confirmation again. |
| `loop-exhausted:Incident.loops.rediagnoses.exhausted` | after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to escalated; the source does not say: is that right? | No, do not send it to escalated. After two rediagnoses the engineer chooses between mitigate and false alarm, as in rediagnosesSpent. 'At most twice' limits only the retries, and the only escalation in the text is for a page nobody acknowledges. | assume | The loop rediagnoses no longer reaches escalated: once spent it leads through DiagnoseLast to DecideLast. |
| `pageTurnedDown` | The on-call engineer turns the page down before the 15 minutes are over: what happens? | Page the backup engineer at once, because waiting out the 15 minutes only delays the response. If the backup also turns it down, escalate to the engineering manager at once. This is practice, not text. | fact | PageOnCall sends turnedDown to PageBackup at once; PageBackup sends turnedDown to HandOver, which ends escalated. |
| `responderGivesUp` | After the page is acknowledged, the engineer gives up deciding, mitigating or confirming, or the incident commander gives no confirmation: what happens? | Escalate to the engineering manager, passing on the diagnosis and any mitigation notes. This applies when the engineer or incident commander gives up or declines to act; a service that is simply not back yet goes to another mitigation round instead. | assume | Declining Decide, DecideLast, Mitigate, CommanderConfirm or EngineerConfirm goes to HandOver, which writes handover.md with the diagnosis and any mitigation notes and ends escalated; notBack goes to Mitigate. |

## Outside systems and their fakes

- monitoring: The monitoring system, whose alert starts the runbook. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The decision, the mitigation and the engineer's confirmation go to the role responding engineer, not to the very person who acknowledged.: A form addresses a role, not one particular person. acknowledgedBy records which engineer acknowledged, and each of these forms names them. (source: "The engineer who acknowledged reads the diagnosis")
- postmortem.md is not among the outputs the resolved end promises.: An end's outputs are written on every route into it, and a SEV3 is resolved without a postmortem. postmortemStatus, which the end gives, says whether the run's files hold postmortem.md. (source: "SEV3 needs no postmortem.")

## Assumptions and ambiguities

- The page is the acknowledgement form itself, sent to the engineer; no separate paging tool is called.: The source names no paging tool. (source: "Page the on-call engineer.")
- The assistant judges the severity from the alert, SEV1 being the most severe.: The source gives no criteria for the levels, but asks the most of SEV1 and the least of SEV3. (source: "a severity from SEV1 to SEV3")
- handover.md is also written when nobody acknowledged the page; it then holds the alert and says there is no diagnosis or mitigation yet.: Every escalation hands the manager the same note, so the escalated end always gives it. (source: "the incident is escalated to the engineering manager")
- An engineer who does not write the postmortem by hand leaves the incident resolved, with postmortemStatus at not written.: The owner says a failed postmortem does not change that the incident is resolved. (source: "the assistant drafts `postmortem.md`")
- The two rediagnoses are two steps: the first goes back to Diagnose (loop bound 1), the second to DiagnoseLast, whose result goes to DecideLast.: After the second one the engineer's form must no longer offer rediagnose, so it needs a form of its own; 1 + 1 is the source's twice. (source: "at most twice")

## Out of scope

- What the engineering manager does with an escalated incident; the manager has no step and so no role.: The runbook stops at the escalation: the escalated end hands the incident over. (source: "the incident is escalated to the engineering manager and the runbook stops there")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/DiagnoseLast` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1306 lines of JSON; 1 process(es), 15 leaves (3 agent), 18 states with composites;
- library: 37 generated files, 6345 lines; 23 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_responding_engineer as responding engineer
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, diagnosisProblem)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_responding_engineer: Decide: asks decide
  role_responding_engineer-->>Incident: answers decide
  Incident->>Incident_agent: DiagnoseLast (diagnosis.md, alert, diagnosisProblem)
  Incident_agent-->>Incident: diagnosis.md, DiagnoseLast_rounds, severity
  Incident->>role_responding_engineer: DecideLast: asks decideLast
  role_responding_engineer-->>Incident: answers decideLast
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Note over Incident: Mitigation
  Incident->>role_responding_engineer: Mitigate: asks mitigate
  role_responding_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_responding_engineer: EngineerConfirm: asks engineerConfirm
  role_responding_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemStatus
  Incident->>role_responding_engineer: PostmortemByHand: asks postmortemByHand
  role_responding_engineer-->>Incident: answers postmortemByHand
  Note over Incident: again: PageOnCall —notAcknowledged→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
  Note over Incident: again: PageBackup —turnedDown→ HandOver
  Note over Incident: again: PageBackup —notAcknowledged→ HandOver
  Note over Incident: again: Mitigation —notMitigated→ HandOver
  Note over Incident: again: Mitigation —commanderUnanswered→ HandOver
  Note over Incident: again: Mitigation —engineerConfirmed→ PostmortemNeed
  Note over Incident: again: Mitigation —engineerUnanswered→ HandOver
  Note over Incident: again: Postmortem —failed→ PostmortemByHand
```


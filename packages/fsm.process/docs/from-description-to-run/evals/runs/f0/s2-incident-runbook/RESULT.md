# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1061 lines) into 33 files (5037 lines). 20 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
routes: ok (Incident 41 pairs, 19 covering routes; 6 ms)
cases: ok (13 table leaves, 1098 cases, 19 from cases.json; 142 ms)
  paths-needed: 6 crossings, 6 covered, 0 no path checks; keep 2 of 19 paths: commander-confirm-commander-not-confirmed, real-resolved
  branches: 4 decision branches, 4 taken by a path
PASS       check-failed (checkFailed)
PASS       commander-confirm-commander-not-confirmed-2 (resolved)
PASS       commander-confirm-commander-not-confirmed (resolved)
PASS       decide-last-decision-declined (escalated)
PASS       decide-last-mitigating (resolved)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-engineer-not-confirmed-2 (resolved)
PASS       engineer-confirm-engineer-not-confirmed (resolved)
PASS       escalated (escalated)
PASS       failed (failed)
PASS       false-alarm (falseAlarm)
PASS       mitigate-mitigation-declined (escalated)
PASS       page-backup-backup-acknowledged (falseAlarm)
PASS       page-backup-backup-declined (escalated)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (falseAlarm)
PASS       rediagnoses-twice (failed)
PASS       resolved (resolved)
  unproved  Incident: 12 of 41 pair(s) no path's trace takes, each on a covering route: PageOnCall:pageTimedOut, PageOnCall:reask, PageBackup:backupTimedOut, PageBackup:reask, Diagnosis/Decide:reask, Mitigate:reask, Diagnosis/DecideLast:reask, CommanderConfirm:reask, EngineerConfirm:reask, Postmortem:failed, HandOver:resolved, Postmortem:checkFailed
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-backup-timed-out (escalated)
PASS       page-on-call-page-timed-out (falseAlarm)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
PHASE   Incident/Mitigation: dissolved into its parent: it shares 1 cell(s) inside while 4 cross it (a composite groups states that share cells)
EVENT   Incident/PostmortemNeed: noPostmortem → the end resolved: sent as resolved
EVENT   Incident/Postmortem: postmortemDrafted → the end resolved: sent as resolved
EVENT   Incident/HandOver: postmortemHandedOver → the end resolved: sent as resolved
```

## Findings

- contested `system-fake:roles.monitoring.fake`: the outside system monitoring has no fake: the tests cannot stand in for it The writer's reason: Monitoring only starts the run: its alert arrives as the start parameter alert, whose example the tests start from. No step reaches monitoring (none lists it in uses), so there is no call for a fake to answer.
- owner `role-unused:roles.engineering manager`: engineering manager has no step: what does engineering manager do, and where?
- owner `loop-exhausted:Incident.loops.rediagnoses.exhausted`: after 2 rounds of Decide:rediagnose, the model sends rediagnosesSpent to DecideLast; the source does not say: is that right?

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
| `page-backup-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `backupAcknowledged` back to `Diagnose` once |
| `decide-last-mitigating` | `resolved` | `DecideLast` sends `mitigating` back to `Mitigate` once |
| `decide-last-decision-declined` | `escalated` | `DecideLast` sends `decisionDeclined` back to `Escalate` once |
| `mitigate-mitigation-declined` | `escalated` | `Mitigate` sends `mitigationDeclined` back to `Escalate` once |
| `commander-confirm-commander-not-confirmed` | `resolved` | `CommanderConfirm` sends `commanderNotConfirmed` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-engineer-not-confirmed` | `resolved` | `EngineerConfirm` sends `engineerNotConfirmed` back to `Mitigate` twice, the second round with the same answers |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-page-timed-out` | `falseAlarm` | `PageOnCall`'s deadline passes: `pageTimedOut` |
| `page-backup-backup-timed-out` | `escalated` | `PageBackup`'s deadline passes: `backupTimedOut` |
| `page-backup-backup-declined` | `escalated` | `PageBackup` sends `backupDeclined`, declined |
| `commander-confirm-commander-not-confirmed-2` | `resolved` | `CommanderConfirm` sends `commanderNotConfirmed`, declined |
| `engineer-confirm-engineer-not-confirmed-2` | `resolved` | `EngineerConfirm` sends `engineerNotConfirmed`, declined |
| `rediagnoses-twice` | `failed` | loop `rediagnoses` taken twice, then left before its bound |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `rediagnosesSpent` | The engineer finds the diagnosis wrong again after the assistant has already tried again twice. What happens? | The engineer must choose between mitigate and false alarm. The text caps retries ("at most twice") but does not make a third disagreement an escalation, and the engineer who has acknowledged can still fix the incident without a correct diagnosis, recording the real cause in the mitigation notes. | assume | Incident.steps[Decide].next.rediagnosesSpent → Incident.steps[DecideLast], a choice of mitigate or false alarm |
| `role-unused:roles.engineering manager` | engineering manager has no step: what does engineering manager do, and where? | The engineering manager only receives the escalation: "the incident is escalated to the engineering manager and the runbook stops there". They need to be told, with the alert, but have no step in the runbook; whatever they do next is outside it. | fact | Incident.steps[Escalate] writes escalation.md with the alert; Incident.ends[escalated].outputs; no step for the role |
| `serviceNotBack` | The incident commander (SEV1) or the engineer (SEV2, SEV3) finds the service is not back. What happens? | It goes back to the engineer to mitigate again, with the reason; the incident is not resolved until the service is confirmed back. This is common practice, not stated in the text. | fact | Incident.steps[CommanderConfirm].next.commanderNotConfirmed and Incident.steps[EngineerConfirm].next.engineerNotConfirmed → Mitigate, with notBackReason |
| `agent-failure:Incident.steps[Postmortem].next.failed` | when an agent step of Incident fails or cannot give a valid answer, the whole run ends failed: is that right for each, or does one keep what was done (a report, a hand-off)? Postmortem (losing diagnosis.md, mitigationNotes) | Do not end the run as failed. The incident still ends resolved, because the service has already been confirmed back. Keep diagnosis.md and the mitigation notes, and hand them to the engineer who acknowledged, saying that the postmortem still has to be written by hand. This is common practice, not stated in the text. | fact | Incident.steps[Postmortem].next.failed and .checkFailed → Incident.steps[HandOver], which writes postmortem-handover.md and ends resolved |
| `engineerGivesUp` | The engineer who acknowledged cannot go on, when deciding or when mitigating. Where does the incident go? | It is escalated to the engineering manager, with the diagnosis and any notes so far. The text pages the backup only when nobody acknowledges, and the manager is its fallback when on-call cover fails and can reassign the work. | assume | decisionDeclined (Decide, DecideLast) and mitigationDeclined (Mitigate) → Incident.steps[Escalate], whose escalation.md holds the diagnosis and the notes so far |

## Outside systems and their fakes

- monitoring: The monitoring system, whose alert starts the runbook. No fake: the agents' outputs record what would be sent..

## Departures (what the model cannot express)

- Decide, DecideLast, Mitigate and EngineerConfirm go to the role engineer, not to the very person who acknowledged; acknowledgedBy records which engineer it was and each form's message names them: A form can only address a role, not one particular person. (source: "The engineer who acknowledged")
- The end resolved lists neither postmortem.md nor postmortem-handover.md among its outputs, though each is a result of the runs that write it: An end's outputs are written on every route into it: a SEV3 is resolved without a postmortem, and the hand-over exists only when the draft failed. (source: "SEV3 needs no postmortem")
- The engineering manager has no step; the step Escalate writes escalation.md for them and the run ends: The owner confirmed that the manager only receives the escalation and that what they do next is outside the runbook. The source names no channel to send it by, so the file is the end's output. (source: "the incident is escalated to the engineering manager and the runbook stops there")
- The system role monitoring has no fake: Monitoring only starts the run: its alert arrives as the start parameter alert, whose example the tests start from. No step reaches monitoring (none lists it in uses), so there is no call for a fake to answer. (source: "When monitoring raises an alert")

## Assumptions and ambiguities

- An engineer who turns the page down counts as not acknowledging: the backup is paged, or the incident escalated, at once: The source only names the 15 minutes passing; waiting them out after a refusal gains nothing. (source: "If nobody acknowledges in time")
- The severity is the one the assistant's last diagnosis gives; the engineer disputes it through rediagnose: The source gives no other way to set it. (source: "a severity from SEV1 to SEV3")
- Nobody reviews the postmortem draft: the incident is resolved once it is written: The source asks only for the draft. (source: "the assistant drafts `postmortem.md`")
- When the assistant cannot give a diagnosis at all, the run ends failed: Neither the source nor the owner's answers say what happens then; only the postmortem's failure was settled. (source: "The assistant (an AI agent) reads the alert and writes `diagnosis.md`")

## Out of scope

None.

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `postmortemDrafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1061 lines of JSON; 1 process(es), 13 leaves (2 agent), 15 states with composites;
- library: 33 generated files, 5037 lines; 20 generated paths.

## Sequence

`cli sequence processes`:

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_engineer as engineer
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>Incident: answers pageOnCall
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_engineer: Decide: asks decide
  role_engineer-->>Incident: answers decide
  Incident->>role_engineer: DecideLast: asks decideLast
  role_engineer-->>Incident: answers decideLast
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>Incident: answers pageBackup
  Incident->>role_engineer: Mitigate: asks mitigate
  role_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_engineer: EngineerConfirm: asks engineerConfirm
  role_engineer-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageOnCall —pageTimedOut→ PageBackup
  Note over Incident: again: PageBackup —backupAcknowledged→ Diagnosis
  Note over Incident: again: PageBackup —backupDeclined→ Escalate
  Note over Incident: again: PageBackup —backupTimedOut→ Escalate
  Note over Incident: again: Mitigate —mitigationDeclined→ Escalate
  Note over Incident: again: CommanderConfirm —commanderNotConfirmed→ Mitigate
  Note over Incident: again: EngineerConfirm —engineerConfirmed→ PostmortemNeed
  Note over Incident: again: EngineerConfirm —engineerNotConfirmed→ Mitigate
  Note over Incident: again: Postmortem —failed→ HandOver
```


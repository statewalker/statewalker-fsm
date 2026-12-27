# RESULT

Verified: 1 process(es) compiled by the Formalize3 compiler from `model.json` (1328 lines) into 45 files (7220 lines). 31 generated path(s) pass. The library is never edited by hand: every file but RESULT.md is the compiler's output for this model.

## Checks

`cli validate --strict processes` (`logs/validate-strict.txt`):

```
valid: Incident
```

`check.sh` (the skill's checker: validate, build, layer 1 routes, layer 2 rules, then the generated paths; `logs/check/summary.txt`):

```
processes/Incident/process.fsm.json: PageOnCall.onCallSilent "The on-call engineer did not acknowledge within 15 minutes.": the Cast gives it to (clock), so its subject is the clock, not a role ("The check found …")
routes: ok (Incident 49 pairs, 22 covering routes; 5 ms)
cases: ok (15 table leaves, 988 cases, 21 from cases.json; 124 ms)
  paths-needed: 8 crossings, 8 covered, 0 no path checks; keep 2 of 29 paths: commander-confirm-not-back-asked-again, real-as-given
  branches: 4 decision branches, 4 taken by a path
PASS       as-given (resolved)
PASS       commander-confirm-escalated (escalated)
PASS       commander-confirm-not-back-asked-again (resolved)
PASS       commander-confirm-not-back (resolved)
PASS       confirmer-engineer-confirms-postmortem-needed-needed (resolved)
PASS       decide-final-escalated (escalated)
PASS       decide-final-mitigate (resolved)
PASS       diagnose-by-hand-escalated (escalated)
PASS       diagnose-check-failed (falseAlarm)
PASS       diagnose-failed (falseAlarm)
PASS       diagnose-last-check-failed-asked-again (falseAlarm)
PASS       diagnose-last-check-failed (falseAlarm)
PASS       diagnose-last-failed (falseAlarm)
PASS       diagnose-last-revised (falseAlarm)
PASS       diagnose-revised (falseAlarm)
PASS       engineer-confirm-escalated (escalated)
PASS       engineer-confirm-not-back-asked-again (resolved)
PASS       engineer-confirm-not-back (resolved)
PASS       escalated (escalated)
PASS       false-alarm (falseAlarm)
PASS       mitigate-escalated (escalated)
PASS       page-backup-acknowledged (falseAlarm)
PASS       page-backup-escalated-2 (escalated)
PASS       postmortem-check-failed (resolved)
PASS       postmortem-failed (resolved)
PASS       postmortem-revised (resolved)
PASS       rediagnoses-bound (falseAlarm)
PASS       resolved (resolved)
  unproved  Incident: 4 of 49 pair(s) no path's trace takes, each on a covering route: Page/PageOnCall:onCallSilent, Page/PageOnCall:reask, Page/PageBackup:reask, Diagnosis/DecideFinal:reask
(the paths a deadline ends, the timers shortened:)
PASS       page-backup-escalated (escalated)
PASS       page-on-call-on-call-silent (falseAlarm)
PASS       page-on-call-page-backup-both-late (escalated)
```

The data check (`logs/data.txt`: each cell read written on every route into its reader, each phase sharing a cell; computed on the model's graph by the compiler):

```
EVENT   Incident/PageBackup: backupDeclined → the end escalated: sent as escalated
EVENT   Incident/PageBackup: backupSilent → the end escalated: sent as escalated
EVENT   Incident/Decide: declined → the end escalated: sent as escalated
EVENT   Incident/DiagnoseByHand: declined → the end escalated: sent as escalated
EVENT   Incident/DecideFinal: declined → the end escalated: sent as escalated
EVENT   Incident/Mitigate: declined → the end escalated: sent as escalated
EVENT   Incident/CommanderConfirm: declined → the end escalated: sent as escalated
EVENT   Incident/EngineerConfirm: declined → the end escalated: sent as escalated
EVENT   Incident/PostmortemNeeded: notNeeded → the end resolved: sent as resolved
EVENT   Incident/Postmortem: drafted → the end resolved: sent as resolved
```

## Findings

- contested `merged-event:Incident.ends.escalated`: PageBackup end escalated both when the deadline passes and when the person declines: the end cannot tell them apart; give each its own end or record which in a cell The writer's reason: The source gives one result for a backup who does not acknowledge: the engineering manager takes the incident and the runbook stops. The follow-up is the same, and the two events keep their own names in the run's log.

## Generated paths

No path is written by an agent: the compiler takes one covering route per end, per loop bound and per loop through a person, answers its forms from the form schemas, and plays its agent states with stand-in rows keyed by the path (`when: { path }`, `attempt`), the outputs sampled from the output schemas and the decisions' examples. They run in one `check.sh` run with the stand-ins (the smoke run).

| path | end | covers |
| --- | --- | --- |
| `resolved` | `resolved` | the shortest route to the end `resolved` |
| `false-alarm` | `falseAlarm` | the shortest route to the end `falseAlarm` |
| `escalated` | `escalated` | the shortest route to the end `escalated` |
| `rediagnoses-bound` | `falseAlarm` | loop `rediagnoses` taken 1 time(s), then `rediagnoseLast` |
| `page-backup-acknowledged` | `falseAlarm` | `PageBackup` sends `acknowledged` back to `Diagnose` once |
| `diagnose-last-check-failed` | `falseAlarm` | `DiagnoseLast` sends `checkFailed` back to `DiagnoseByHand` once |
| `diagnose-last-failed` | `falseAlarm` | `DiagnoseLast` sends `failed` back to `DiagnoseByHand` once |
| `decide-final-mitigate` | `resolved` | `DecideFinal` sends `mitigate` back to `Mitigate` once |
| `commander-confirm-not-back` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `engineer-confirm-not-back` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers |
| `diagnose-revised` | `falseAlarm` | the check sends a malformed answer back once: `Diagnose` |
| `diagnose-last-revised` | `falseAlarm` | the check sends a malformed answer back once: `DiagnoseLast` |
| `postmortem-revised` | `resolved` | the check sends a malformed answer back once: `Postmortem` |
| `page-on-call-on-call-silent` | `falseAlarm` | `PageOnCall`'s deadline passes: `onCallSilent` |
| `page-backup-escalated` | `escalated` | `PageBackup`'s deadline passes: `escalated` |
| `page-on-call-page-backup-both-late` | `escalated` | the deadlines of `PageOnCall` and `PageBackup` both pass |
| `page-backup-escalated-2` | `escalated` | `PageBackup` sends `escalated`, declined |
| `diagnose-check-failed` | `falseAlarm` | `Diagnose` sends `checkFailed` |
| `diagnose-failed` | `falseAlarm` | `Diagnose` sends `failed` |
| `diagnose-by-hand-escalated` | `escalated` | `DiagnoseByHand` sends `escalated`, declined |
| `decide-final-escalated` | `escalated` | `DecideFinal` sends `escalated`, declined |
| `mitigate-escalated` | `escalated` | `Mitigate` sends `escalated`, declined |
| `commander-confirm-escalated` | `escalated` | `CommanderConfirm` sends `escalated`, declined |
| `engineer-confirm-escalated` | `escalated` | `EngineerConfirm` sends `escalated`, declined |
| `postmortem-check-failed` | `resolved` | `Postmortem` sends `checkFailed` |
| `postmortem-failed` | `resolved` | `Postmortem` sends `failed` |
| `confirmer-engineer-confirms-postmortem-needed-needed` | `resolved` | `Confirmer` sends `engineerConfirms`, then `PostmortemNeeded` sends `needed` |
| `as-given` | `resolved` | the start parameters' examples lead the way, every person and agent giving their first answer |
| `diagnose-last-check-failed-asked-again` | `falseAlarm` | `DiagnoseLast` sends `checkFailed` back to `DiagnoseByHand` once; asked again first (a needed answer left blank, a cancel declined): `Decide`, `DiagnoseByHand` (speculative) |
| `commander-confirm-not-back-asked-again` | `resolved` | `CommanderConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `Mitigate`, `CommanderConfirm` (speculative) |
| `engineer-confirm-not-back-asked-again` | `resolved` | `EngineerConfirm` sends `notBack` back to `Mitigate` twice, the second round with the same answers; asked again first (a needed answer left blank, a cancel declined): `EngineerConfirm` (speculative) |

## Questions and answers

| id | question | answer | kind | carried by |
| --- | --- | --- | --- | --- |
| `thirdWrongDiagnosis` | What happens when the engineer finds the diagnosis wrong again after the assistant has tried again twice? | The engineer must choose mitigate or false alarm. The text allows rediagnosis "at most twice", so it is no longer offered, and the engineer who holds the incident can still act on their own judgment, whereas escalating would stop the runbook on a possibly live incident. | assume | Decide sends the first rediagnosis to Diagnose and the second (loop rediagnoses spent) to DiagnoseLast, then DecideFinal, which offers only mitigate and false alarm. |
| `serviceNotBack` | What happens when the incident commander or the engineer says the service is not back? | The engineer mitigates again, told what is still wrong. This is normal incident practice rather than text: an incident is not resolved until the service is confirmed back. | fact | CommanderConfirm and EngineerConfirm: notBack goes to Mitigate, whose form shows stillWrong. |
| `pageTurnedDown` | What happens when a paged engineer turns the page down before the 15 minutes are over? | Go on at once as if the time had run out: page the backup, or escalate to the engineering manager if it was the backup who declined. This is practice rather than text: waiting after an explicit refusal only delays the response. | fact | PageOnCall: onCallDeclined goes to PageBackup; PageBackup: backupDeclined goes to escalated. |
| `handedBack` | What happens when the engineer who acknowledged, or the incident commander, later turns down a form (the decision, the mitigation, the confirmation)? | Escalate to the engineering manager. The text is silent, but escalation is its fallback when nobody will take the incident, and it works for both the engineer and the incident commander, where paging a backup engineer would not replace a commander. | assume | declined goes to escalated on DiagnoseByHand, Decide, DecideFinal, Mitigate, CommanderConfirm and EngineerConfirm. |
| `assistantFails` | What happens when the assistant cannot produce the diagnosis or the postmortem? | The engineer goes on without it. The process exists to get the service back, so a failed AI draft should not stop a human response. Without a diagnosis, the engineer diagnoses and sets the severity (SEV1 to SEV3) themselves. Without a postmortem draft, the incident still ends as resolved and the postmortem for SEV1 or SEV2 is written by hand. | assume | Diagnose and DiagnoseLast: failed and checkFailed go to DiagnoseByHand, then RecordDiagnosis and DecideFinal; Postmortem: failed and checkFailed go to resolved, the postmortem by hand being out of scope. |

## Outside systems and their fakes

- monitoring: The monitoring system that raises the alert and starts the run. It starts the run; no step reaches it, so it has no fake.

## Departures (what the model cannot express)

- The backup engineer turning the page down and the backup engineer staying silent share the end escalated: The source gives one result for a backup who does not acknowledge: the engineering manager takes the incident and the runbook stops. The follow-up is the same, and the two events keep their own names in the run's log. (source: "if the backup does not acknowledge within 15 minutes either, the incident is escalated")
- The decision, the mitigation and the engineer's confirmation are open to both the on-call and the backup engineer; each form names the one who acknowledged: The model addresses roles, not the one person who acknowledged earlier. (source: "The engineer who acknowledged")
- The resolved end does not list postmortem.md among its outputs; the file is exported when it was drafted: An end's outputs are written on every route into it: a SEV3 has no postmortem, and a draft the assistant could not make is written by hand. (source: "SEV3 needs no postmortem.")

## Assumptions and ambiguities

- The assistant judges the severity itself, SEV1 being the most severe: The source names the levels without defining them; the engineer reviews the diagnosis. (source: "a severity from SEV1 to SEV3")

## Out of scope

- What the engineering manager does with an escalated incident: The source stops the runbook there. (source: "the runbook stops there")
- Writing the SEV1 or SEV2 postmortem by hand when the assistant could not draft it: The owner's answer: the incident still ends as resolved and the postmortem is written by hand, after this runbook. (source: "the assistant drafts `postmortem.md`")

## Agent states

| state | role | tier | effort | outcomes |
| --- | --- | --- | --- | --- |
| `Incident/Diagnose` | assistant | normal | medium | `diagnosed` |
| `Incident/DiagnoseLast` | assistant | normal | medium | `diagnosed` |
| `Incident/Postmortem` | assistant | normal | medium | `drafted` |

No real-agent run was made by the compiler's pipeline (C9 is the evaluator's run).

## Sizes

- model: 1328 lines of JSON; 1 process(es), 15 leaves (3 agent), 19 states with composites;
- library: 45 generated files, 7220 lines; 31 generated paths.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, wrongBecause)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DiagnoseByHand: asks diagnoseByHand (or backup engineer)
  role_on_call_engineer-->>Incident: answers diagnoseByHand
  Incident->>Incident_agent: DiagnoseLast (diagnosis.md, alert, wrongBecause)
  Incident_agent-->>Incident: diagnosis.md, DiagnoseLast_rounds, severity
  Incident->>role_on_call_engineer: DecideFinal: asks decideFinal (or backup engineer)
  role_on_call_engineer-->>Incident: answers decideFinal
  Note over Incident: again: Diagnose —failed→ DiagnoseByHand
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: DiagnoseLast —checkFailed→ DiagnoseByHand
  Note over Incident: again: DiagnoseLast —failed→ DiagnoseByHand
  Note over Incident: again: RecordDiagnosis —diagnosisRecorded→ DecideFinal
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigate
  Incident->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>Incident: answers commanderConfirm
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: Postmortem —failed→ EndResolved
```


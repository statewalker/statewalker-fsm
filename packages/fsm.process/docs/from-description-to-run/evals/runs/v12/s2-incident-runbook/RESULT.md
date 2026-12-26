# RESULT

The process library is `processes/IncidentResponse/`. The stage-by-stage mapping is `MAPPING.md`.

**Read this first.** The run's verdict is `verified` = true, but the static check's own line counts **2 errors**, not zero. Both are data-scope findings (`D5`) that `--strict` raises to errors. They were kept as advisory and are yours to judge (see Contested checks). Because `validate --strict` fails on them, **no path was generated or run**. The library is checked statically only; no run of it, simulated or real, has happened here.

## Check summary

`logs/check/summary.txt`:

```
MAPPING.md: ok
static: 2 error(s), 0 warning(s) (1 processes, 16/16 states reached, 6 ends witnessed; 13 table leaves, 1240 cases (+5 events produced only with route data); 23 reads checked)
  time: validate 37 ms, reach 5 ms, triggers 126 ms, dataflow 12 ms; total 292 ms (engine load 112 ms)
  errors: 2 VALID D5 (strict)
ERROR VALID D5 (strict)   IncidentResponse/RespondPaging: "RespondPaging" groups states that share no cell (4 cross it): ungroup them, or group the states that share data
ERROR VALID D5 (strict)   IncidentResponse/RespondMitigation: "RespondMitigation" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

The check did not time out and no stage failed. There is no smoke line.

## Contested checks

No stage settled these; they are for the owner to judge.

- **Validate**
  - check: `out/logs/residue.json: IncidentResponse/Decide is a departure, but its reason ("The engineer who acknowledged decides, mitigates and (for SEV2 and SEV3) confirms. These forms, at Decide, Mitigate and ") names something the tables do: a form showing the run's data is ${} in its message and defaults, a fan-out is spawn with its join in the rules, a composed file or a child's result is writ`
  - reason: contested: The departure is not about showing run data, which the tables already do (each form's message names acknowledgedBy). The gap is the addressee: the source gives these steps to the one engineer who acknowledged, but a form's addressee is a fixed role, and the plan has a single role for both engineers.
- **Validate**
  - check: `data scope: warning D5 IncidentResponse IncidentResponse/RespondPaging: "RespondPaging" groups states that share no cell (4 cross it): ungroup them, or group the states that share data (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)`
  - reason: a data-scope warning (validate --strict): advisory, left for the owner
- **Validate**
  - check: `data scope: warning D5 IncidentResponse IncidentResponse/RespondMitigation: "RespondMitigation" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)`
  - reason: a data-scope warning (validate --strict): advisory, left for the owner
- **Verify**
  - check: `ERROR VALID D5 (strict) IncidentResponse/RespondPaging: "RespondPaging" groups states that share no cell (4 cross it): ungroup them, or group the states that share data`
  - reason: a data-scope warning (validate --strict): advisory, left for the owner
- **Verify**
  - check: `ERROR VALID D5 (strict) IncidentResponse/RespondMitigation: "RespondMitigation" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells`
  - reason: a data-scope warning (validate --strict): advisory, left for the owner
- **Verify**
  - check: `paths: not generated (validate --strict fails: check.sh would not run the paths)`
  - reason: the path generator could not make this path: its route is proved statically only

## Verification

From `logs/check/summary.txt`:

```
static: 2 error(s), 0 warning(s) (1 processes, 16/16 states reached, 6 ends witnessed; 13 table leaves, 1240 cases (+5 events produced only with route data); 23 reads checked)
ERROR VALID D5 (strict)   IncidentResponse/RespondPaging: "RespondPaging" groups states that share no cell (4 cross it): ungroup them, or group the states that share data
ERROR VALID D5 (strict)   IncidentResponse/RespondMitigation: "RespondMitigation" shares 1 cells inside and 5 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
paths: not generated (validate --strict fails: check.sh would not run the paths)
```

There are no `warn` lines.

What the static check shows:

- every state and end is reachable from the start, each with a witness (16/16 states, 6 ends);
- every trigger is deterministic and can produce the events its transitions need (13 table leaves, 1240 cases, plus 5 events produced only with route data);
- every read is written on the way in (23 reads).

What is not proved:

- No path was run to its end: none was generated. No path was written by an agent either.
- The 15-minute windows are not exercised, and changing `ackWindowMs` or `backupAckWindowMs` has no effect (see Departures).
- The paging tool and the alert intake are specified in `MAPPING.md`, but no fake of either is in the work folder.
- The confirm-and-mitigate loop has no bound.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `outside:alert-intake` | How does the alert from monitoring reach the run? | It is handed to the run as input when it starts; the run never calls monitoring. The text says "When monitoring raises an alert": the alert is what starts the runbook. That its content comes with the trigger is common practice, not text. | fact | expert |
| `outside:paging-channel` | How are the pages (on-call, backup) and the escalation to the engineering manager sent? No paging tool is named. | An agent sends each message with a paging command-line tool named by a parameter. The text names no tool, but it says "Page the on-call engineer" and gives them 15 minutes to acknowledge, so the page has to reach the person at once; a file waiting for someone to send it would use up that time. | assume | expert |
| `states:decline:PageOnCall` | What happens when a paged engineer answers that they cannot take the incident, before the 15 minutes are over? | Move on at once, as if they had not acknowledged: from the on-call engineer to the backup, from the backup to the escalation. This is practice, not text: the 15 minutes are a limit on silence, and waiting after a clear no only prolongs the outage. | fact | expert |
| `states:bound:Diagnose` | How many times in a row may the assistant write diagnosis.md when it lacks the cause, the services or a valid severity, before the work fails? | 3. The text gives no limit for incomplete drafts; during an incident a small limit is better, so that a person learns of the failure quickly. These attempts are separate from the engineer's two rediagnoses. | assume | expert |
| `states:exhausted:Decide` | What can the engineer do when the diagnosis is still wrong after the assistant has tried again twice? | Choose only mitigate or false alarm; rediagnose is no longer offered. The text says "the assistant tries again, at most twice", which leaves the other two choices. It gives escalation only for pages nobody acknowledged. The engineer can still mitigate from their own understanding of the problem. | fact | expert |
| `states:decline-after:Decide` | How does the incident end when, after an engineer has acknowledged it, that engineer or the incident commander declines to go on (at the decision, the mitigation or the confirmation)? | escalated: the incident goes to the engineering manager. The text does not cover this case, but it allows only three ends, "resolved, false alarm, or escalated", and an incident nobody is handling must go to someone who can reassign it. | assume | expert |
| `states:not-back:ConfirmByCommander` | What happens when the incident commander, or the engineer for SEV2 and SEV3, finds that the service is not back? | Back to the mitigation: the engineer continues and records what they did, then confirmation is asked for again. This is practice, not text: the text only requires that the service is confirmed back, so mitigation is not finished until it is. | fact | expert |
| `states:bound:DraftPostmortem` | How many times in a row may the assistant draft postmortem.md when the draft fails its check, before the work fails? | 3. The text gives no limit; three attempts are enough for a draft made from material already recorded, and the same limit as for the diagnosis keeps it simple. | assume | expert |

No question was left open.

### Assumptions

Each is an assumption of the result, with its reason:

- `outside:paging-channel`: An agent sends each message with a paging command-line tool named by a parameter. The text names no tool, but it says "Page the on-call engineer" and gives them 15 minutes to acknowledge, so the page has to reach the person at once; a file waiting for someone to send it would use up that time.
- `states:bound:Diagnose`: 3. The text gives no limit for incomplete drafts; during an incident a small limit is better, so that a person learns of the failure quickly. These attempts are separate from the engineer's two rediagnoses.
- `states:decline-after:Decide`: escalated: the incident goes to the engineering manager. The text does not cover this case, but it allows only three ends, "resolved, false alarm, or escalated", and an incident nobody is handling must go to someone who can reassign it.
- `states:bound:DraftPostmortem`: 3. The text gives no limit; three attempts are enough for a draft made from material already recorded, and the same limit as for the diagnosis keeps it simple.

## Outside resources

| resource | used for | fake |
| --- | --- | --- |
| monitoring | raises the alert; handed to the run as the input `alert`, never called | a folder holding one sample alert file (specified, not built) |
| paging tool (`pagingTool`) | pages the on-call and backup engineers, sends the escalation | a script that logs recipient and message; the test supplies the acknowledgement or refusal, or lets the window run out (specified, not built) |

## Ambiguities and decisions

| ambiguity in the source | decision |
| --- | --- |
| how the alert arrives | as the run's input |
| no paging tool is named | an agent calls the tool named by `pagingTool` |
| a paged engineer declines before 15 minutes | move on at once |
| no limit on incomplete diagnosis or postmortem drafts | 3 attempts, then `checkFailed` |
| what is left after two rediagnoses | mitigate or false alarm only |
| someone declines after acknowledging | end `escalated` |
| the service is not back | return to `Mitigate` |

Also note, as choices of the library that the questions do not cover:

- The agent states have time limits: 5 minutes for each page and the escalation, 20 minutes for the diagnosis and the postmortem.
- `Decide`, `Mitigate` and both confirmations have no deadline, so an unanswered form waits.

## Sequence

```mermaid
%% IncidentResponse
sequenceDiagram
  participant IncidentResponse as IncidentResponse
  participant IncidentResponse_agent as IncidentResponse agent
  actor role_on_call_engineer___backup_engineer as on-call engineer / backup engineer
  actor role_incident_commander as incident commander
  Note over IncidentResponse: RespondPaging
  IncidentResponse->>IncidentResponse_agent: PageOnCall (alert, pagingTool)
  IncidentResponse_agent-->>IncidentResponse: PageOnCall_rounds, onCallPageSent
  IncidentResponse->>role_on_call_engineer___backup_engineer: AcknowledgeOnCall: asks acknowledgeOnCall
  role_on_call_engineer___backup_engineer-->>IncidentResponse: answers acknowledgeOnCall
  IncidentResponse->>IncidentResponse_agent: PageBackup (alert, pagingTool)
  IncidentResponse_agent-->>IncidentResponse: PageBackup_rounds, backupPageSent
  IncidentResponse->>role_on_call_engineer___backup_engineer: AcknowledgeBackup: asks acknowledgeBackup
  role_on_call_engineer___backup_engineer-->>IncidentResponse: answers acknowledgeBackup
  Note over IncidentResponse: again: AcknowledgeOnCall —unacknowledged→ PageBackup
  IncidentResponse->>IncidentResponse_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  IncidentResponse_agent-->>IncidentResponse: diagnosis.md, Diagnose_rounds, severity
  IncidentResponse->>IncidentResponse_agent: Escalate (alert, declinedBy, mitigationNotes, pagingTool, severity)
  IncidentResponse_agent-->>IncidentResponse: Escalate_rounds, escalationSent, outcome
  IncidentResponse->>role_on_call_engineer___backup_engineer: Decide: asks decide
  role_on_call_engineer___backup_engineer-->>IncidentResponse: answers decide
  Note over IncidentResponse: RespondMitigation
  IncidentResponse->>role_on_call_engineer___backup_engineer: Mitigate: asks mitigate
  role_on_call_engineer___backup_engineer-->>IncidentResponse: answers mitigate
  IncidentResponse->>role_incident_commander: ConfirmByCommander: asks confirmByCommander
  role_incident_commander-->>IncidentResponse: answers confirmByCommander
  IncidentResponse->>role_on_call_engineer___backup_engineer: ConfirmByEngineer: asks confirmByEngineer
  role_on_call_engineer___backup_engineer-->>IncidentResponse: answers confirmByEngineer
  Note over IncidentResponse: again: ConfirmByCommander —serviceNotBack→ Mitigate
  Note over IncidentResponse: again: ConfirmByEngineer —serviceNotBack→ Mitigate
  IncidentResponse->>IncidentResponse_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentResponse_agent-->>IncidentResponse: postmortem.md, DraftPostmortem_rounds, outcome
  Note over IncidentResponse: again: RespondPaging —declined→ Escalate
  Note over IncidentResponse: again: Decide —rediagnosisAsked→ Diagnose
  Note over IncidentResponse: again: Decide —declined→ Escalate
  Note over IncidentResponse: again: RespondMitigation —declined→ Escalate
```

## Library

Tables only: 13 table leaves, 27 rules, no code.

| process | table leaves | rules | `${}` | `spawn` | `write` | agent states by tier | by effort |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `IncidentResponse` | 13 | 27 | 11 | 0 | 0 | small 3, normal 2 | low 3, medium 2 |

## Departures

What the source or plan says that the tables do not express, and what the library does instead. None was asked of the owner.

- `IncidentResponse/AcknowledgeOnCall`: The on-call engineer has 15 minutes to acknowledge, and the plan makes that window the parameter ackWindowMs. The chart's timer is the fixed duration 15m, so changing ackWindowMs does not change the wait: a timer's window takes a literal duration only, never a parameter.
- `IncidentResponse/AcknowledgeBackup`: The backup engineer has 15 minutes to acknowledge, and the plan makes that window the parameter backupAckWindowMs. The chart's timer is the fixed duration 15m, so changing backupAckWindowMs does not change the wait: a timer's window takes a literal duration only, never a parameter.
- `IncidentResponse/Decide`: After two rediagnoses only mitigate or false alarm are offered. The form's list of choices still shows rediagnose, because a form's schema cannot depend on run data; the message says none is left, and the table refuses that answer and asks again.
- `IncidentResponse/Decide`: The engineer who acknowledged decides, mitigates and (for SEV2 and SEV3) confirms. These forms, at Decide, Mitigate and ConfirmByEngineer, are addressed to the one role shared by both engineers and name in their message which of the two acknowledged; a form's addressee is a fixed role and cannot be narrowed to a person by run data.

## Next step

Run the library with the real agents (`PageOnCall`, `PageBackup`, `Diagnose`, `DraftPostmortem`, `Escalate`) on a real input: an `alert` and a `pagingTool`. Use a logging stand-in for the paging tool first, so that nobody is really paged.

## Files

- `MAPPING.md`, `RESULT.md`
- `processes/IncidentResponse/`: `process.json`, `process.fsm.json`, `prompts/`
- `logs/`: `mapping.txt`, `check/summary.txt` and the other check records

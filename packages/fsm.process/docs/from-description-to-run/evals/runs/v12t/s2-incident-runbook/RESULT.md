# RESULT

## Files

`MAPPING.md`, `RESULT.md`, `processes/IncidentRunbook/process.fsm.json`, `processes/IncidentRunbook/process.json`, `processes/IncidentRunbook/prompts/Diagnose.md`, `processes/IncidentRunbook/prompts/DraftPostmortem.md`, `logs/mapping.txt`, `logs/chart-texts.json`, `logs/contested.json`, `logs/coverage.json`, `logs/layers.txt`, `logs/merge.json`, `logs/residue.json`, `logs/size.json`, `logs/validate.txt`, `logs/check/exit.txt`, `logs/check/run.txt`, `logs/check/static.json`, `logs/check/static.txt`, `logs/check/summary.txt`.

## Static check

`logs/check/summary.txt`:

````text
MAPPING.md: ok
static: 1 error(s), 1 warning(s) (1 processes, 18/18 states reached, 6 ends witnessed; 15 table leaves, 484 cases (+2 events produced only with route data); 25 reads checked)
  time: validate 39 ms, reach 3 ms, triggers 72 ms, dataflow 6 ms; total 256 ms (engine load 136 ms)
  errors: 1 VALID D5 (strict)
  warnings: 1 RULE SET FAILS
ERROR VALID D5 (strict)   IncidentRunbook/Mitigation: "Mitigation" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  RULE  SET FAILS     IncidentRunbook/Decide: rediagnose: its when holds but its set or reason fails in 11 cases, e.g. decide answered {"decision":"rediagnose","reason":"x"}; rediagnoses="x": no such overload: dyn<string> + int

>    1 | (has(vars.rediagnoses) ? vars.rediagnoses : 0) + 1
          ^
paths: not generated (validate --strict fails: check.sh would not run the paths)
````

The run judged the check as having found no error (`verified` = true). The summary itself still counts **1 error**: the strict data-scope check D5 on `Mitigation`, which is treated as advisory and left for the owner (see Contested checks). Because `validate --strict` fails on it, **no path was generated or run**.

## Contested checks

- **Validate**: `data scope: warning D5 IncidentRunbook IncidentRunbook/Mitigation: "Mitigation" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells (data scopes: group by shared data, declare each state's reads and writes, each child's imports and exports)`. Reason: a data-scope warning (validate --strict): advisory, left for the owner.
- **Verify**: `ERROR VALID D5 (strict) IncidentRunbook/Mitigation: "Mitigation" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells`. Reason: a data-scope warning (validate --strict): advisory, left for the owner.
- **Verify**: `paths: not generated (validate --strict fails: check.sh would not run the paths)`. Reason: the path generator could not make this path: its route is proved statically only.

## Verification

From `logs/check/summary.txt`:

````text
static: 1 error(s), 1 warning(s) (1 processes, 18/18 states reached, 6 ends witnessed; 15 table leaves, 484 cases (+2 events produced only with route data); 25 reads checked)
ERROR VALID D5 (strict)   IncidentRunbook/Mitigation: "Mitigation" shares 1 cells inside and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells
warn  RULE  SET FAILS     IncidentRunbook/Decide: rediagnose: its when holds but its set or reason fails in 11 cases, e.g. decide answered {"decision":"rediagnose","reason":"x"}; rediagnoses="x": no such overload: dyn<string> + int

>    1 | (has(vars.rediagnoses) ? vars.rediagnoses : 0) + 1
          ^
paths: not generated (validate --strict fails: check.sh would not run the paths)
````

What this proves: the static check reached every state (18/18) and witnessed every end (6) from the start, checked that triggers are deterministic and can produce the events their transitions need (484 cases), and checked that reads are written on the way in (25 reads). One qualification is the `RULE SET FAILS` warning: in 11 generated cases `Decide`'s `rediagnose` condition holds but its `set` fails, because `rediagnoses` holds a string. The only write of that cell listed for the chart is that same numeric `set`.

No generated path was run (`not generated`, reason above), so no end-to-end route has been executed; the routes are proved statically only. No path was written by an agent.

Agents: their outputs are taken as their schemas allow; what a real agent writes is not proved.

## Questions

| id | question | answer | kind | answered by |
| --- | --- | --- | --- | --- |
| `cast:who-pages` | Who sends the pages to the on-call and backup engineers and escalates to the engineering manager: an automatic paging service or the assistant? | An automatic paging service. This is practice, not text: paging and its 15-minute timeouts are mechanical, and the text gives the assistant only the diagnosis and the postmortem draft. | fact | expert |
| `outside:alert-intake` | How does the alert reach the run: handed over as a file when the run is started, or fetched by the run from monitoring with its command-line tool? | Handed over as a file at start. The text says the runbook begins "When monitoring raises an alert", so the alert already exists when the run starts and need not be fetched; the file form itself is my accepted choice, not in the text. | assume | expert |
| `outside:paging-channel` | How are the pages to the on-call and backup engineers, and the escalation to the engineering manager, sent? The source names no paging tool. | The run writes each message as a file for a person or a later system to send. The text names no paging tool, so none should be invented; the sending system must deliver promptly, because the 15 minutes to acknowledge count from the page. | assume | expert |
| `states:exhausted:Decide` | What can the engineer do when the assistant has used its last retry and the diagnosis is still wrong? | Choose only mitigate or false alarm: rediagnose is no longer offered. The text limits only that choice ("the assistant tries again, at most twice") and leaves the other two open; its only escalation is for a page nobody acknowledges. An engineer can still mitigate from their own judgement when the diagnosis is wrong. | fact | expert |
| `states:decline-after:Decide` | How does the incident end when the engineer who acknowledged gives it up, at the decision or during the mitigation? The source escalates only when nobody acknowledges. | Escalated: the engineering manager takes over. The text allows only three ends, "resolved, false alarm, or escalated", and an incident given up while still open must pass to someone, so escalated is the one that fits. | assume | expert |
| `states:decline-after:ConfirmByCommander` | What happens when the incident commander (SEV1) or the engineer (SEV2, SEV3) does not confirm that the service is back? | Back to Mitigate: the engineer continues the fix, adds to the record of what they did, and the confirmation is asked again. This is practice, not text: an incident is not resolved until the service is back. The text requires that confirmation ("must confirm the service is back") but does not say what follows a refusal. | fact | expert |
| `states:bound:Diagnose` | How many times may the assistant write diagnosis.md in one round before a missing cause, service list or severity stops the work? | 3. The text sets no such limit; a small one is sensible because time matters in an incident. These are attempts to complete the file within one round, separate from the engineer's at most two rediagnoses. | assume | expert |
| `states:bound:DraftPostmortem` | How many times may the assistant draft postmortem.md before a draft that fails its check stops the work? | 3. The text sets no such limit; three attempts are enough for a draft made from material already at hand. | assume | expert |

No question is left open.

### Assumptions

- `outside:alert-intake`: Handed over as a file at start. The text says the runbook begins "When monitoring raises an alert", so the alert already exists when the run starts and need not be fetched; the file form itself is my accepted choice, not in the text.
- `outside:paging-channel`: The run writes each message as a file for a person or a later system to send. The text names no paging tool, so none should be invented; the sending system must deliver promptly, because the 15 minutes to acknowledge count from the page.
- `states:decline-after:Decide`: Escalated: the engineering manager takes over. The text allows only three ends, "resolved, false alarm, or escalated", and an incident given up while still open must pass to someone, so escalated is the one that fits.
- `states:bound:Diagnose`: 3. The text sets no such limit; a small one is sensible because time matters in an incident. These are attempts to complete the file within one round, separate from the engineer's at most two rediagnoses.
- `states:bound:DraftPostmortem`: 3. The text sets no such limit; three attempts are enough for a draft made from material already at hand.

## Outside resources and fakes

- **monitoring** (raises the alert): the run does not call it; the alert is handed over at start as the `alert` parameter. Fake: a folder holding a sample alert in the format monitoring sends.
- **paging** (pages and escalation): the run writes `outbox/page-on-call.md`, `outbox/page-backup.md` and `outbox/escalation.md`; an outside paging service must send them, and promptly, since the 15 minutes count from the page. Fake: a folder collecting those files; the test sends the acknowledgement or lets the time expire.

## Ambiguities of the source and the decisions

- Who sends the pages, how the alert arrives, how messages are sent: an automatic paging service, the alert handed over at start, message files (see Questions).
- A declined page is not mentioned: it is treated like no acknowledgement (on-call to backup, backup to escalation). This was not put as a question.
- Giving the incident up after acknowledging: escalated.
- A refused confirmation: back to `Mitigate`, with no bound.
- Rediagnoses used up: only mitigate or false alarm are offered.
- Attempts at a failing diagnosis or postmortem: 3, then the `checkFailed` end. Together with `failed` and `timedOut` these are engine ends beyond the source's three.

## Sequence

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor role_on_call_engineer as on-call engineer
  actor role_backup_engineer as backup engineer
  participant IncidentRunbook_agent as IncidentRunbook agent
  actor role_incident_commander as incident commander
  Note over IncidentRunbook: Paging
  IncidentRunbook->>role_on_call_engineer: AcknowledgeOnCall: asks acknowledgeOnCall
  role_on_call_engineer-->>IncidentRunbook: answers acknowledgeOnCall
  IncidentRunbook->>role_backup_engineer: AcknowledgeBackup: asks acknowledgeBackup
  role_backup_engineer-->>IncidentRunbook: answers acknowledgeBackup
  Note over IncidentRunbook: again: AcknowledgeOnCall —ackExpired→ PageBackup
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, rediagnoseReason)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decide
  IncidentRunbook->>role_on_call_engineer: DecideWithoutRediagnosis: asks decideWithoutRediagnosis (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decideWithoutRediagnosis
  Note over IncidentRunbook: Mitigation
  IncidentRunbook->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers mitigate
  IncidentRunbook->>role_incident_commander: ConfirmByCommander: asks confirmByCommander
  role_incident_commander-->>IncidentRunbook: answers confirmByCommander
  IncidentRunbook->>role_on_call_engineer: ConfirmByEngineer: asks confirmByEngineer (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers confirmByEngineer
  Note over IncidentRunbook: again: ConfirmByCommander —declined→ Mitigate
  Note over IncidentRunbook: again: ConfirmByEngineer —declined→ Mitigate
  IncidentRunbook->>IncidentRunbook_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, DraftPostmortem_rounds
  Note over IncidentRunbook: again: Paging —ackExpired→ Escalate
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: again: Decide —declined→ Escalate
  Note over IncidentRunbook: again: DecideWithoutRediagnosis —mitigate→ Mitigation
  Note over IncidentRunbook: again: DecideWithoutRediagnosis —declined→ Escalate
  Note over IncidentRunbook: again: Mitigation —declined→ Escalate
```

## Library

Tables only: 15 table leaves, 30 rules, no code.

- `IncidentRunbook`: 15 table leaves, 30 rules; 14 uses of `${}`, 0 of `spawn`, 3 of `write`; agent states by tier: 2 normal; by effort: 2 medium.

## Departures

None of these was asked of the owner (no entry has `routes`).

- `IncidentRunbook/Decide`: The source says the engineer who acknowledged chooses. Both engineer roles may answer this step, so the answer of the engineer who did not acknowledge is accepted too. A table fixes who may answer in advance and cannot take it from acknowledgedBy.
- `IncidentRunbook/DecideWithoutRediagnosis`: The source says the engineer who acknowledged chooses. Both engineer roles may answer this step, so the answer of the engineer who did not acknowledge is accepted too. A table fixes who may answer in advance and cannot take it from acknowledgedBy.
- `IncidentRunbook/Mitigate`: The source says the engineer who acknowledged records what they did. Both engineer roles may answer this step, so a record from the engineer who did not acknowledge is accepted too. A table fixes who may answer in advance and cannot take it from acknowledgedBy.
- `IncidentRunbook/ConfirmByEngineer`: The source says the confirmation of the engineer who acknowledged is enough for SEV2 and SEV3. Both engineer roles may answer this step, so a confirmation from the engineer who did not acknowledge is accepted too. A table fixes who may answer in advance and cannot take it from acknowledgedBy.
- `IncidentRunbook/AcknowledgeOnCall`: The source gives the on-call engineer 15 minutes to acknowledge, and the plan makes that window the parameter onCallAckWindowMs. A table's timer takes only a fixed duration, so 15 minutes is written into the chart and changing onCallAckWindowMs has no effect.
- `IncidentRunbook/AcknowledgeBackup`: The source gives the backup engineer 15 minutes to acknowledge, and the plan makes that window the parameter backupAckWindowMs. A table's timer takes only a fixed duration, so 15 minutes is written into the chart and changing backupAckWindowMs has no effect.

## Next step

Run the library with the real agents (`IncidentRunbook/Diagnose`, `IncidentRunbook/DraftPostmortem`) on a real alert.

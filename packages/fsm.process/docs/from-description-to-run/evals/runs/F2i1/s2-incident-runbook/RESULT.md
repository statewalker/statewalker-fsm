# RESULT: incident runbook → `Incident` (F2i1)

One process, 13 states, tables only, two agent states. Static check: `static: ok`, 0 warnings, every state and all three ends reached. `$K diff`: `STUBS none`, `contracts: unchanged`. `MAPPING.md: ok`.

## Runs

| paths | result |
| --- | --- |
| 10 generated (`gen-*`) | 10 PASS: `resolved` 2, `falseAlarm` 3, `escalated` 5 |
| 3 written by hand | PASS: `rounds` (`resolved`: two rediagnoses, a third refused, the service not back once), `diagnosis-bound` (`escalated`), `postmortem-missing` (`resolved`) |
| real agent, `real-rediagnosed` | PASS: `resolved`; dry run with the stand-ins PASS |

`logs/check/summary.txt`: 13 of 13 PASS. `logs/check/summary-claude-real-rediagnosed.txt`: PASS, `Diagnose` twice and `DraftPostmortem` once, each run by claude.

Not generated (from `logs/30-static-paths.txt`):

- the `reask` loops of `PageOnCall`, `PageBackup`, `CommanderConfirm`, `EngineerConfirm`: no answer the form allows leads there (approve, reject and decline all have a rule);
- the `reask` loop of `RecordMitigation` (blank notes): the generator could not fit the rest of its route; the rule cases cover it, no run does;
- the branch `Decide:noneLeft`: the generator found no answer; the path `rounds` takes it.

**Not shown by any run:**

- the 15-minute expiry itself. A form's deadline takes no parameter, so a run would have to wait 15 minutes. The rule cases prove that an expired page takes the same route as a refused one, which the runs do take;
- `Diagnose` `failed` and `DraftPostmortem` `failed` (the agent call itself failing). They go where `checkFailed` goes, which two paths take.

## The real agent

The on-call engineer refused, the backup acknowledged, sent the first diagnosis back once, and mitigated; the commander confirmed.

- Its first `diagnosis.md` named failing TLS handshakes, listed an expired certificate among the candidate causes, and marked it as an assumption. It gave SEV1 at once.
- The loop was the engineer's, not a failed check: the second diagnosis took over the reason (the expired certificate, the subscriptions service). No check sent the agent back.
- `postmortem.md` holds the alert, the diagnosis and the notes, with assumptions and open points marked. It says that its sources "do not record that confirmation" of the service being back: the runbook gives it the alert, the diagnosis and the notes only, so the commander's confirmation is not among its inputs.
- Difference from the stand-in: only the wording and the assumptions; the route is the same.

One real run was made, on one path. The agent was not tried on an alert it cannot diagnose, nor on SEV2 or SEV3.

## Levels and restarts

- Levels reached: 1. Three of the five parts (`Page`, `Mitigate`, `Postmortem`) became groups of states in the root; none shares enough cells for a composite.
- Restarts: 1 (`CONTRACTS.md`, change log), at level 1, owner `Incident`: `Mitigate` reads and writes `stillWrong`, the comment of whoever found the service still down. No other part was redone. Converged.

## Counts

| | |
| --- | --- |
| `validate` | no call of its own; it runs inside each static check and path run: 19 times, 1 with errors |
| `check.sh` | 22: `--static` 10 (1 failed), `--static --paths` 4, `--mapping` 3 (1 with a lint line), path runs 5 (1 with a FAIL) |

## Ambiguities and who decided

The owner answered all seven (`questions-1.json`). The answers it marked as an assumption, not as the runbook's text or practice, are marked (assumed): the engineering team should confirm them.

1. A page refused counts as not acknowledged: the next person is paged at once.
2. "At most twice" is two rediagnoses, three diagnoses in all; then only *mitigate* or *false alarm*.
3. An engineer who hands the incident back: escalated (assumed).
4. The service is not back: the engineer mitigates again and it is confirmed again, with no limit.
5. The commander declines to confirm: escalated (assumed).
6. No usable diagnosis in three attempts: escalated (assumed). These attempts are apart from the two rediagnoses.
7. No postmortem produced: still resolved, `status` `postmortem missing` (assumed).

My own readings:

- The alert is a text parameter, `alert`. The assistant sees nothing else, as the source says it "reads the alert".
- The source does not define SEV1 to SEV3. The prompt says only that SEV1 is the most severe and SEV3 the least, so the severity, which decides who confirms, rests on the agent's judgement. The engineer has no field to correct it, except by a rediagnosis.
- `Decide`, `RecordMitigation` and `EngineerConfirm` are addressed to both engineer roles, since a form's role is fixed in the chart. The message names the one who acknowledged; nothing stops the other from answering.
- `status` is added: it tells the causes of one end apart.

Outside resources: none, so no fakes. Sending the page to a phone, and telling the engineering manager of an escalation, are the host's work.

## Sequence

```mermaid
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks page
  role_on_call_engineer-->>Incident: answers page
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, why)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_backup_engineer: PageBackup: asks page
  role_backup_engineer-->>Incident: answers page
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: RecordMitigation: asks record (or backup engineer)
  role_on_call_engineer-->>Incident: answers record
  Incident->>role_incident_commander: CommanderConfirm: asks back
  role_incident_commander-->>Incident: answers back
  Incident->>role_on_call_engineer: EngineerConfirm: asks back (or backup engineer)
  role_on_call_engineer-->>Incident: answers back
  Incident->>Incident_agent: DraftPostmortem (diagnosis.md, postmortem.md, alert, mitigation)
  Incident_agent-->>Incident: postmortem.md, DraftPostmortem_rounds, status
  Note over Incident: again: Diagnose —failed→ Escalate
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: CommanderConfirm —notBack→ RecordMitigation
  Note over Incident: again: EngineerConfirm —serviceBack→ PostmortemNeeded
  Note over Incident: again: EngineerConfirm —notBack→ RecordMitigation
  Note over Incident: again: DraftPostmortem —drafted→ Close
  Note over Incident: again: DraftPostmortem —checkFailed→ Close
  Note over Incident: again: DraftPostmortem —failed→ Close
```

# Result

## Summary

The library holds one process, `Incident` (`processes/Incident`). It pages the on-call engineer and then the backup, with 15 minutes each, and escalates if neither acknowledges. Otherwise the assistant diagnoses the alert, the engineer who acknowledged decides, the mitigation is recorded and the service confirmed, and a postmortem is drafted for SEV1 and SEV2. Its business ends are `resolved`, `falseAlarm` and `escalated`; `failed` and `checkFailed` are technical ends.

## Verification

The static check is clean and all 13 generated paths pass. **Two decision branches are not covered**, including the incident commander rejecting a SEV1 mitigation. Test that by hand before relying on it.

From `logs/check/summary.txt`:

```
static: ok, 0 warning(s) (1 processes, 14/14 states reached, 5 ends witnessed; 11 table leaves, 1221 cases (+2 events produced only with route data); 18 reads checked)
paths: 13 generated for Incident (13 pass, 0 fail), 9 not generated; ends 3/3, decision branches 19/21; rows merged into 1 standins.json
```

`summary.txt` has no `ERROR` or `warn` lines.

This step was also handed a list of `warn` lines (for example `RULE UNREACHED` on `Diagnose`, and `ends 1/3, decision branches 2/21`). They do not appear in the current `summary.txt` and disagree with its counts, so they look like output from an earlier check. They are not counted as current results.

Not covered by the generated paths (these lines carry no `warn` label):

| Item | Explanation given by the generator, or what it means |
|---|---|
| branch `CommanderConfirm:notConfirmed` | SEV1 rejection back to `Mitigate` is untested |
| branch `PageBackup:acknowledged` | needs the first page to time out; the backup taking over is untested |
| loop `CommanderConfirm:notConfirmed` to `Mitigate` | the SEV1 retry round trip is untested |
| loop `EngineerConfirm:notConfirmed` to `Mitigate:recordedForEngineer` | that exact loop was not generated; `gen-resolved-6` does exercise `EngineerConfirm:notConfirmed` |
| loops `PageOnCall:reask`, `PageBackup:reask`, `DecideFinal:reask`, `CommanderConfirm:reask`, `EngineerConfirm:reask` | the generator could not produce an answer or route that asks again |

All lines marked `not generated`, verbatim:

```
not generated loop EngineerConfirm:notConfirmed Mitigate:recordedForEngineer (Incident/Mitigate: no answer its form schema allows takes recordedForCommander)
not generated loop CommanderConfirm:notConfirmed Mitigate:recordedForCommander (Incident/Mitigate: no answer its form schema allows takes recordedForEngineer)
not generated loop PageOnCall:reask (Incident/PageOnCall: no answer its form schema allows takes reask)
not generated loop PageBackup:reask (no route to it without a timer or an engine failure)
not generated loop DecideFinal:reask (Incident/CountRediagnoses: the simulated data takes rediagnosisLeft, not rediagnosesUsedUp (the route's earlier inputs decide it))
not generated loop CommanderConfirm:reask (Incident/CommanderConfirm: no answer its form schema allows takes reask)
not generated loop EngineerConfirm:reask (Incident/EngineerConfirm: no answer its form schema allows takes reask)
not generated branch PageBackup:acknowledged (no route to it without a timer or an engine failure)
not generated branch CommanderConfirm:notConfirmed (Incident/Mitigate: no answer its form schema allows takes recordedForEngineer)
```

The paths use stand-ins for the two agent steps (placeholder text), so they test routing and not the quality of a diagnosis or postmortem.

## Hierarchy

- `HandleIncident` (depth 1, no sub-parts), 2 rounds, 1 verify round.
  - In the chart it contains the composite states `Diagnosis` (`Diagnose`, `CountRediagnoses`, `Decide`, `DecideFinal`) and `Mitigation` (`Mitigate`, `CommanderConfirm`, `EngineerConfirm`). These are states, not separate parts.
- Flattened composites (`merge.json`): none. Unrefined or missing parts: none.

## Restarts

- Level 0; asked by `HandleIncident` (owner root, round 1); removed input `ackMinutes`; why: a table timer takes a fixed duration, and computing a window from a parameter would raise `RULE IMPURE` in the static check; outcome: sent to Revise, which accepted it. The 15 minutes are now a fixed timer and `HandleIncident` was refined again.

## Ambiguities

- **q1. What happens if the diagnosis is still rejected after two rediagnoses?** Answer used: the engineer must choose mitigate or false alarm (`DecideFinal`). This is the answerer's choice, not source text. The recommended option (escalate) was not taken.
- **q2. What happens if the service is not confirmed back?** Answer used: return to `Mitigate`, keep the earlier notes, then confirm again, with no limit on rounds. This is practice, not source text.

Assumptions built into the chart (`residue.json` and the logs record no separate part notes; these come from reading the chart):

- Rejecting or declining a page counts as unacknowledged at once, without waiting out the 15 minutes.
- Declining a decide or mitigation form asks again. Declining a confirmation counts as not confirmed.
- Only the page forms have timers. Diagnosis review, mitigation and confirmation can wait indefinitely.
- `Escalate` writes `escalation.md`; the chart sends nothing to the engineering manager. Delivery has to be arranged outside it.
- The escalation text is fixed and does not include the alert.
- Each agent step gets at most 3 rounds before ending `checkFailed`.
- `ackMinutes` is not configurable (see Restarts).

## Departures

None: `residue.json` lists no states. The additions beyond the source are those under Ambiguities and the technical ends `failed` and `checkFailed`.

## Sequence

```mermaid
%% Incident
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: PageOnCall: asks page
  role_on_call_engineer-->>Incident: answers page
  Note over Incident: Diagnosis
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, diagnosisFeedback)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: DecideFinal: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Incident->>role_backup_engineer: PageBackup: asks page
  role_backup_engineer-->>Incident: answers page
  Note over Incident: Mitigation
  Incident->>role_on_call_engineer: Mitigate: asks mitigation (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigation
  Incident->>role_incident_commander: CommanderConfirm: asks confirmation
  role_incident_commander-->>Incident: answers confirmation
  Incident->>role_on_call_engineer: EngineerConfirm: asks confirmation (or backup engineer)
  role_on_call_engineer-->>Incident: answers confirmation
  Note over Incident: again: CommanderConfirm —notConfirmed→ Mitigate
  Note over Incident: again: EngineerConfirm —notConfirmed→ Mitigate
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds
  Note over Incident: again: PageBackup —acknowledged→ Diagnosis
```

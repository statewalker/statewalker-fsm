# RESULT: incident runbook

One process, `Incident`: 14 leaves, tables only, 2 agent states, 3 ends (`resolved`, `falseAlarm`, `escalated`: the source's own list). `status` names the cause at each end.

## Checks

| check | result |
| --- | --- |
| `check.sh --static` | `static: ok`, 2 warnings (below); 14/14 states, 3/3 ends (logs/28) |
| `check.sh --mapping` | `MAPPING.md: ok` (logs/30) |
| `contract.mjs diff` | unchanged, `STUBS none` (logs/29) |
| `check.sh` (scripted) | 18 of 18 paths PASS: 11 generated, 7 by hand (logs/27) |
| deadlines, in `deadline-check/` | 2 of 2 PASS (logs/22) |
| real agent, `real-rediagnose` | PASS, `resolved` (logs/25) |

Paths by end: `resolved` 5, `falseAlarm` 5, `escalated` 8. `validate` was not run on its own: each static or full check runs it (16 times). `check.sh` was run 18 times in all, 2 of them `--mapping`.

**Warnings.** `READ BEFORE WRITE` of `diagnosis.md` in `Choose` and `Postmortem`: the file is an output `"required": false`, so that a missing one goes back to the assistant. Both states come after `diagnosed`, whose rule requires the file.

**Ambiguous.** Four generated paths' checks also pass on a longer hand path (`gen-falseAlarm-2`, `-3`, `-4` on `rediagnose-limit`; `gen-resolved-1` on `sev1-not-back-twice`). Advisory: the hand paths pin their loops with `visits`.

**Not generated** (7): `CommanderConfirm:escalated`, as an end and as a branch (hand path `commander-declines`, and `commander-silent` for the expiry); the re-asks of the four approvals (no answer the form accepts leads there); the re-ask of `Record` on blank notes (no path takes it).

**Not run by any path**: that re-ask, and the engine's `failed` from either agent. Their routes are the ones `checkFailed` takes, which `undiagnosed` and `sev2-engineer-not-back` run.

## The real agent

`real-rediagnose`, claude adapter, `claude-sonnet-5-6`: three calls, each accepted the first time, so no `revise` was taken. The loop is the engineer's: the first diagnosis named the exhausted database connections with an unknown cause; after the feedback the second named `report-builder`, marked as the engineer's word. `postmortem.md` has its three sections, keeps to its sources and lists open questions. The files are in `logs/real/`.

The dry run before it ended `NOT ENDED` (logs/24): the stand-in answered SEV2 to feedback asking for SEV1. The real run was started anyway, out of the skill's order; the stand-in was then corrected and the dry run passes (logs/26).

## Levels and restarts

- Levels reached: 2. Level 1 had 6 stubs; `Page`, `Decide` and `Mitigate` were refined into 2, 2 and 4 states, all three kept as groups in the root (D5).
- Restarts: 1, at the root. `Page` also reads `alert` (the page has to say what the alert is). No sibling contract changed. Converged.
- Sub-agents: 1 (`Mitigate`), contract kept.

## Outside resources

None is reached by the run. Monitoring gives the parameter `alert`; paging is a form, so sending it to a phone is the host's work. The engineer mitigates outside and reports in `Record`. No fakes.

## Ambiguities and decisions

| question | decision | from |
| --- | --- | --- |
| the service is not back | back to `Record`, without limit | owner 1 |
| someone declines after the acknowledgement | `escalated`, `status` `cancelled` | owner 2 (assumed) |
| the incident commander does not answer | `escalated` after 15 minutes, `status` `unconfirmed` | owner 2 (assumed) |
| a page is refused before the 15 minutes | the next step at once | owner 3 |
| "at most twice" | two diagnoses after the first, three in all; then only mitigate or false alarm | owner 4 |
| no usable diagnosis | up to three checked attempts, then `escalated`, `status` `undiagnosed`; a call that fails outright is not retried (the owner would retry once) | owner 5 (assumed), narrowed |
| no postmortem | still `resolved`, `postmortemStatus` `missing` | owner 6 |

**Limits**

- The 15 minutes are fixed in the chart, not a parameter: a table rule cannot read the clock.
- The later forms go to both engineer roles and name the one who acknowledged; nothing stops the other from answering.
- The severity in the file is checked as a word present, not as the only one.

## Sequence

```mermaid
sequenceDiagram
  participant Incident as Incident
  actor role_on_call_engineer as on-call engineer
  participant Incident_agent as Incident agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  Incident->>role_on_call_engineer: OnCall: asks page
  role_on_call_engineer-->>Incident: answers page
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, feedback)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>role_backup_engineer: Backup: asks backupPage
  role_backup_engineer-->>Incident: answers backupPage
  Incident->>role_on_call_engineer: Choose: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: Record: asks record (or backup engineer)
  role_on_call_engineer-->>Incident: answers record
  Incident->>role_incident_commander: CommanderConfirm: asks commander
  role_incident_commander-->>Incident: answers commander
  Incident->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemStatus
  Note over Incident: again: Diagnose —failed→ NoDiagnosis
  Note over Incident: again: Backup —acknowledged→ Diagnose
  Note over Incident: again: Rounds —rediagnose→ Diagnose
  Note over Incident: again: Rounds —limit→ Choose
  Note over Incident: again: CommanderConfirm —notBack→ Record
  Note over Incident: again: EngineerConfirm —confirmed→ Severity
  Note over Incident: again: EngineerConfirm —notBack→ Record
  Note over Incident: again: Postmortem —drafted→ Close
  Note over Incident: again: Postmortem —checkFailed→ Close
  Note over Incident: again: Postmortem —failed→ Close
```

# IncidentRunbook: result

## Summary

The library holds one process, `IncidentRunbook` (`out/processes/IncidentRunbook`). It pages the on-call engineer, then the backup engineer; has the assistant write `diagnosis.md`; lets the acknowledging engineer mitigate, close as a false alarm or ask for a rediagnosis (at most twice); confirms the service is back; and has the assistant draft `postmortem.md` for SEV1 and SEV2. It ends as `resolved`, `falseAlarm` or `escalated`, and can also end on `checkFailed` or `failed` when an agent state does not finish.

**Before using it:** on `escalated`, the engineering manager is sent no message. Whoever runs the process has to tell them.

Parts of the flow were never run end to end: see Verification.

## Verification

From `out/logs/check/summary.txt`:

```
static: ok, 2 warning(s) (1 processes, 12/12 states reached, 5 ends witnessed; 9 table leaves, 1498 cases; 22 reads checked)
paths: 7 generated for IncidentRunbook (7 pass, 0 fail), 20 not generated; ends 3/3, decision branches 11/23; rows merged into 1 standins.json
```

No `ERROR` lines. The `warn` lines:

```
warn  RULE  AGENT EVENT   IncidentRunbook/Assessment/Diagnose: its `event` enum lists "diagnosedAfterTwoRediagnoses", which no rule its transitions need accepts as a claim: the agent may return it and be sent back (the enum is the table's events; claims: diagnosed)
```
The agent's event list includes `diagnosedAfterTwoRediagnoses`, but that rule accepts only the claim `diagnosed`. An agent that returns the longer name is sent back, which uses one of its rounds.

```
warn  RULE  AGENT EVENT   IncidentRunbook/Assessment/Diagnose: the chart's own `event` enum (diagnosed) is replaced by the table's events (diagnosedAfterTwoRediagnoses, diagnosed)
```
The same list replaces the chart's own `event` enum, which held `diagnosed` alone. The prompt tells the assistant to return `diagnosed`.

**Mapping check** (`out/logs/mapping.txt`): `MAPPING.md: ok`. The "default check" section of `summary.txt` reports `MAPPING.md: missing or empty`; it was produced before this report was written.

**What the runs cover.** The 7 generated paths pass and reach the ends `resolved`, `falseAlarm` and `escalated`. The one `resolved` path is SEV1 with a first-time confirmation. The generator reports the 20 cases below as not generated, so these runs do not exercise them. They include `DecideLast`, the SEV2 and SEV3 route through `EngineerConfirm`, and both "not back" loops.

```
not generated loop EngineerConfirm:notBack Mitigate:recordedBelowSev1 (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated loop CommanderConfirm:notBack Mitigate:recordedSev1 (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated loop PageOnCall:reask (IncidentRunbook/PageOnCall: no answer its form schema allows takes reask)
not generated loop PageBackup:reask (IncidentRunbook/PageBackup: no answer its form schema allows takes reask)
not generated loop DecideLast:reask (IncidentRunbook/Diagnose: no output of its agent takes diagnosedAfterTwoRediagnoses (schema-minimal, its stand-in rows, built from its rule))
not generated loop Mitigate:reask (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated loop CommanderConfirm:reask (IncidentRunbook/CommanderConfirm: no answer its form schema allows takes reask)
not generated loop EngineerConfirm:reask (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch Diagnose:diagnosedAfterTwoRediagnoses (IncidentRunbook/Diagnose: no output of its agent takes diagnosedAfterTwoRediagnoses (schema-minimal, its stand-in rows, built from its rule))
not generated branch DecideLast:mitigationChosen (IncidentRunbook/Diagnose: no output of its agent takes diagnosedAfterTwoRediagnoses (schema-minimal, its stand-in rows, built from its rule))
not generated branch DecideLast:falseAlarm (IncidentRunbook/Diagnose: no output of its agent takes diagnosedAfterTwoRediagnoses (schema-minimal, its stand-in rows, built from its rule))
not generated branch DecideLast:declined (IncidentRunbook/Diagnose: no output of its agent takes diagnosedAfterTwoRediagnoses (schema-minimal, its stand-in rows, built from its rule))
not generated branch Mitigate:recordedBelowSev1 (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch Mitigate:declined (IncidentRunbook/Mitigate: no answer its form schema allows takes declined)
not generated branch CommanderConfirm:notBack (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch CommanderConfirm:declined (IncidentRunbook/CommanderConfirm: no answer its form schema allows takes declined)
not generated branch EngineerConfirm:resolved (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch EngineerConfirm:confirmed (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch EngineerConfirm:notBack (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
not generated branch EngineerConfirm:declined (IncidentRunbook/Mitigate: no answer its form schema allows takes recordedBelowSev1)
```

The generator's reasons describe its own stand-in answers; I did not check them independently. `summary.txt` also reports `cases: ok (9 table leaves, 1537 cases, 14 from cases.json)` for the rule tables, and `routes: ok (IncidentRunbook 37 pairs, 20 covering routes)`. Neither is a run of the missing routes. It further reports 24 of 37 state and event pairs as taken by no path's trace, and `mitigationNotes` and `notBackReason` as checked by no path where they are used.

## Hierarchy

From `f1.json` (depth 1 for every part, no sub-parts; 2 rounds, 1 verify round):

| part | states | sub-parts |
|---|---|---|
| `Paging` (flattened) | `PageOnCall`, `PageBackup` | none |
| `Assessment` | `Diagnose`, `Decide`, `DecideLast` | none |
| `Recovery` | `Mitigate`, `CommanderConfirm`, `EngineerConfirm`, `Postmortem` | none |

`Paging` was flattened into the root because it hid no data (`merge.json`). No part was left unrefined or missing.

## Restarts

none

## Ambiguities

| question | answer used |
|---|---|
| q1: what happens if the engineer still finds the diagnosis wrong after two rediagnoses? | Only mitigate or false alarm remain; the engineer records the correct cause and severity, and that severity decides the confirmation and the postmortem. No escalation. |
| q2: what happens if the service is not confirmed back? | Return to `Mitigate`, with no limit; each attempt is added to the notes. |
| q3: what if a decision, mitigation or confirmation does not arrive? | Assumed: wait indefinitely. Only acknowledgement has a time limit. |

Choices visible in the charts that the source and the answers do not settle:

- Rejecting a page, or declining its form, counts at once as not acknowledging: it goes to the backup engineer, or escalates.
- A declined decision, mitigation or confirmation form is asked again, with no limit.
- A correction at `DecideLast` needs both cause and severity; the affected services stay as the assistant wrote them.
- A rediagnosis needs a reason.
- A diagnosis or postmortem that still fails its checks after 3 rounds ends the run on `checkFailed`.
- If the run starts without alert details, the page tells the engineer to look the alert up in monitoring.

## Departures

From `residue.json`:

- `PageBackup`: the escalation sends the engineering manager no message. A table cannot reach a person without asking them something, and the runbook stops here.
- `Mitigate`, `EngineerConfirm`: a table cannot address a form to the role held in `acknowledgedBy`. The form goes to both engineer roles and its message names the one who acknowledged.

`Decide` and `DecideLast` also name the acknowledger only in the message; their forms are addressed to any person.

## Sequence

```mermaid
%% IncidentRunbook
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor role_on_call_engineer as on-call engineer
  participant IncidentRunbook_agent as IncidentRunbook agent
  actor role_backup_engineer as backup engineer
  actor role_incident_commander as incident commander
  IncidentRunbook->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>IncidentRunbook: answers pageOnCall
  Note over IncidentRunbook: Assessment
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, diagnosis, objections, rediagnoses)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, diagnosis
  IncidentRunbook->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decide
  IncidentRunbook->>role_on_call_engineer: DecideLast: asks decideLast (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decideLast
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  IncidentRunbook->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>IncidentRunbook: answers pageBackup
  Note over IncidentRunbook: Recovery
  IncidentRunbook->>role_on_call_engineer: Mitigate: asks mitigate (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers mitigate
  IncidentRunbook->>role_incident_commander: CommanderConfirm: asks commanderConfirm
  role_incident_commander-->>IncidentRunbook: answers commanderConfirm
  IncidentRunbook->>role_on_call_engineer: EngineerConfirm: asks engineerConfirm (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers engineerConfirm
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (postmortem.md, alert, diagnosis, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds
  Note over IncidentRunbook: again: CommanderConfirm —notBack→ Mitigate
  Note over IncidentRunbook: again: EngineerConfirm —confirmed→ Postmortem
  Note over IncidentRunbook: again: EngineerConfirm —notBack→ Mitigate
  Note over IncidentRunbook: again: PageBackup —acknowledged→ Assessment
```

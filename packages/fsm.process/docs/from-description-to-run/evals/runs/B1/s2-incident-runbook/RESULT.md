# RESULT

The incident runbook is one process, `processes/Incident`: 12 leaves, all events tables, no trigger or handler code. It ends as `resolved`, `falseAlarm` or `escalated`, the source's three ends and no other.

## Checks

| check | result |
| --- | --- |
| `validate --strict` | `valid: Incident`, no warnings; 5 runs by hand (the first before the prompts existed: 5 errors) |
| layer 1, routes | `routes: ok` (39 state:event pairs, 18 covering routes) |
| layer 2, rules | `cases: ok` (12 table leaves, 1103 cases, 31 from `processes/cases.json`) |
| `MAPPING.md` lint | `MAPPING.md: ok` |
| data-flow crossings | 6 `NEEDED` lines, expected: the library has no path files by design |
| check runs | 3 of the layers and 2 of the mapping lint here; 4 of the whole `check.sh` on a scratch copy |

Scripted runs, on a scratch copy since removed (its two deadlines cut from 15 minutes to 3 seconds, nothing else changed), all passed with the stand-ins: nobody acknowledges; the backup takes over, uses both rediagnoses, is refused a third, and the commander says "not back" once; a SEV3 with no postmortem; a false alarm; a failing diagnosis; a commander who declines; and the smoke run (`fixtures/smoke-params.json`, to `resolved`). The 15-minute wait itself was not run at full length, and no real agent has run.

Not seen in any run, only proved by the layers: `Diagnose`'s send-back and its bound, `Postmortem`'s bound and failure, `EngineerConfirm`'s "not back", and the declines of `PageBackup`, `Decide`, `Mitigate` and `EngineerConfirm`.

## Decisions where the source is open

| point | decision |
| --- | --- |
| An engineer declines the page before the 15 minutes are over | They did not acknowledge: the next step starts at once (the backup's page, or the escalation) |
| "at most twice" | Two rediagnoses, so three diagnoses in all. A third request is refused with a note; mitigate and false alarm stay open, and declining the form escalates |
| The confirmation says the service is not back | Back to `Mitigate` with what is still wrong, as often as needed: the source sets no bound |
| A responder or the commander declines a later form | `escalated`: the source's only end that hands the incident on |
| The assistant cannot give a usable diagnosis (it fails, or fails the check three times) | `escalated`, with that cause in `escalation.md`: the incident is live and the source lists three ends. A caller sees no separate engine failure |
| The assistant cannot draft the postmortem | `resolved`, since the service is confirmed back; `postmortemStatus` stays `due` |
| What the engineering manager receives | `escalation.md`: the cause, the alert, and the diagnosis and mitigation notes so far (the file is assumed; the source says only "escalated") |
| A severity that changes on rediagnosis | The latest diagnosis decides who confirms and whether a postmortem is needed |
| What tells SEV1 from SEV2 and SEV3 | The source gives no criteria: the prompt says SEV1 is the gravest and asks for the reason, and the engineer sees it before deciding |
| Who reviews the postmortem | Nobody: the source asks for a draft |

No question was put to the owner: the source or ordinary practice settles each of these.

## Departures (what a table cannot express)

- **The 15 minutes are fixed in the chart** (`deadline: "15m"` on `pageOnCall` and `pageBackup`). A form's deadline is a literal duration; reading it from a start parameter needs trigger code. To change it, edit both.
- **"The engineer who acknowledged" is held as a role, not a person.** A table cannot read who answered a form, so `responder` says `on-call engineer` or `backup engineer`; the later forms name that role and are addressed to both, and the engine would accept an answer from either.
- **The checks on agent text are of form**: each required section has text, and the stated severity is the one returned. Whether the cause is right is the engineer's to judge; nobody checks the postmortem's content.

## Outside resources

- The alert: its text is the start parameter `alert`. No fake is needed; `fixtures/` holds only the smoke run's parameters.
- Delivering a page to a phone and `escalation.md` to the manager is the host's work; the source names no tool.

## Next step

The real agent has not been run (step 5b is outside this session). The path to take: `real-rediagnose`, a SEV1 alert whose first diagnosis the engineer sends back once with a reason the alert does not suggest, then mitigate, the commander's confirmation, and `resolved` with `postmortem.md` drafted. It passes both agent states and the loop between the assistant and the engineer.

## Sequence

```mermaid
sequenceDiagram
  participant Incident as Incident
  actor Person
  participant Incident_agent as Incident agent
  Incident->>Person: PageOnCall: asks pageOnCall
  Person-->>Incident: answers pageOnCall
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, corrections)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, severity
  Incident->>Person: PageBackup: asks pageBackup
  Person-->>Incident: answers pageBackup
  Incident->>Person: Decide: asks decide
  Person-->>Incident: answers decide
  Incident->>Person: Mitigate: asks mitigate
  Person-->>Incident: answers mitigate
  Incident->>Person: CommanderConfirm: asks commanderConfirm
  Person-->>Incident: answers commanderConfirm
  Incident->>Person: EngineerConfirm: asks engineerConfirm
  Person-->>Incident: answers engineerConfirm
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes, severity)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortemStatus
  Note over Incident: again: PageOnCall —unanswered→ PageBackup
  Note over Incident: again: Diagnose —failed→ Escalate
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageBackup —declined→ Escalate
  Note over Incident: again: PageBackup —unanswered→ Escalate
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: Decide —withdrawn→ Escalate
  Note over Incident: again: Mitigate —withdrawn→ Escalate
  Note over Incident: again: CommanderConfirm —notBack→ Mitigate
  Note over Incident: again: CommanderConfirm —withdrawn→ Escalate
  Note over Incident: again: EngineerConfirm —confirmed→ PostmortemNeed
  Note over Incident: again: EngineerConfirm —notBack→ Mitigate
  Note over Incident: again: EngineerConfirm —withdrawn→ Escalate
  Note over Incident: again: Postmortem —drafted→ Close
  Note over Incident: again: Postmortem —checkFailed→ Close
  Note over Incident: again: Postmortem —failed→ Close
```

## Shell (hybrid B)

Rounds: 0 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## validate --strict
valid: Incident

## layers (check.sh --routes --cases --paths-needed)
routes: ok (Incident 39 pairs, 18 covering routes; 5 ms)
cases: ok (12 table leaves, 1103 cases, 31 from cases.json; 89 ms)
  paths-needed: 6 crossings, 0 covered, 6 no path checks; keep 0 of 0 paths: 
  NEEDED      Incident: var responder (PageOnCall, PageBackup → Decide, Mitigate, EngineerConfirm): no path checks it where it is used
  NEEDED      Incident: var escalationCause (PageBackup, Decide, Mitigate, CommanderConfirm, EngineerConfirm → Escalate): no path checks it where it is used
  NEEDED      Incident: var severity (Diagnose → Decide, Mitigate, Confirmer, CommanderConfirm, EngineerConfirm, PostmortemNeed, Postmortem): no path checks it where it is used
  NEEDED      Incident: var corrections (Decide → Diagnose): no path checks it where it is used
  NEEDED      Incident: var mitigationNotes (Mitigate → CommanderConfirm, EngineerConfirm, Postmortem, Escalate): no path checks it where it is used
  NEEDED      Incident: file diagnosis.md (Diagnose → Decide, Mitigate, Postmortem, Escalate): no path checks it where it is used

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## data flow on every route (flow.mjs)
flow: ok (39 routes walked; advice)

## smoke run (smoke.mjs, then check.sh <work> smoke)
smoke: Incident, 10 steps to resolved, 4 answers (fixtures/smoke-params.json)
PASS       smoke (resolved)
```

### Review

Verdict: pass.

### Contested

none

Verified: yes

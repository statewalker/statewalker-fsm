# RESULT

The incident runbook is one process, `IncidentRunbook`, whose leaves are all events tables. It has two agent states (`Diagnose`, `Postmortem`), six forms and no child process. Every end the source names is reached: `resolved`, `falseAlarm`, `escalated`. A run that breaks before there is a diagnosis ends on the engine's `failed` or `checkFailed`.

## Checks

- `check.sh --static`: `static: ok`, 0 warnings (16 of 16 states, 5 ends, 20 reads). `check.sh --mapping`: `MAPPING.md: ok`.
- Generated paths, run in a scratch copy: 15 generated, 15 pass; 3 of 3 ends, 23 of 24 decision branches. Not generated:
  - branch `Decide:noneLeft` (it needs two earlier rediagnoses): taken by the trial path `none-left`;
  - the re-asks of `PageOnCall`, `PageBackup`, `Decide`, `CommanderConfirms`, `EngineerConfirms`: no answer their form allows is left without a rule, so they cannot happen.
- Trial paths in `.scratch/paths/`, all PASS with the stand-ins: `none-left` (the same rediagnosis twice, the third refused, blank notes asked again), `backup-sev1`, `sev3-no-postmortem`, `not-drafted`, `diagnosis-bound`, `commander-declines`, `forgotten-files` and `forgotten-severity` (an agent call that leaves out a file or a variable is sent back with `revise`, then accepted).
- The 15-minute deadline was run in a scratch copy with both deadlines shortened to 2 seconds: nobody answering ends `escalated` with the note written, and the backup acknowledging after the on-call engineer's silence goes on to `Decide`. The library itself holds `15m`.
- `real-rediagnose` is the path for the real agent. Its dry run with the stand-ins passes; it has not been run with the real agent in this session (the shell does that).
- Over both turns, validate runs by hand: 3. Check runs: 8 static, 3 mapping, 7 scripted (the scripted ones on scratch copies).

Not run on any path: `Diagnose` and `Postmortem` ending on `failed` (no honest input makes the agent fail: only a call that breaks, or returns nothing at all, ends so).

## Review findings

| finding | answer |
| --- | --- |
| `Diagnose`'s required outputs make a forgotten one fail the run instead of a send-back | Fixed: `diagnosis.md`, `severity` and `event` are `"required": false`, and the rule tests that each is there first. |
| `Postmortem`'s required outputs do the same | Fixed the same way for `postmortem.md` and `event`. |
| The paging and postmortem phases are not composites | Paging: fixed, the composite `Paging` holds `PageOnCall` and `PageBackup` and has `engineer` as its output. Postmortem: contested. I built that composite and `validate --strict` refused it: D5, "declares 1 outputs and 4 cross it [...] a group this wide hides no data; regroup by shared cells". `PostmortemNeeded` and `Postmortem` stay at the root. |

## Questions

None was asked. The points below were settled by ordinary practice.

| point the source leaves open | decision |
| --- | --- |
| "at most twice" | Two rediagnoses after the first diagnosis, three diagnoses in all. |
| A third rediagnosis is asked for | The form comes back and says to mitigate or close a false alarm. |
| The service is not back when the commander or engineer is asked | Back to `RecordMitigation`, with the earlier notes to complete; no limit, since a person drives it. |
| An engineer refuses the page before the deadline | Passed on at once: the backup is paged, or the incident is escalated. |
| A person declines a later form (decide, record, confirm) | `escalated`, the source's end that hands the work on; `escalation.md` names who declined what. |
| The assistant cannot produce a valid diagnosis (three failed checks, or it fails) | The run ends `checkFailed` or `failed`: the run broke, and none of the source's ends is true. Whoever hosts the runs must watch for these two ends, because the incident is then still open. |
| The assistant cannot produce the postmortem | `resolved`, since the service is confirmed back; `postmortemStatus` is `notDrafted`. |
| What separates SEV1, SEV2 and SEV3 | The source gives no criteria. The prompt says only that SEV1 is the most severe and SEV3 the least; the assistant judges. |

## Departures and assumptions

- **Whoever acknowledged.** Later forms are addressed to both roles, on-call and backup engineer, because an addressee is fixed in the chart. The variable `engineer` holds who acknowledged and each form's message names that role, but the engine does not stop the other one from answering.
- **15 minutes is a literal**, the `deadline` of each page's form, not a start parameter: a table's form deadline takes only a fixed duration.
- **Paging is a form.** The page is the request shown to the engineer; sending it to a pager or phone is the host's work.
- **Escalating is a file.** `escalation.md` is the note to the engineering manager, with the cause, the alert, and the diagnosis and mitigation notes when there are any. Delivering it is outside the run.
- **The postmortem comes after the confirmation**, as the steps are ordered, and nobody reviews the draft: the source asks for none.
- The diagnosis check reads form, not truth: two sections, and a severity line equal to the variable `severity`. Whether the cause is right is the engineer's decision.

## Outside resources

None needs a fake. The alert is the start parameter `alert`; `fixtures/` holds only `smoke-params.json`.

## Sequence

```mermaid
sequenceDiagram
  participant IncidentRunbook as IncidentRunbook
  actor role_on_call_engineer as on-call engineer
  actor role_backup_engineer as backup engineer
  participant IncidentRunbook_agent as IncidentRunbook agent
  actor role_incident_commander as incident commander
  Note over IncidentRunbook: Paging
  IncidentRunbook->>role_on_call_engineer: PageOnCall: asks pageOnCall
  role_on_call_engineer-->>IncidentRunbook: answers pageOnCall
  IncidentRunbook->>role_backup_engineer: PageBackup: asks pageBackup
  role_backup_engineer-->>IncidentRunbook: answers pageBackup
  Note over IncidentRunbook: Diagnosis
  IncidentRunbook->>IncidentRunbook_agent: Diagnose (diagnosis.md, alert, whyWrong)
  IncidentRunbook_agent-->>IncidentRunbook: diagnosis.md, Diagnose_rounds, severity
  IncidentRunbook->>role_on_call_engineer: Decide: asks decision (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers decision
  Note over IncidentRunbook: again: Decide —rediagnose→ Diagnose
  Note over IncidentRunbook: Mitigation
  IncidentRunbook->>role_on_call_engineer: RecordMitigation: asks mitigation (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers mitigation
  IncidentRunbook->>role_incident_commander: CommanderConfirms: asks commander
  role_incident_commander-->>IncidentRunbook: answers commander
  IncidentRunbook->>role_on_call_engineer: EngineerConfirms: asks serviceBack (or backup engineer)
  role_on_call_engineer-->>IncidentRunbook: answers serviceBack
  Note over IncidentRunbook: again: CommanderConfirms —notBack→ RecordMitigation
  Note over IncidentRunbook: again: EngineerConfirms —notBack→ RecordMitigation
  IncidentRunbook->>IncidentRunbook_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  IncidentRunbook_agent-->>IncidentRunbook: postmortem.md, Postmortem_rounds, postmortemStatus
  Note over IncidentRunbook: again: Diagnosis —declined→ Escalate
  Note over IncidentRunbook: again: Mitigation —declined→ Escalate
  Note over IncidentRunbook: again: Postmortem —drafted→ Close
  Note over IncidentRunbook: again: Postmortem —checkFailed→ Close
  Note over IncidentRunbook: again: Postmortem —failed→ Close
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (1 processes, 16/16 states reached, 5 ends witnessed; 12 table leaves, 2938 cases; 20 reads checked)
  time: validate 31 ms, reach 3 ms, triggers 202 ms, dataflow 5 ms; total 273 ms (engine load 32 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## real-agent paths (kept for the trial)
real-rediagnose

## the design session's trial paths (.scratch/paths)
kept 8 of 8
PASS       backup-sev1 (resolved)
PASS       commander-declines (escalated)
PASS       diagnosis-bound (checkFailed)
PASS       forgotten-files (resolved)
PASS       forgotten-severity (resolved)
PASS       none-left (resolved)
PASS       not-drafted (resolved)
PASS       sev3-no-postmortem (resolved)

## generated paths (check.sh --static --paths)
time: validate 31 ms, reach 3 ms, triggers 214 ms, dataflow 5 ms, paths 35846 ms; total 36131 ms (engine load 32 ms)
paths: 15 generated for IncidentRunbook (15 pass, 0 fail), 6 not generated; ends 3/3, decision branches 23/24; rows written to 1 stand-in file(s)
  PASS paths/gen-falseAlarm-1.json  end falseAlarm (falseAlarm, 3 steps, 2 answers)
  PASS paths/gen-escalated-1.json  end escalated (escalated, 7 steps, 4 answers)
  PASS paths/gen-resolved-1.json  end resolved (resolved, 9 steps, 4 answers)
  PASS paths/gen-resolved-2.json  loop EngineerConfirms:notBack RecordMitigation:recorded WhoConfirms:byEngineer (resolved, 11 steps, 6 answers)
  PASS paths/gen-resolved-3.json  loop CommanderConfirms:notBack RecordMitigation:recorded WhoConfirms:byCommander (resolved, 8 steps, 4 answers)
  PASS paths/gen-falseAlarm-2.json  loop Decide:rediagnose Diagnose:diagnosed (falseAlarm, 5 steps, 3 answers)
  PASS paths/gen-falseAlarm-3.json  branch PageOnCall:unacknowledged (declined) (falseAlarm, 4 steps, 3 answers)
  PASS paths/gen-falseAlarm-4.json  branch PageOnCall:unacknowledged (answered) (falseAlarm, 4 steps, 3 answers)
  PASS paths/gen-escalated-2.json  branch PageBackup:unacknowledged (declined) (escalated, 3 steps, 2 answers)
  PASS paths/gen-escalated-3.json  branch PageBackup:unacknowledged (answered) (escalated, 3 steps, 2 answers)
  PASS paths/gen-falseAlarm-5.json  branch Decide:reasonMissing (falseAlarm, 4 steps, 3 answers)
  PASS paths/gen-escalated-4.json  branch Decide:declined (escalated, 4 steps, 2 answers)
  PASS paths/gen-escalated-5.json  branch RecordMitigation:declined (escalated, 5 steps, 3 answers)
  PASS paths/gen-escalated-6.json  branch CommanderConfirms:notBack (escalated, 8 steps, 5 answers)
  PASS paths/gen-escalated-7.json  branch EngineerConfirms:declined (escalated, 7 steps, 4 answers)
  not generated loop PageOnCall:reask (IncidentRunbook/PageOnCall: no answer its form schema allows takes reask)
  not generated loop PageBackup:reask (IncidentRunbook/PageBackup: no answer its form schema allows takes reask)
  not generated loop Decide:reask (IncidentRunbook/Decide: no answer its form schema allows takes reask)
  not generated loop CommanderConfirms:reask (IncidentRunbook/CommanderConfirms: no answer its form schema allows takes reask)
  not generated loop EngineerConfirms:reask (IncidentRunbook/EngineerConfirms: no answer its form schema allows takes reask)
  not generated branch Decide:noneLeft (IncidentRunbook/Decide: no answer its form schema allows takes noneLeft)

## full check (check.sh <work>, every path, scripted)
23 PASS
```

### Review

Verdict: pass.

### Contested

- C4, postmortem half only (group PostmortemNeeded and Postmortem in a composite with output postmortemStatus): I built it as proposed and `validate --strict`, which must be clean, refused it with D5: "declares 1 outputs and 4 cross it (read from outside or written up): a group this wide hides no data; regroup by shared cells". The two states share only postmortemStatus, while alert, severity, mitigationNotes and diagnosis.md all come from outside, and chart.md says to ungroup a group that hides no data. They stay at the root. The paging half of the finding is fixed.

### Trial (one path with the real agent)

```
Trial: real-rediagnose with the real agent (check.sh <copy> claude real-rediagnose)
PASS       real-rediagnose (resolved)

└─
── run e99da50e-7d79-4e3c-a93c-c8cc838a5c85 ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/Postmortem/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Read
│ > tool Write
│ > tool submit_outputs
│ 
│ Tool calls: 3 · inputTokens 4, outputTokens 34, cacheReadTokens 6085, cacheWriteTokens 6662
└─
── run e99da50e-7d79-4e3c-a93c-c8cc838a5c85 ──
Run control: running, held: 0  [pause | continue | step]
┌─ root/Postmortem/1/agent-progress
│ Working (claude, claude-sonnet-5-6)
│ 
│ > tool Read
│ > tool Write
│ > tool submit_outputs
│ > tool StructuredOutput
│ 
│ Tool calls: 4 · inputTokens 6, outputTokens 59, cacheReadTokens 12747, cacheWriteTokens 7526
└─
── run e99da50e-7d79-4e3c-a93c-c8cc838a5c85 ──
Run control: running, held: 0  [pause | continue | step]

── run e99da50e-7d79-4e3c-a93c-c8cc838a5c85 ──
Run control: not live  [pause | continue | step]

run e99da50e-7d79-4e3c-a93c-c8cc838a5c85: ended (resolved)
route: IncidentRunbook > Paging > PageOnCall -acknowledged-> Diagnosis > Diagnose -diagnosed-> Decide -rediagnose-> Diagnose -diagnosed-> Decide -mitigate-> Mitigation > RecordMitigation -recorded-> WhoConfirms -byCommander-> CommanderConfirms -confirmed-> PostmortemNeeded -needed-> Postmortem -drafted-> Close -resolved-> (end)
visits: {"IncidentRunbook":1,"Paging":1,"PageOnCall":1,"Diagnosis":1,"Diagnose":2,"Decide":2,"Mitigation":1,"RecordMitigation":1,"WhoConfirms":1,"CommanderConfirms":1,"PostmortemNeeded":1,"Postmortem":1,"Close":1} children: {}
vars: {"alert":"CRITICAL: total outage. Since 14:02 UTC all customers get HTTP 503 on login and checkout. Gateway error rate 100%, no successful order for 9 minutes.","engineer":"on-call engineer","event":"drafted","severity":"SEV1","whyWrong":"The gateway is healthy. The TLS certificate of the login service expired at 14:00, so every client is refused: that is the cause.","rediagnoses":1,"decideNote":"","mitigationNotes":"Renewed the TLS certificate of the login service and restarted it at 14:20 UTC; error rate back to 0%.","postmortemStatus":"drafted"}
form pageOnCall#1: You are paged as the on-call engineer. Alert: CRITICAL: total outage. Since 14:02 UTC all customers get HTTP 503 on login and checkout. Gateway error rate 100%,
form decision#1: For the on-call engineer who acknowledged. Alert: CRITICAL: total outage. Since 14:02 UTC all customers get HTTP 503 on login and checkout. Gateway error rate 1
form decision#2: For the on-call engineer who acknowledged. Alert: CRITICAL: total outage. Since 14:02 UTC all customers get HTTP 503 on login and checkout. Gateway error rate 1
form mitigation#1: For the on-call engineer who acknowledged: mitigate the incident, then record what you did. Declining hands the incident to the engineering manager.
form commander#1: SEV1 incident. Alert: CRITICAL: total outage. Since 14:02 UTC all customers get HTTP 503 on login and checkout. Gateway error rate 100%, no successful order for
```

Verified: yes

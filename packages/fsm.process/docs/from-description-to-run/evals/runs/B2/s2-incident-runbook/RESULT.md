# RESULT: Incident

The runbook is one process, `processes/Incident`: 12 states under the root (6 forms, 2 agent states, 4 run by the engine), all events tables, no trigger or handler code. It ends as the source says, `resolved`, `falseAlarm` or `escalated`; two further ends, `checkFailed` and `failed`, mean the assistant could not deliver a usable diagnosis.

## Checks

| check | result |
| --- | --- |
| `check.sh --static` on this folder | `static: ok`, 0 warnings; 13/13 states (the root counted) and 5/5 ends reached, 3256 rule cases (it runs `validate --strict`, clean) |
| `check.sh --mapping` | `MAPPING.md: ok` |
| 7 trial paths (`.scratch/paths/`), run in a scratch copy with the stand-ins | 7 PASS |
| `check.sh --static --paths` in a scratch copy | 10 generated, 10 PASS; ends 3/3; 10 targets not generated, below |
| `bash checks/page-timeout/run.sh <check.sh>`: the page timeout, in a copy whose two deadlines are `2s` instead of `15m`, nothing else changed | 2 PASS: `both-expire` (both pages expire, end `escalated`), `backup-acknowledges` (the on-call page expires, the backup takes the incident, end `resolved`) |

Runs: `validate` by hand 1; `check.sh` 21 (static 7, mapping 3, trial paths 4, `--paths` 4, page timeout 3). One `--paths` run was stopped: every path in it lacked the parameter `alert`. The paths ran in copies, so `logs/check/summary.txt` is the shell's to write. No real agent has run: the stand-ins played `Diagnose` and `Postmortem`.

### Not generated, and what covers it

| target | reason | covered by |
| --- | --- | --- |
| `PageOnCall:unacknowledged`, `PageBackup:unacknowledged` | needs the clock: no path can wait 15 minutes | `checks/page-timeout/run.sh`, and a case each in `processes/cases.json` |
| `PageBackup:declined` | the generator goes through the expiry | trial path `nobody-acknowledges` |
| `Decide:noneLeft` | needs three rounds | trial path `sev3-rediagnosed-twice` |
| `Mitigate:reask` | the generator's data does not fit its route | the same path (blank notes, then usable ones) |
| `PageOnCall:reask`, `PageBackup:reask`, `Decide:reask`, `ConfirmAsCommander:reask`, `ConfirmAsEngineer:reask` | no answer the forms accept leads there | nothing to cover: every answer has a rule |

The generator does not fill the required parameter `alert`, which has no default and which no rule reads. Without a path file giving it, every generated path stops at the start (`parameters.alert is required`). With the trial paths beside them it took the value from there; the chart was not changed for it.

## Decisions where the source is open

1. **The service is not back.** The source names no route. `notBack` returns to `Mitigate` with the comment, the earlier notes filled in, without limit.
2. **Declines.** Declining the page counts as not acknowledging, so the next person is paged at once. Declining any later form ends as `escalated`, with who and why in `escalation.md`.
3. **"At most twice"** is two rediagnoses, so three diagnoses in all. A third request is refused on the form; mitigate and false alarm remain.
4. **The assistant fails.** On the diagnosis (three malformed attempts, or a crash) the run ends as `checkFailed` or `failed`, not as one of the source's ends. Whoever runs the process must watch for these two: nobody is paged again. On the postmortem the incident is still `resolved`, with `postmortem` "not drafted".
5. **Severity is the assistant's.** The engineer corrects it only by asking for a rediagnosis.
6. **The engineer confirms in a second form**, after recording the mitigation, so that SEV1 can go to the commander instead.
7. **The escalation** is a file, `escalation.md`; sending it to the engineering manager is outside the run.
8. **No deadline after the page.** The source gives none, so `Decide`, `Mitigate` and the confirmations wait as long as it takes.

Roles: all come from the source; none is assumed. `Decide`, `Mitigate` and `ConfirmAsEngineer` are addressed to both engineer roles, and the message names the one who acknowledged.

## Departures (tables only)

- The 15 minutes are a literal (`deadline` in both page forms), not a start parameter, so no path in `paths/` shows the timeout. A changed window is two edits. The ways to read it from a parameter:
  - a clock trigger (waits.md) is code, which this library may not hold;
  - a form's `deadline` takes a duration only, no expression;
  - an `at` timer needs the due time in a variable, and a rule computing it from `state.enteredAt` is a static error (`IMPURE`).

  `checks/page-timeout/run.sh` stands in for those paths. It fails when the chart no longer holds exactly two deadlines of `15m`.
- A table cannot narrow a form's addressee to the person who acknowledged; the message does (above).

## Outside resources and fakes

None is read by an agent, so `fixtures/` holds only `smoke-params.json`. Monitoring is the parameter `alert`; paging is the form the host delivers; the repair happens outside and is recorded in `Mitigate`.

## Agents

Root: tier `normal`, effort `medium`. `Diagnose` raises the effort to `high`: its severity decides who confirms and whether a postmortem is due.

Untested by a real agent: every check on `diagnosis.md` and `postmortem.md`. `failed` from `Diagnose` was not run: nothing honest makes it fail.

## Questions

None asked. Decisions 1, 2 and 4 are the ones the owner may want to change.

## Review, round 1

| finding | answer |
| --- | --- |
| C2: no kept path reaches the timeout, and the run cited for it could not be repeated | agreed: the check is now in the library, with the two paths asked for |
| C2, its fix: `ackWindowMs` read by a clock trigger | contested: trigger code is excluded here, and no table form reads the window from a parameter (Departures) |

## Next step

Step 5b, the real agent: `real-sev1-rediagnosed`. The checkout alert, acknowledged by the on-call engineer; one rediagnosis with a stated reason; mitigate; the commander confirms; end `resolved` with `postmortem.md` drafted.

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
  Incident->>Incident_agent: Diagnose (diagnosis.md, alert, corrections)
  Incident_agent-->>Incident: diagnosis.md, Diagnose_rounds, services, severity
  Incident->>role_backup_engineer: PageBackup: asks page
  role_backup_engineer-->>Incident: answers page
  Incident->>role_on_call_engineer: Decide: asks decide (or backup engineer)
  role_on_call_engineer-->>Incident: answers decide
  Incident->>role_on_call_engineer: Mitigate: asks mitigation (or backup engineer)
  role_on_call_engineer-->>Incident: answers mitigation
  Incident->>role_incident_commander: ConfirmAsCommander: asks restored
  role_incident_commander-->>Incident: answers restored
  Incident->>role_on_call_engineer: ConfirmAsEngineer: asks restored (or backup engineer)
  role_on_call_engineer-->>Incident: answers restored
  Incident->>Incident_agent: Postmortem (diagnosis.md, postmortem.md, alert, mitigationNotes)
  Incident_agent-->>Incident: postmortem.md, Postmortem_rounds, postmortem
  Note over Incident: again: PageOnCall —declined→ PageBackup
  Note over Incident: again: PageBackup —acknowledged→ Diagnose
  Note over Incident: again: PageBackup —declined→ Escalate
  Note over Incident: again: Decide —rediagnose→ Diagnose
  Note over Incident: again: Decide —declined→ Escalate
  Note over Incident: again: Mitigate —declined→ Escalate
  Note over Incident: again: ConfirmAsCommander —notBack→ Mitigate
  Note over Incident: again: ConfirmAsCommander —declined→ Escalate
  Note over Incident: again: ConfirmAsEngineer —serviceBack→ RoutePostmortem
  Note over Incident: again: ConfirmAsEngineer —notBack→ Mitigate
  Note over Incident: again: ConfirmAsEngineer —declined→ Escalate
  Note over Incident: again: Postmortem —drafted→ Resolve
  Note over Incident: again: Postmortem —checkFailed→ Resolve
  Note over Incident: again: Postmortem —failed→ Resolve
```

## Shell (hybrid B)

Rounds: 1 send-back, 0 question. Design ended: done.

### Check

```
# Hard refusals
none

# Advice

## static (check.sh --static)
static: ok, 0 warning(s) (1 processes, 13/13 states reached, 5 ends witnessed; 12 table leaves, 3256 cases; 22 reads checked)
  time: validate 33 ms, reach 4 ms, triggers 145 ms, dataflow 5 ms; total 215 ms (engine load 27 ms)

## mapping lint (check.sh --mapping)
MAPPING.md: ok

## the design session's trial paths (.scratch/paths)
kept 7 of 7
PASS       confirm-declined (escalated)
PASS       diagnosis-bound (checkFailed)
PASS       false-alarm (falseAlarm)
PASS       nobody-acknowledges (escalated)
PASS       postmortem-fails (resolved)
PASS       sev1-not-back (resolved)
PASS       sev3-rediagnosed-twice (resolved)

## generated paths (check.sh --static --paths)
time: validate 29 ms, reach 3 ms, triggers 143 ms, dataflow 9 ms, paths 12429 ms; total 12641 ms (engine load 27 ms)
paths: 10 generated for Incident (10 pass, 0 fail), 10 not generated; ends 3/3, decision branches 20/24
  PASS paths/gen-falseAlarm-1.json  end falseAlarm (falseAlarm, 3 steps, 2 answers)
  PASS paths/gen-escalated-1.json  end escalated (escalated, 7 steps, 4 answers)
  PASS paths/gen-resolved-1.json  end resolved (resolved, 9 steps, 4 answers)
  PASS paths/gen-resolved-2.json  loop ConfirmAsEngineer:notBack Mitigate:mitigated RouteConfirmation:engineerConfirms (resolved, 11 steps, 6 answers)
  PASS paths/gen-escalated-2.json  loop ConfirmAsCommander:notBack Mitigate:mitigated RouteConfirmation:commanderConfirms (escalated, 8 steps, 5 answers)
  PASS paths/gen-falseAlarm-2.json  loop Decide:rediagnose Diagnose:diagnosed (falseAlarm, 5 steps, 3 answers)
  PASS paths/gen-falseAlarm-3.json  branch PageOnCall:declined (falseAlarm, 4 steps, 3 answers)
  PASS paths/gen-falseAlarm-4.json  branch Decide:unexplained (falseAlarm, 4 steps, 3 answers)
  PASS paths/gen-escalated-3.json  branch Decide:declined (escalated, 4 steps, 2 answers)
  PASS paths/gen-escalated-4.json  branch ConfirmAsEngineer:declined (escalated, 7 steps, 4 answers)
  not generated loop PageOnCall:reask (Incident/PageOnCall: no answer its form schema allows takes reask)
  not generated loop PageBackup:reask (Incident/PageOnCall: no answer its form schema allows takes unacknowledged)
  not generated loop Decide:reask (Incident/Decide: no answer its form schema allows takes reask)
  not generated loop Mitigate:reask (Incident/RoutePostmortem: the simulated data takes due, not notDue (the route's earlier inputs decide it))
  not generated loop ConfirmAsCommander:reask (Incident/ConfirmAsCommander: no answer its form schema allows takes reask)
  not generated loop ConfirmAsEngineer:reask (Incident/ConfirmAsEngineer: no answer its form schema allows takes reask)
  not generated branch PageOnCall:unacknowledged (Incident/PageOnCall: no answer its form schema allows takes unacknowledged)
  not generated branch PageBackup:unacknowledged (Incident/PageOnCall: no answer its form schema allows takes unacknowledged)
  not generated branch PageBackup:declined (Incident/PageOnCall: no answer its form schema allows takes unacknowledged)
  not generated branch Decide:noneLeft (Incident/Decide: no answer its form schema allows takes noneLeft)
```

### Review

Verdict: pass.

### Contested

- C2, the proposed fix (an `ackWindowMs` start parameter read by a clock trigger, with trial paths passing 1000): this library must be events tables only, with no trigger code, and a clock trigger is code. No table form reads the window from a parameter: a form's `deadline` accepts only a literal duration, and computing the due time for an `at` timer from `state.enteredAt` is a static error (`IMPURE`). The chart therefore keeps the source's 15 minutes as a literal, recorded as a departure in RESULT.md. No path in `paths/` can wait that long, so the two requested paths run through `checks/page-timeout/run.sh` instead.

Verified: yes

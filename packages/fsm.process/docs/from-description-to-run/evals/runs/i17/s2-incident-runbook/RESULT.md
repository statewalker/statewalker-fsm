# RESULT — incident runbook (on-call) → `processes/Incident`

## Runs

`logs/check/summary.txt` (scripted, every path):

```
PASS       decide-declined (escalated)
PASS       diagnose-bound (checkFailed)
PASS       diagnose-wrong-once (falseAlarm)
PASS       escalated-unacknowledged (escalated)
PASS       false-alarm (falseAlarm)
PASS       postmortem-bound (resolved)
PASS       rediagnose-bound (falseAlarm)
PASS       sev1-backup (resolved)
PASS       sev2-resolved (resolved)
PASS       sev3-no-postmortem (resolved)
```

No AMBIGUOUS, no MAPPING.md line.

`logs/check/summary-claude-real-rediagnose.txt` (real agent): `PASS real-rediagnose (resolved)`, every agent state (`Diagnose` ×2, `Postmortem`) run by `claude`; no agent state missed.

Counts: validate 3 standalone (`logs/01`, `03`, `10`) plus one inside every check.sh run; check.sh 6 (3 full scripted, 1 scripted dry run of the real path, 2 with claude); mapping lint 3.

## Real agent (step 5b)

Path `real-rediagnose`: end `resolved`, route PageOnCall → Diagnose → Decide:rediagnose → Diagnose → Decide:mitigate → Mitigate → EngineerConfirm → Postmortem.
- Loop taken: the engineer's rediagnose ("the growth is the WAL archive backlog … the archive bucket started refusing writes"), a change the alert does not suggest. The first diagnosis guessed "accumulating database files"; the second named the WAL backlog and the archive bucket and added "WAL archiving" as an affected service. Both returned `severity: SEV2`, the Severity line matching. No check send-back was taken (the agent kept the format first time).
- `postmortem.md`: `# Postmortem (SEV2)` with `## Alert`, `## Diagnosis`, `## Mitigation`, drawn from the three inputs, assumptions marked. Unlike the stand-in, it put "Affected services" as a list inside the Diagnosis section; fine against the outcome.
- No fake mechanics leaked (there is no fake: no outside system the agents touch).

## Outside resources and fakes

- Monitoring (raises the alert): out of run; start parameter `alert` (text). No fake.
- Paging: the page is the acknowledgement form itself (`PageOnCall`, `PageBackup`); no pager system modelled.
- Escalation to the engineering manager: the process writes `escalation.md` (code state `Escalate`) for the manager or a later system; no fake.
- Mitigation and confirmations are people acting outside and reporting back: forms, no fake (people.md).

## Ambiguities and decisions

- **"at most twice"**: two rediagnoses, three diagnoses in all. A third rediagnose request gets `noRoundsLeft` and the same form again ("No rounds left"), not an end. Path `rediagnose-bound`.
- **Rediagnose without a reason**: the source says "they say why", so the form re-asks (`unusable`, note "Say why the diagnosis is wrong.").
- **Not acknowledging**: a rejected or declined page counts the same as the window passing: go to the backup, then escalate (`status: unacknowledged`).
- **Declines after the acknowledgement** (`Decide`, `Mitigate`, `CommanderConfirm`, `EngineerConfirm`): the source names no cancel end. They go to the non-success end that hands the work on, `escalated`, with `status: declined`. Path `decide-declined`; the other three forms share it and are not tested on their own.
- **Confirmation rejected** ("service not back"): the source routes it nowhere, so it goes back to `Mitigate` with the comment as the reason. Path `sev1-backup` (commander); the engineer's reject is the same code (`confirm` helper) and is not tested separately.
- **"The engineer who acknowledged"**: `Decide`, `Mitigate` and `EngineerConfirm` address both roles `onCall` and `backup`; the messages name which one acknowledged (`engineer`, set by the page trigger). The engine cannot pin the form to that one person.
- **SEV1 confirmation vs SEV2/3 confirmation**: exclusive by severity (`ConfirmBy`).
- **Postmortem failure after the service is back**: the goal is met, so `checkFailed`, `failed` and `timedOut` of `Postmortem` go to `resolved` through `NoPostmortem`, with `postmortemMissing` set. Path `postmortem-bound`.
- **Diagnose failure** (`failed`, `timedOut`, `checkFailed` on the third bad format): treated as a failure of the run, ending out of the root. The source names no end for it; `escalated` was considered but not used.
- **Severity scale**: the source gives no definitions. The prompt's (SEV1 down for many users, SEV2 degraded or at risk, SEV3 minor) are assumed.
- **Roles assumed**: `monitoring` (out of run, starts it), `engineeringManager` (out of run, receives `escalation.md`).

## Untested

- `Diagnose` / `Postmortem` `failed` and `timedOut`: no honest input makes a stand-in fail (agents.md).
- `postmortem-bound`: the stand-in drops `## Mitigation` keyed on the alert; no honest input breaks this, so the real agent does not test it.
- Declines of `Mitigate`, `CommanderConfirm`, `EngineerConfirm` (share `decide-declined`'s end); `EngineerConfirm` `notBack` (same helper as `CommanderConfirm`).
- `PageBackup` declining: shares the code of `PageOnCall`'s decline (path `sev3-no-postmortem`) and of the backup's `expired` (path `escalated-unacknowledged`).
